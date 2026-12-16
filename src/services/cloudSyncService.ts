import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  AchievementMetrics,
  CloudUserProgressDoc,
  DailyState,
  QuranReciterId,
  SavedExamSummary,
  SavedQuestionItem,
  SiteSettings,
  SubjectKey,
} from '../types';
import {
  hydrateSavedQuestionsMedia,
  sanitizeAchievementMetrics,
  sanitizeDailyState,
  sanitizeGlossaryKeys,
  sanitizeSavedExams,
  sanitizeSavedQuestions,
  sanitizeUnlockedAchievements,
} from '../utils/backupSanitizer';
import {
  sanitizeGlobalSettings,
  sanitizeStageSettings,
} from '../utils/storageValidation';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';
import {
  CURRENT_SCHEMA_VERSION,
  upgradeGlossaryDoc,
  upgradeUserProgress,
} from './firestoreMigrations';

export interface CloudLearningSnapshot {
  progressExists: boolean;
  progress: CloudUserProgressDoc;
  glossarySaved: string[];
  glossaryMastered: string[];
  savedQuestions: SavedQuestionItem[];
  savedExams: SavedExamSummary[];
}

export function toSafeFirestoreId(raw: string): string {
  const cleaned = raw.trim().replace(/[^a-zA-Z0-9_\-]/g, '_').slice(0, 120);
  return cleaned || `item_${Date.now()}`;
}

export const CLOUD_SUPPORTED_SUBJECTS = [
  'biology',
  'kifayat',
  'chemistry',
  'english',
  'critical_thinking',
  'quran',
  'digital_tech',
  'math',
] as const;

export type CloudSupportedSubjectKey = (typeof CLOUD_SUPPORTED_SUBJECTS)[number];

/**
 * Matches the 8-key allowlist in firestore.rules and firebase-blueprint.json
 * for `userProgress.metrics.examsCompleted` / `challengesCompleted` and `savedQuestions`/`savedExams`.
 */
export function serializeCloudCounterMap(
  counters: Partial<Record<SubjectKey, number>> | undefined,
): Record<CloudSupportedSubjectKey, number> {
  return {
    biology: Number(counters?.biology) || 0,
    kifayat: Number(counters?.kifayat) || 0,
    chemistry: Number(counters?.chemistry) || 0,
    english: Number(counters?.english) || 0,
    critical_thinking: Number(counters?.critical_thinking) || 0,
    quran: Number(counters?.quran) || 0,
    digital_tech: Number(counters?.digital_tech) || 0,
    math: Number(counters?.math) || 0,
  };
}

export function createEmptyCloudProgress(uid: string): CloudUserProgressDoc {
  return {
    uid,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    dailyState: {
      streak: 0,
      lastAnsweredDate: null,
      todayAnswer: null,
      todayQuestionId: null,
      todayPeriod: 'period1',
    },
    metrics: {
      examsCompleted: {
        biology: 0,
        kifayat: 0,
        chemistry: 0,
        english: 0,
        critical_thinking: 0,
        quran: 0,
        digital_tech: 0,
        math: 0,
      },
      challengesCompleted: {
        biology: 0,
        kifayat: 0,
        chemistry: 0,
        english: 0,
        critical_thinking: 0,
        quran: 0,
        digital_tech: 0,
        math: 0,
      },
      totalCorrectAnswers: 0,
      totalQuestionsAnswered: 0,
      hardExamsPassedCount: 0,
      glossaryMasteredCount: 0,
    },
    unlockedAchievements: {},
    lastDailyServerAt: null,
    source: 'client_spark_unverified',
    updatedAt: null,
  };
}

export async function loadCloudLearningSnapshot(uid: string): Promise<CloudLearningSnapshot> {
  try {
    const [progressSnap, glossarySnap, questionsSnap, examsSnap] = await Promise.all([
      getDoc(doc(db, 'userProgress', uid)),
      getDoc(doc(db, 'userProgress', uid, 'preferences', 'glossary')),
      getDocs(query(collection(db, 'userProgress', uid, 'savedQuestions'), limit(100))),
      getDocs(query(collection(db, 'userProgress', uid, 'savedExams'), limit(100))),
    ]);

    const progress = progressSnap.exists()
      ? upgradeUserProgress(progressSnap.data() as Record<string, unknown>, uid)
      : createEmptyCloudProgress(uid);

    const glossary = glossarySnap.exists()
      ? upgradeGlossaryDoc(glossarySnap.data() as Record<string, unknown>, uid)
      : { uid, savedKeys: [], masteredKeys: [], schemaVersion: CURRENT_SCHEMA_VERSION };

    const savedQuestions = hydrateSavedQuestionsMedia(
      sanitizeSavedQuestions(questionsSnap.docs.map((d) => d.data())),
    );
    const savedExams = sanitizeSavedExams(examsSnap.docs.map((d) => d.data()));

    return {
      progressExists: progressSnap.exists(),
      progress,
      glossarySaved: glossary.savedKeys,
      glossaryMastered: glossary.masteredKeys,
      savedQuestions,
      savedExams,
    };
  } catch (err) {
    handleFirestoreError(err, OperationType.GET, `userProgress/${uid}`);
  }
}

function getTimestampMillis(ts: unknown): number | null {
  if (!ts) return null;
  if (ts instanceof Timestamp) return ts.toMillis();
  if (typeof (ts as { toMillis?: () => number })?.toMillis === 'function') {
    return (ts as { toMillis: () => number }).toMillis();
  }
  return null;
}

export async function syncProgressToCloud(params: {
  uid: string;
  dailyState: DailyState;
  metrics: AchievementMetrics;
  unlockedAchievements: Record<string, { unlockedAt: string }>;
  prevCloudProgress: CloudUserProgressDoc | null;
  hasExistingProgressDoc: boolean;
}): Promise<CloudUserProgressDoc> {
  const { uid, dailyState, metrics, unlockedAchievements, prevCloudProgress, hasExistingProgressDoc } = params;
  const cleanDaily = sanitizeDailyState(dailyState);
  const cleanUnlocked = sanitizeUnlockedAchievements(unlockedAchievements);
  const cleanMetrics = sanitizeAchievementMetrics(metrics, metrics.glossaryMasteredCount);

  const prevStreak = prevCloudProgress?.dailyState.streak ?? 0;
  const prevServerTs = prevCloudProgress?.lastDailyServerAt ?? null;
  const streakIncreased = cleanDaily.streak > prevStreak;

  let nextDaily = cleanDaily;
  let nextLastDailyServerAt: unknown = prevServerTs;

  if (!hasExistingProgressDoc) {
    nextLastDailyServerAt = cleanDaily.streak > 0 ? serverTimestamp() : null;
  } else if (streakIncreased) {
    const prevMs = getTimestampMillis(prevServerTs);
    const twelveHoursMs = 12 * 60 * 60 * 1000;
    const windowElapsed = prevMs === null || Date.now() - prevMs >= twelveHoursMs;
    if (windowElapsed) {
      nextDaily = {
        ...cleanDaily,
        streak: Math.min(cleanDaily.streak, prevStreak + 1),
      };
      nextLastDailyServerAt = serverTimestamp();
    } else {
      // Respect server 12h cooldown rule without failing the entire progress write
      nextDaily = {
        ...cleanDaily,
        streak: prevStreak,
      };
      nextLastDailyServerAt = prevServerTs;
    }
  }

  const cloudMetrics = {
    ...cleanMetrics,
    examsCompleted: serializeCloudCounterMap(cleanMetrics.examsCompleted),
    challengesCompleted: serializeCloudCounterMap(cleanMetrics.challengesCompleted),
  };

  const payload = {
    uid,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    dailyState: nextDaily,
    metrics: cloudMetrics,
    unlockedAchievements: cleanUnlocked,
    lastDailyServerAt: nextLastDailyServerAt,
    source: 'client_spark_unverified' as const,
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'userProgress', uid), payload, { merge: false });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userProgress/${uid}`);
  }

  return {
    ...payload,
    metrics: cleanMetrics,
    lastDailyServerAt: streakIncreased ? Timestamp.now() : prevServerTs,
    updatedAt: Timestamp.now(),
  };
}

export async function saveSettingsToCloud(
  uid: string,
  settings: SiteSettings,
  quranReciter: QuranReciterId,
  achievementSoundEnabled: boolean,
): Promise<void> {
  try {
    await setDoc(
      doc(db, 'userSettings', uid),
      {
        uid,
        globalSettings: sanitizeGlobalSettings(settings),
        stageSettings: sanitizeStageSettings(settings),
        quranReciter,
        achievementSoundEnabled,
        schemaVersion: CURRENT_SCHEMA_VERSION,
        updatedAt: serverTimestamp(),
      },
      { merge: false },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.UPDATE, `userSettings/${uid}`);
  }
}

export async function saveGlossaryToCloud(
  uid: string,
  savedKeys: string[],
  masteredKeys: string[],
): Promise<void> {
  try {
    await setDoc(
      doc(db, 'userProgress', uid, 'preferences', 'glossary'),
      {
        uid,
        savedKeys: sanitizeGlossaryKeys(savedKeys),
        masteredKeys: sanitizeGlossaryKeys(masteredKeys),
        schemaVersion: CURRENT_SCHEMA_VERSION,
        updatedAt: serverTimestamp(),
      },
      { merge: false },
    );
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userProgress/${uid}/preferences/glossary`);
  }
}

export async function addSavedQuestionCloud(uid: string, item: SavedQuestionItem): Promise<void> {
  if (!(CLOUD_SUPPORTED_SUBJECTS as readonly string[]).includes(item.subject)) {
    return;
  }
  const docId = toSafeFirestoreId(item.id);
  try {
    await setDoc(doc(db, 'userProgress', uid, 'savedQuestions', docId), {
      id: item.id.slice(0, 80),
      subject: item.subject,
      subjectName: item.subjectName.slice(0, 80),
      lessonTitle: item.lessonTitle.slice(0, 180),
      q: item.q.slice(0, 1000),
      correctOption: item.correctOption.slice(0, 500),
      explanation: item.explanation.slice(0, 1500),
      savedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `userProgress/${uid}/savedQuestions/${docId}`);
  }
}

export async function removeSavedQuestionCloud(uid: string, rawId: string): Promise<void> {
  const docId = toSafeFirestoreId(rawId);
  try {
    await deleteDoc(doc(db, 'userProgress', uid, 'savedQuestions', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `userProgress/${uid}/savedQuestions/${docId}`);
  }
}

export async function clearSavedQuestionsCloud(uid: string, items: SavedQuestionItem[]): Promise<void> {
  if (items.length === 0) return;
  try {
    const batch = writeBatch(db);
    items.slice(0, 100).forEach((item) => {
      batch.delete(doc(db, 'userProgress', uid, 'savedQuestions', toSafeFirestoreId(item.id)));
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `userProgress/${uid}/savedQuestions`);
  }
}

export async function addSavedExamCloud(uid: string, exam: SavedExamSummary): Promise<void> {
  if (!(CLOUD_SUPPORTED_SUBJECTS as readonly string[]).includes(exam.subject)) {
    return;
  }
  const docId = toSafeFirestoreId(exam.id);
  try {
    await setDoc(doc(db, 'userProgress', uid, 'savedExams', docId), {
      id: exam.id.slice(0, 64),
      date: exam.date.slice(0, 40),
      subject: exam.subject,
      subjectName: exam.subjectName.slice(0, 80),
      correct: Math.max(0, Math.min(exam.correct, exam.total)),
      total: Math.max(1, Math.min(200, exam.total)),
      percentage: Math.max(0, Math.min(100, Math.round(exam.percentage))),
      savedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.CREATE, `userProgress/${uid}/savedExams/${docId}`);
  }
}

export async function removeSavedExamCloud(uid: string, rawId: string): Promise<void> {
  const docId = toSafeFirestoreId(rawId);
  try {
    await deleteDoc(doc(db, 'userProgress', uid, 'savedExams', docId));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `userProgress/${uid}/savedExams/${docId}`);
  }
}

export async function clearSavedExamsCloud(uid: string, exams: SavedExamSummary[]): Promise<void> {
  if (exams.length === 0) return;
  try {
    const batch = writeBatch(db);
    exams.slice(0, 100).forEach((exam) => {
      batch.delete(doc(db, 'userProgress', uid, 'savedExams', toSafeFirestoreId(exam.id)));
    });
    await batch.commit();
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `userProgress/${uid}/savedExams`);
  }
}

function mergeCounterMaps(
  a: Record<string, number>,
  b: Record<string, number>,
): AchievementMetrics['examsCompleted'] {
  const keys: (keyof AchievementMetrics['examsCompleted'])[] = [
    'biology',
    'kifayat',
    'chemistry',
    'english',
    'critical_thinking',
    'quran',
    'digital_tech',
    'math',
  ];
  const out = {} as AchievementMetrics['examsCompleted'];
  keys.forEach((k) => {
    out[k] = Math.max(Number(a[k]) || 0, Number(b[k]) || 0);
  });
  return out;
}

export async function mergeGuestDataIntoCloud(params: {
  uid: string;
  cloud: CloudLearningSnapshot;
  guestSavedQuestions: SavedQuestionItem[];
  guestSavedExams: SavedExamSummary[];
  guestDaily: DailyState;
  guestMetrics: AchievementMetrics;
  guestUnlocked: Record<string, { unlockedAt: string }>;
  guestGlossarySaved: string[];
  guestGlossaryMastered: string[];
}): Promise<CloudLearningSnapshot> {
  const {
    uid,
    cloud,
    guestSavedQuestions,
    guestSavedExams,
    guestDaily,
    guestMetrics,
    guestUnlocked,
    guestGlossarySaved,
    guestGlossaryMastered,
  } = params;

  const mergedQuestions = hydrateSavedQuestionsMedia(
    sanitizeSavedQuestions([...cloud.savedQuestions, ...guestSavedQuestions]).slice(0, 100),
    guestSavedQuestions,
  );
  const existingQIds = new Set(cloud.savedQuestions.map((q) => q.id));
  const questionsToAdd = mergedQuestions.filter((q) => !existingQIds.has(q.id));

  const mergedExams = sanitizeSavedExams([...cloud.savedExams, ...guestSavedExams]).slice(0, 100);
  const existingEIds = new Set(cloud.savedExams.map((e) => e.id));
  const examsToAdd = mergedExams.filter((e) => !existingEIds.has(e.id));

  const mergedGlossarySaved = sanitizeGlossaryKeys([...cloud.glossarySaved, ...guestGlossarySaved]);
  const mergedGlossaryMastered = sanitizeGlossaryKeys([...cloud.glossaryMastered, ...guestGlossaryMastered]);

  const mergedUnlocked = sanitizeUnlockedAchievements({
    ...guestUnlocked,
    ...cloud.progress.unlockedAchievements,
  });

  const mergedMetrics = sanitizeAchievementMetrics(
    {
      examsCompleted: mergeCounterMaps(cloud.progress.metrics.examsCompleted, guestMetrics.examsCompleted),
      challengesCompleted: mergeCounterMaps(
        cloud.progress.metrics.challengesCompleted,
        guestMetrics.challengesCompleted,
      ),
      totalCorrectAnswers: Math.max(
        cloud.progress.metrics.totalCorrectAnswers,
        guestMetrics.totalCorrectAnswers,
      ),
      totalQuestionsAnswered: Math.max(
        cloud.progress.metrics.totalQuestionsAnswered,
        guestMetrics.totalQuestionsAnswered,
      ),
      hardExamsPassedCount: Math.max(
        cloud.progress.metrics.hardExamsPassedCount,
        guestMetrics.hardExamsPassedCount,
      ),
      glossaryMasteredCount: Math.max(
        cloud.progress.metrics.glossaryMasteredCount,
        guestMetrics.glossaryMasteredCount,
        mergedGlossaryMastered.length,
      ),
    },
    mergedGlossaryMastered.length,
  );

  // Respect streak rule on existing doc update (+1 max if window allows) vs new doc
  let mergedDaily: DailyState = cloud.progress.dailyState;
  if (!cloud.progressExists) {
    mergedDaily = sanitizeDailyState(guestDaily);
  } else if (guestDaily.streak > cloud.progress.dailyState.streak && cloud.progress.dailyState.streak === 0) {
    mergedDaily = {
      ...sanitizeDailyState(guestDaily),
      streak: 1,
    };
  }

  const nextProgress = await syncProgressToCloud({
    uid,
    dailyState: mergedDaily,
    metrics: mergedMetrics,
    unlockedAchievements: mergedUnlocked,
    prevCloudProgress: cloud.progress,
    hasExistingProgressDoc: cloud.progressExists,
  });

  await saveGlossaryToCloud(uid, mergedGlossarySaved, mergedGlossaryMastered);

  const cloudQuestionsToAdd = questionsToAdd.filter((item) =>
    (CLOUD_SUPPORTED_SUBJECTS as readonly string[]).includes(item.subject),
  );
  const cloudExamsToAdd = examsToAdd.filter((exam) =>
    (CLOUD_SUPPORTED_SUBJECTS as readonly string[]).includes(exam.subject),
  );

  if (cloudQuestionsToAdd.length > 0 || cloudExamsToAdd.length > 0) {
    try {
      const batch = writeBatch(db);
      cloudQuestionsToAdd.slice(0, 100).forEach((item) => {
        const docId = toSafeFirestoreId(item.id);
        batch.set(doc(db, 'userProgress', uid, 'savedQuestions', docId), {
          id: item.id.slice(0, 80),
          subject: item.subject,
          subjectName: item.subjectName.slice(0, 80),
          lessonTitle: item.lessonTitle.slice(0, 180),
          q: item.q.slice(0, 1000),
          correctOption: item.correctOption.slice(0, 500),
          explanation: item.explanation.slice(0, 1500),
          savedAt: serverTimestamp(),
        });
      });
      cloudExamsToAdd.slice(0, 100).forEach((exam) => {
        const docId = toSafeFirestoreId(exam.id);
        batch.set(doc(db, 'userProgress', uid, 'savedExams', docId), {
          id: exam.id.slice(0, 64),
          date: exam.date.slice(0, 40),
          subject: exam.subject,
          subjectName: exam.subjectName.slice(0, 80),
          correct: Math.max(0, Math.min(exam.correct, exam.total)),
          total: Math.max(1, Math.min(200, exam.total)),
          percentage: Math.max(0, Math.min(100, Math.round(exam.percentage))),
          savedAt: serverTimestamp(),
        });
      });
      await batch.commit();
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `mergeGuestData/${uid}`);
    }
  }

  try {
    await updateDoc(doc(db, 'userPrivate', uid), {
      migratedFromLocalAt: serverTimestamp(),
      schemaVersion: CURRENT_SCHEMA_VERSION,
      updatedAt: serverTimestamp(),
    });
  } catch {
    // non-fatal if userPrivate migratedFromLocalAt update isn't needed
  }

  return {
    progressExists: true,
    progress: nextProgress,
    glossarySaved: mergedGlossarySaved,
    glossaryMastered: mergedGlossaryMastered,
    savedQuestions: mergedQuestions,
    savedExams: mergedExams,
  };
}
