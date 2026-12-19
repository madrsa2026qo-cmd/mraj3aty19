import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  limit,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  writeBatch,
} from 'firebase/firestore';
import {
  DailyPerformanceRollup,
  PerformanceAttemptRecord,
  PerformanceGoals,
  SubjectKey,
} from '../types';
import {
  ALL_SUBJECT_KEYS,
  applyAttemptToRollup,
  buildRollupsFromAttempts,
  computeAccuracyPercent,
  DEFAULT_PERFORMANCE_GOALS,
  isValidDateKey,
  normalizeDailyRollup,
  sanitizePerformanceGoals,
  SUBJECT_DISPLAY_NAMES,
} from '../utils/performanceEngine';
import { logPerfDiag } from '../utils/perfDiagnostics';
import { STORAGE_KEYS } from '../utils/storage';
import { db } from './firebase';
import { handleFirestoreError, OperationType } from './firestoreErrors';

const VALID_SUBJECT_SET = new Set<string>(ALL_SUBJECT_KEYS);

function sanitizeAttemptRecord(raw: unknown, fallbackUid = 'guest'): PerformanceAttemptRecord | null {
  if (!raw || typeof raw !== 'object') return null;
  const r = raw as Record<string, unknown>;
  if (typeof r.attemptId !== 'string' || !/^[a-zA-Z0-9_\-]{1,96}$/.test(r.attemptId.trim())) {
    return null;
  }
  const attemptId = r.attemptId.trim();
  const mode = r.mode === 'challenge' ? 'challenge' : 'exam';
  if (typeof r.subject !== 'string' || !VALID_SUBJECT_SET.has(r.subject)) {
    return null;
  }
  const subject = r.subject as SubjectKey;
  if (!isValidDateKey(r.dateKey)) return null;

  const totalQuestions = Math.max(1, Math.min(200, Math.floor(Number(r.totalQuestions) || 0)));
  const answeredQuestions = Math.max(
    0,
    Math.min(totalQuestions, Math.floor(Number(r.answeredQuestions) || 0)),
  );
  if (answeredQuestions <= 0) return null;

  const correctCount = Math.max(
    0,
    Math.min(answeredQuestions, Math.floor(Number(r.correctCount) || 0)),
  );
  const wrongCount = answeredQuestions - correctCount;
  const unansweredCount = totalQuestions - answeredQuestions;
  const accuracyPercent = computeAccuracyPercent(correctCount, answeredQuestions);

  const endTimeMs = Math.max(
    0,
    Math.min(9999999999999, Math.floor(Number(r.endTimeMs) || Date.now())),
  );
  const startTimeMs = Math.max(
    0,
    Math.min(endTimeMs, Math.floor(Number(r.startTimeMs) || endTimeMs)),
  );
  const durationSeconds = Math.max(
    0,
    Math.min(86400, Math.floor(Number(r.durationSeconds) || 0)),
  );
  const hourRiyadh = Math.max(0, Math.min(23, Math.floor(Number(r.hourRiyadh) || 0)));
  const uid =
    typeof r.uid === 'string' && r.uid.trim() ? r.uid.trim().slice(0, 128) : fallbackUid;
  const subjectName =
    typeof r.subjectName === 'string' && r.subjectName.trim()
      ? r.subjectName.trim().slice(0, 80)
      : SUBJECT_DISPLAY_NAMES[subject];

  return {
    uid,
    attemptId,
    mode,
    subject,
    subjectName,
    dateKey: r.dateKey,
    hourRiyadh,
    startTimeMs,
    endTimeMs,
    durationSeconds,
    totalQuestions,
    answeredQuestions,
    correctCount,
    wrongCount,
    unansweredCount,
    accuracyPercent,
  };
}

// ==================== Guest Local Storage ====================

export function getGuestPerformanceAttempts(): PerformanceAttemptRecord[] {
  try {
    const raw = JSON.parse(localStorage.getItem(STORAGE_KEYS.PERF_ATTEMPTS) || '[]');
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const clean: PerformanceAttemptRecord[] = [];
    for (const item of raw) {
      const att = sanitizeAttemptRecord(item, 'guest');
      if (!att || seen.has(att.attemptId)) continue;
      seen.add(att.attemptId);
      clean.push(att);
      if (clean.length >= 250) break;
    }
    return clean;
  } catch {
    return [];
  }
}

export function saveGuestPerformanceAttempt(attempt: PerformanceAttemptRecord): PerformanceAttemptRecord[] {
  const existing = getGuestPerformanceAttempts();
  if (existing.some((a) => a.attemptId === attempt.attemptId)) {
    return existing;
  }
  const clean = sanitizeAttemptRecord(attempt, 'guest');
  if (!clean) return existing;
  const next = [clean, ...existing].slice(0, 250);
  try {
    localStorage.setItem(STORAGE_KEYS.PERF_ATTEMPTS, JSON.stringify(next));
  } catch {
    // ignore storage quota errors
  }
  return next;
}

export function getGuestPerformanceGoals(): PerformanceGoals {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.PERF_GOALS);
    if (!raw) return DEFAULT_PERFORMANCE_GOALS;
    return sanitizePerformanceGoals(JSON.parse(raw));
  } catch {
    return DEFAULT_PERFORMANCE_GOALS;
  }
}

export function saveGuestPerformanceGoals(goals: PerformanceGoals): PerformanceGoals {
  const clean = sanitizePerformanceGoals(goals);
  try {
    localStorage.setItem(STORAGE_KEYS.PERF_GOALS, JSON.stringify(clean));
  } catch {
    // ignore
  }
  return clean;
}

export function clearGuestPerformanceData(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.PERF_ATTEMPTS);
    localStorage.removeItem(STORAGE_KEYS.PERF_GOALS);
  } catch {
    // ignore
  }
}

// ==================== UID-Scoped Offline Outbox & Read Cache ====================

interface PendingGoalsOutbox {
  goals: PerformanceGoals;
  updatedAtMs: number;
}

interface CachedCloudPerformance {
  goals: PerformanceGoals;
  rollupsByDate: Record<string, DailyPerformanceRollup>;
  recentAttempts: PerformanceAttemptRecord[];
  cachedAtMs: number;
}

function getOutboxKey(uid: string): string {
  return `${STORAGE_KEYS.PERF_OUTBOX_PREFIX}${uid}`;
}

function getGoalsOutboxKey(uid: string): string {
  return `${STORAGE_KEYS.PERF_OUTBOX_PREFIX}goals_${uid}`;
}

function getCacheKey(uid: string): string {
  return `${STORAGE_KEYS.PERF_CACHE_PREFIX}${uid}`;
}

export function getPendingOutboxAttempts(uid: string): PerformanceAttemptRecord[] {
  if (!uid) return [];
  try {
    const raw = JSON.parse(localStorage.getItem(getOutboxKey(uid)) || '[]');
    if (!Array.isArray(raw)) return [];
    const seen = new Set<string>();
    const clean: PerformanceAttemptRecord[] = [];
    for (const item of raw) {
      const att = sanitizeAttemptRecord(item, uid);
      if (!att || att.uid !== uid || seen.has(att.attemptId)) continue;
      seen.add(att.attemptId);
      clean.push(att);
      if (clean.length >= 100) break;
    }
    return clean;
  } catch {
    return [];
  }
}

function setPendingOutboxAttempts(uid: string, list: PerformanceAttemptRecord[]): void {
  if (!uid) return;
  try {
    if (list.length === 0) {
      localStorage.removeItem(getOutboxKey(uid));
    } else {
      localStorage.setItem(getOutboxKey(uid), JSON.stringify(list.slice(0, 100)));
    }
  } catch {
    // ignore
  }
}

export function enqueuePendingOutboxAttempt(
  uid: string,
  attempt: PerformanceAttemptRecord,
): PerformanceAttemptRecord[] {
  const existing = getPendingOutboxAttempts(uid);
  if (existing.some((a) => a.attemptId === attempt.attemptId)) {
    return existing;
  }
  const clean = sanitizeAttemptRecord({ ...attempt, uid }, uid);
  if (!clean) return existing;
  const next = [clean, ...existing].slice(0, 100);
  setPendingOutboxAttempts(uid, next);
  return next;
}

export function getPendingGoalsOutbox(uid: string): PerformanceGoals | null {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(getGoalsOutboxKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<PendingGoalsOutbox>;
    if (!parsed || !parsed.goals) return null;
    return sanitizePerformanceGoals(parsed.goals);
  } catch {
    return null;
  }
}

function setPendingGoalsOutbox(uid: string, goals: PerformanceGoals | null): void {
  if (!uid) return;
  try {
    if (!goals) {
      localStorage.removeItem(getGoalsOutboxKey(uid));
    } else {
      const payload: PendingGoalsOutbox = {
        goals: sanitizePerformanceGoals(goals),
        updatedAtMs: Date.now(),
      };
      localStorage.setItem(getGoalsOutboxKey(uid), JSON.stringify(payload));
    }
  } catch {
    // ignore
  }
}

export function readCachedCloudPerformance(uid: string): CachedCloudPerformance | null {
  if (!uid) return null;
  try {
    const raw = localStorage.getItem(getCacheKey(uid));
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedCloudPerformance>;
    if (!parsed || typeof parsed !== 'object') return null;

    const goals = sanitizePerformanceGoals(parsed.goals);
    const rollupsByDate: Record<string, DailyPerformanceRollup> = {};
    if (parsed.rollupsByDate && typeof parsed.rollupsByDate === 'object') {
      for (const [k, v] of Object.entries(parsed.rollupsByDate)) {
        if (!isValidDateKey(k) || !v) continue;
        rollupsByDate[k] = normalizeDailyRollup(v, uid, k);
      }
    }
    const recentAttempts: PerformanceAttemptRecord[] = [];
    if (Array.isArray(parsed.recentAttempts)) {
      for (const item of parsed.recentAttempts) {
        const clean = sanitizeAttemptRecord(item, uid);
        if (clean && clean.uid === uid) recentAttempts.push(clean);
      }
    }
    return {
      goals,
      rollupsByDate,
      recentAttempts,
      cachedAtMs: Number(parsed.cachedAtMs) || Date.now(),
    };
  } catch {
    return null;
  }
}

function writeCachedCloudPerformance(uid: string, data: Omit<CachedCloudPerformance, 'cachedAtMs'>): void {
  if (!uid) return;
  try {
    const payload: CachedCloudPerformance = {
      ...data,
      recentAttempts: data.recentAttempts.slice(0, 100),
      cachedAtMs: Date.now(),
    };
    localStorage.setItem(getCacheKey(uid), JSON.stringify(payload));
  } catch {
    // ignore
  }
}

export function persistSyncedAttemptToCache(
  uid: string,
  attempt: PerformanceAttemptRecord,
): void {
  if (!uid || !attempt || attempt.uid !== uid) return;
  const clean = sanitizeAttemptRecord(attempt, uid);
  if (!clean || clean.uid !== uid) return;
  const existing = readCachedCloudPerformance(uid);
  const existingAttempts = existing?.recentAttempts || [];
  if (existingAttempts.some((a) => a.attemptId === clean.attemptId)) return;

  const rollupsByDate: Record<string, DailyPerformanceRollup> = {
    ...(existing?.rollupsByDate || {}),
  };
  rollupsByDate[clean.dateKey] = applyAttemptToRollup(rollupsByDate[clean.dateKey], clean);

  writeCachedCloudPerformance(uid, {
    goals: existing?.goals || DEFAULT_PERFORMANCE_GOALS,
    rollupsByDate,
    recentAttempts: [clean, ...existingAttempts]
      .sort((a, b) => (b.endTimeMs || 0) - (a.endTimeMs || 0))
      .slice(0, 100),
  });
}

export function clearUserPerformanceCache(uid: string | null | undefined): void {
  if (!uid) return;
  try {
    localStorage.removeItem(getCacheKey(uid));
  } catch {
    // ignore
  }
}

export function clearAllUserPerformanceStorage(uid: string | null | undefined): void {
  if (!uid) return;
  try {
    localStorage.removeItem(getCacheKey(uid));
    localStorage.removeItem(getOutboxKey(uid));
    localStorage.removeItem(getGoalsOutboxKey(uid));
  } catch {
    // ignore
  }
}

// ==================== Merging Cloud + Pending Outbox Safely ====================

export function combineCloudAndPendingPerformance(params: {
  uid: string;
  cloudGoals: PerformanceGoals;
  cloudRollups: Record<string, DailyPerformanceRollup>;
  cloudAttempts: PerformanceAttemptRecord[];
}): {
  goals: PerformanceGoals;
  rollupsByDate: Record<string, DailyPerformanceRollup>;
  recentAttempts: PerformanceAttemptRecord[];
} {
  const pendingGoals = getPendingGoalsOutbox(params.uid);
  const goals = pendingGoals || params.cloudGoals;

  const cloudAttemptIds = new Set(params.cloudAttempts.map((a) => a.attemptId));
  const pendingAttempts = getPendingOutboxAttempts(params.uid).filter(
    (a) => !cloudAttemptIds.has(a.attemptId),
  );

  const rollupsByDate: Record<string, DailyPerformanceRollup> = { ...params.cloudRollups };
  for (const att of pendingAttempts) {
    rollupsByDate[att.dateKey] = applyAttemptToRollup(rollupsByDate[att.dateKey], att);
  }

  const combinedAttemptsMap = new Map<string, PerformanceAttemptRecord>();
  for (const att of [...pendingAttempts, ...params.cloudAttempts]) {
    if (!combinedAttemptsMap.has(att.attemptId)) {
      combinedAttemptsMap.set(att.attemptId, att);
    }
  }
  const recentAttempts = Array.from(combinedAttemptsMap.values())
    .sort((a, b) => (b.endTimeMs || 0) - (a.endTimeMs || 0))
    .slice(0, 100);

  return {
    goals,
    rollupsByDate,
    recentAttempts,
  };
}

// ==================== Cloud Firestore Operations ====================

export function isTransientOfflineError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  if (
    msg.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('insufficient permissions')
  ) {
    return false;
  }
  return (
    msg.includes('unavailable') ||
    msg.includes('client is offline') ||
    msg.includes('network-request-failed') ||
    msg.includes('failed to get document because the client is offline') ||
    msg.includes('deadline-exceeded') ||
    msg.includes('aborted') ||
    msg.includes('cancelled') ||
    msg.includes('timeout') ||
    msg.includes('network error') ||
    msg.includes('failed to fetch') ||
    msg.includes('resource-exhausted')
  );
}

export async function recordPerformanceAttemptCloud(
  uid: string,
  rawAttempt: PerformanceAttemptRecord,
): Promise<{ alreadyExisted: boolean }> {
  const attempt = sanitizeAttemptRecord({ ...rawAttempt, uid }, uid);
  if (!attempt) {
    logPerfDiag('writeCloud:skippedInvalidAttempt', 'warn', { uid, attemptId: rawAttempt?.attemptId });
    return { alreadyExisted: false };
  }

  const attemptPath = `userProgress/${uid}/performanceAttempts/${attempt.attemptId}`;
  const dailyPath = `userProgress/${uid}/dailyPerformance/${attempt.dateKey}`;
  const attemptRef = doc(db, 'userProgress', uid, 'performanceAttempts', attempt.attemptId);
  const dailyRef = doc(db, 'userProgress', uid, 'dailyPerformance', attempt.dateKey);

  logPerfDiag('writeCloud:start', 'info', {
    uid,
    attemptId: attempt.attemptId,
    attemptPath,
    dailyPath,
    dateKey: attempt.dateKey,
    answeredQuestions: attempt.answeredQuestions,
    correctCount: attempt.correctCount,
  });

  const diagState: {
    phase: 'tx.get' | 'tx.set_prepare' | 'tx.commit';
    dailyOperation: 'create' | 'update' | 'unknown';
    attemptSummary: Record<string, unknown> | null;
    dailySummary: Record<string, unknown> | null;
    capturedAttemptPayload: Record<string, unknown> | null;
    capturedDailyPayload: Record<string, unknown> | null;
    attemptPlainSnapshot: Record<string, unknown> | null;
    dailyPlainSnapshot: Record<string, unknown> | null;
  } = {
    phase: 'tx.get',
    dailyOperation: 'unknown',
    attemptSummary: null,
    dailySummary: null,
    capturedAttemptPayload: null,
    capturedDailyPayload: null,
    attemptPlainSnapshot: null,
    dailyPlainSnapshot: null,
  };

  try {
    const result = await runTransaction(db, async (tx) => {
      diagState.phase = 'tx.get';
      const [attSnap, dailySnap] = await Promise.all([tx.get(attemptRef), tx.get(dailyRef)]);
      if (attSnap.exists()) {
        return { alreadyExisted: true };
      }

      diagState.phase = 'tx.set_prepare';
      diagState.dailyOperation = dailySnap.exists() ? 'update' : 'create';
      const existingDaily = dailySnap.exists()
        ? normalizeDailyRollup(dailySnap.data() as Partial<DailyPerformanceRollup>, uid, attempt.dateKey)
        : null;
      const nextDaily = applyAttemptToRollup(existingDaily, attempt);

      const attemptPayload = {
        uid,
        attemptId: attempt.attemptId,
        mode: attempt.mode,
        subject: attempt.subject,
        subjectName: attempt.subjectName,
        dateKey: attempt.dateKey,
        hourRiyadh: attempt.hourRiyadh,
        startTimeMs: attempt.startTimeMs,
        endTimeMs: attempt.endTimeMs,
        durationSeconds: attempt.durationSeconds,
        totalQuestions: attempt.totalQuestions,
        answeredQuestions: attempt.answeredQuestions,
        correctCount: attempt.correctCount,
        wrongCount: attempt.wrongCount,
        unansweredCount: attempt.unansweredCount,
        accuracyPercent: attempt.accuracyPercent,
        createdAt: serverTimestamp(),
      };

      const dailyPayload = {
        uid,
        dateKey: nextDaily.dateKey,
        totalAnswered: nextDaily.totalAnswered,
        totalCorrect: nextDaily.totalCorrect,
        totalWrong: nextDaily.totalWrong,
        totalUnanswered: nextDaily.totalUnanswered,
        completedExams: nextDaily.completedExams,
        totalDurationSeconds: nextDaily.totalDurationSeconds,
        bestAccuracyPercent: nextDaily.bestAccuracyPercent,
        bySubject: nextDaily.bySubject,
        schemaVersion: 1,
        updatedAt: serverTimestamp(),
      };

      diagState.capturedAttemptPayload = attemptPayload;
      diagState.capturedDailyPayload = dailyPayload;
      diagState.attemptPlainSnapshot = {
        uid: attemptPayload.uid,
        attemptId: attemptPayload.attemptId,
        mode: attemptPayload.mode,
        subject: attemptPayload.subject,
        subjectName: attemptPayload.subjectName,
        dateKey: attemptPayload.dateKey,
        hourRiyadh: attemptPayload.hourRiyadh,
        startTimeMs: attemptPayload.startTimeMs,
        endTimeMs: attemptPayload.endTimeMs,
        durationSeconds: attemptPayload.durationSeconds,
        totalQuestions: attemptPayload.totalQuestions,
        answeredQuestions: attemptPayload.answeredQuestions,
        correctCount: attemptPayload.correctCount,
        wrongCount: attemptPayload.wrongCount,
        unansweredCount: attemptPayload.unansweredCount,
        accuracyPercent: attemptPayload.accuracyPercent,
      };
      diagState.dailyPlainSnapshot = {
        uid: dailyPayload.uid,
        dateKey: dailyPayload.dateKey,
        totalAnswered: dailyPayload.totalAnswered,
        totalCorrect: dailyPayload.totalCorrect,
        totalWrong: dailyPayload.totalWrong,
        totalUnanswered: dailyPayload.totalUnanswered,
        completedExams: dailyPayload.completedExams,
        totalDurationSeconds: dailyPayload.totalDurationSeconds,
        bestAccuracyPercent: dailyPayload.bestAccuracyPercent,
        subjectBucket: dailyPayload.bySubject[attempt.subject],
        schemaVersion: dailyPayload.schemaVersion,
      };

      diagState.attemptSummary = {
        keyCount: Object.keys(attemptPayload).length,
        dateKey: attemptPayload.dateKey,
        mode: attemptPayload.mode,
        subject: attemptPayload.subject,
        subjectNameLen: attemptPayload.subjectName.length,
        accuracyPercent: attemptPayload.accuracyPercent,
        durationSeconds: attemptPayload.durationSeconds,
        wrongCount: attemptPayload.wrongCount,
        unansweredCount: attemptPayload.unansweredCount,
        intsOk:
          Number.isInteger(attemptPayload.hourRiyadh) &&
          Number.isInteger(attemptPayload.startTimeMs) &&
          Number.isInteger(attemptPayload.endTimeMs) &&
          Number.isInteger(attemptPayload.durationSeconds) &&
          Number.isInteger(attemptPayload.totalQuestions) &&
          Number.isInteger(attemptPayload.answeredQuestions) &&
          Number.isInteger(attemptPayload.correctCount) &&
          Number.isInteger(attemptPayload.wrongCount) &&
          Number.isInteger(attemptPayload.unansweredCount),
      };

      diagState.dailySummary = {
        keyCount: Object.keys(dailyPayload).length,
        dateKey: dailyPayload.dateKey,
        totalAnswered: dailyPayload.totalAnswered,
        totalCorrect: dailyPayload.totalCorrect,
        totalWrong: dailyPayload.totalWrong,
        totalUnanswered: dailyPayload.totalUnanswered,
        completedExams: dailyPayload.completedExams,
        totalDurationSeconds: dailyPayload.totalDurationSeconds,
        bestAccuracyPercent: dailyPayload.bestAccuracyPercent,
        bySubjectKeys: Object.keys(dailyPayload.bySubject),
        intsOk:
          Number.isInteger(dailyPayload.totalAnswered) &&
          Number.isInteger(dailyPayload.totalCorrect) &&
          Number.isInteger(dailyPayload.totalWrong) &&
          Number.isInteger(dailyPayload.totalUnanswered) &&
          Number.isInteger(dailyPayload.completedExams) &&
          Number.isInteger(dailyPayload.totalDurationSeconds) &&
          Number.isInteger(dailyPayload.schemaVersion),
      };

      diagState.phase = 'tx.commit';
      tx.set(attemptRef, attemptPayload);
      tx.set(dailyRef, dailyPayload);

      return { alreadyExisted: false };
    });

    logPerfDiag('writeCloud:txResult', 'ok', {
      uid,
      attemptId: attempt.attemptId,
      alreadyExisted: result.alreadyExisted,
      dailyOperation: diagState.dailyOperation,
    });

    // Verify the committed docs actually exist on the Firestore server
    try {
      const [verifyAttSnap, verifyDailySnap] = await Promise.all([
        getDocFromServer(attemptRef),
        getDocFromServer(dailyRef),
      ]);
      const dailyData = verifyDailySnap.exists() ? verifyDailySnap.data() : null;
      logPerfDiag(
        'writeCloud:serverVerify',
        verifyAttSnap.exists() && verifyDailySnap.exists() ? 'ok' : 'error',
        {
          uid,
          attemptId: attempt.attemptId,
          attemptExistsOnServer: verifyAttSnap.exists(),
          dailyExistsOnServer: verifyDailySnap.exists(),
          dailyTotalAnsweredOnServer: dailyData ? Number(dailyData.totalAnswered) : null,
          dailyCompletedExamsOnServer: dailyData ? Number(dailyData.completedExams) : null,
        },
      );
    } catch (verifyErr) {
      logPerfDiag('writeCloud:serverVerifyError', 'warn', {
        uid,
        attemptId: attempt.attemptId,
        error: verifyErr instanceof Error ? verifyErr.message : String(verifyErr),
      });
    }

    return result;
  } catch (err) {
    const errMsg = err instanceof Error ? err.message : String(err);
    logPerfDiag('writeCloud:error', 'error', {
      uid,
      attemptId: attempt.attemptId,
      attemptPath,
      dailyPath,
      phase: diagState.phase,
      dailyOperation: diagState.dailyOperation,
      error: errMsg,
    });

    if (isPermissionDeniedError(err)) {
      const probeUser = await getDocFromServer(doc(db, 'users', uid))
        .then((s) => {
          const d = s.exists() ? (s.data() as Record<string, unknown>) : null;
          return {
            exists: s.exists(),
            hasAccountStatus: d ? 'accountStatus' in d : false,
            rawAccountStatus: d ? (d.accountStatus ?? null) : null,
            hasSchemaVersion: d ? 'schemaVersion' in d : false,
            keys: d ? Object.keys(d) : [],
          };
        })
        .catch((e) => ({
          exists: null,
          error: e instanceof Error ? e.message : String(e),
        }));

      const probeProgress = await getDocFromServer(doc(db, 'userProgress', uid))
        .then((s) => {
          const d = s.exists() ? (s.data() as Record<string, unknown>) : null;
          return {
            exists: s.exists(),
            keys: d ? Object.keys(d) : [],
          };
        })
        .catch((e) => ({
          exists: null,
          error: e instanceof Error ? e.message : String(e),
        }));

      const probeAttempt = await getDocFromServer(attemptRef)
        .then((s) => ({ exists: s.exists() }))
        .catch((e) => ({
          exists: null,
          error: e instanceof Error ? e.message : String(e),
        }));

      const probeDaily = await getDocFromServer(dailyRef)
        .then((s) => {
          const d = s.exists() ? (s.data() as Record<string, unknown>) : null;
          return {
            exists: s.exists(),
            existingUid: d ? (d.uid ?? null) : null,
            existingDateKey: d ? (d.dateKey ?? null) : null,
            existingTotalAnswered: d ? (d.totalAnswered ?? null) : null,
            existingTotalCorrect: d ? (d.totalCorrect ?? null) : null,
            existingCompletedExams: d ? (d.completedExams ?? null) : null,
            keys: d ? Object.keys(d) : [],
          };
        })
        .catch((e) => ({
          exists: null,
          error: e instanceof Error ? e.message : String(e),
        }));

      logPerfDiag('writeCloud:permissionProbe', 'error', {
        uid,
        attemptId: attempt.attemptId,
        phase: diagState.phase,
        dailyOperation: diagState.dailyOperation,
        probeUser,
        probeProgress,
        probeAttempt,
        probeDaily,
        attemptSummary: diagState.attemptSummary,
        dailySummary: diagState.dailySummary,
        attemptPlainSnapshot: diagState.attemptPlainSnapshot,
        dailyPlainSnapshot: diagState.dailyPlainSnapshot,
      });

      // Isolate which of the two writes in runTransaction is rejected by Firestore rules.
      if (
        diagState.capturedAttemptPayload &&
        diagState.capturedDailyPayload &&
        probeAttempt.exists === false
      ) {
        let attemptWriteStatus = 'skipped';
        let dailyWriteStatus = 'skipped';
        let attemptOk = false;
        let dailyOk = false;

        try {
          await setDoc(attemptRef, {
            ...diagState.capturedAttemptPayload,
            createdAt: serverTimestamp(),
          });
          attemptOk = true;
          attemptWriteStatus = 'ok';
        } catch (attErr) {
          attemptWriteStatus = attErr instanceof Error ? attErr.message : String(attErr);
        }

        if (probeDaily.exists === false) {
          try {
            await setDoc(dailyRef, {
              ...diagState.capturedDailyPayload,
              updatedAt: serverTimestamp(),
            });
            dailyOk = true;
            dailyWriteStatus = 'ok';
          } catch (dayErr) {
            dailyWriteStatus = dayErr instanceof Error ? dayErr.message : String(dayErr);
          }
        } else if (probeDaily.exists === true && attemptOk) {
          try {
            await runTransaction(db, async (tx) => {
              const snap = await tx.get(dailyRef);
              const existingDay = snap.exists()
                ? normalizeDailyRollup(
                    snap.data() as Partial<DailyPerformanceRollup>,
                    uid,
                    attempt.dateKey,
                  )
                : null;
              const updatedDay = applyAttemptToRollup(existingDay, attempt);
              tx.set(dailyRef, {
                uid,
                dateKey: updatedDay.dateKey,
                totalAnswered: updatedDay.totalAnswered,
                totalCorrect: updatedDay.totalCorrect,
                totalWrong: updatedDay.totalWrong,
                totalUnanswered: updatedDay.totalUnanswered,
                completedExams: updatedDay.completedExams,
                totalDurationSeconds: updatedDay.totalDurationSeconds,
                bestAccuracyPercent: updatedDay.bestAccuracyPercent,
                bySubject: updatedDay.bySubject,
                schemaVersion: 1,
                updatedAt: serverTimestamp(),
              });
            });
            dailyOk = true;
            dailyWriteStatus = 'ok_single_tx_update';
          } catch (dayErr) {
            dailyWriteStatus = dayErr instanceof Error ? dayErr.message : String(dayErr);
          }
        } else {
          dailyWriteStatus = `skipped_existing_${String(probeDaily.exists)}`;
        }

        logPerfDiag('writeCloud:splitDiag', attemptOk && dailyOk ? 'ok' : 'error', {
          uid,
          attemptId: attempt.attemptId,
          attemptWriteStatus,
          dailyWriteStatus,
        });

        // If the immutable attempt doc saved cleanly, treat the attempt as saved;
        // loadCloudPerformanceData reconciles daily rollups from performanceAttempts.
        if (attemptOk) {
          return { alreadyExisted: false };
        }
      }
    }

    handleFirestoreError(err, OperationType.WRITE, attemptPath);
  }
}

export async function savePerformanceGoalsCloud(
  uid: string,
  goals: PerformanceGoals,
): Promise<PerformanceGoals> {
  const clean = sanitizePerformanceGoals(goals);
  const goalsRef = doc(db, 'userProgress', uid, 'preferences', 'performanceGoals');
  const goalsPath = `userProgress/${uid}/preferences/performanceGoals`;
  logPerfDiag('goalsCloud:start', 'info', { uid, goalsPath, goals: clean });
  try {
    await setDoc(goalsRef, {
      uid,
      dailyQuestionTarget: clean.dailyQuestionTarget,
      weeklyQuestionTarget: clean.weeklyQuestionTarget,
      schemaVersion: 1,
      updatedAt: serverTimestamp(),
    });
    setPendingGoalsOutbox(uid, null);
    logPerfDiag('goalsCloud:written', 'ok', { uid, goalsPath, goals: clean });
    try {
      const verifyGoals = await getDocFromServer(goalsRef);
      logPerfDiag('goalsCloud:serverVerify', verifyGoals.exists() ? 'ok' : 'error', {
        uid,
        existsOnServer: verifyGoals.exists(),
        data: verifyGoals.exists() ? verifyGoals.data() : null,
      });
    } catch (verifyErr) {
      logPerfDiag('goalsCloud:serverVerifyError', 'warn', {
        uid,
        error: verifyErr instanceof Error ? verifyErr.message : String(verifyErr),
      });
    }
    return clean;
  } catch (err) {
    logPerfDiag('goalsCloud:error', 'error', {
      uid,
      goalsPath,
      error: err instanceof Error ? err.message : String(err),
    });
    handleFirestoreError(err, OperationType.WRITE, goalsPath);
  }
}

export async function savePerformanceGoalsWithOfflineFallback(
  uid: string,
  goals: PerformanceGoals,
): Promise<{ synced: boolean; goals: PerformanceGoals }> {
  const clean = sanitizePerformanceGoals(goals);
  try {
    await savePerformanceGoalsCloud(uid, clean);
    return { synced: true, goals: clean };
  } catch (err) {
    if (isTransientOfflineError(err) || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      setPendingGoalsOutbox(uid, clean);
      return { synced: false, goals: clean };
    }
    throw err;
  }
}

export async function recordAttemptWithOfflineFallback(
  uid: string,
  attempt: PerformanceAttemptRecord,
): Promise<{ synced: boolean }> {
  const clean = sanitizeAttemptRecord({ ...attempt, uid }, uid);
  if (!clean) return { synced: true };

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    enqueuePendingOutboxAttempt(uid, clean);
    logPerfDiag('writeCloud:outcome', 'warn', { uid, attemptId: clean.attemptId, synced: false, reason: 'navigatorOffline' });
    return { synced: false };
  }

  try {
    await recordPerformanceAttemptCloud(uid, clean);
    // Remove from outbox if previously queued
    const remaining = getPendingOutboxAttempts(uid).filter((a) => a.attemptId !== clean.attemptId);
    setPendingOutboxAttempts(uid, remaining);
    logPerfDiag('writeCloud:outcome', 'ok', { uid, attemptId: clean.attemptId, synced: true });
    return { synced: true };
  } catch (err) {
    if (isTransientOfflineError(err) || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      enqueuePendingOutboxAttempt(uid, clean);
      logPerfDiag('writeCloud:outcome', 'warn', {
        uid,
        attemptId: clean.attemptId,
        synced: false,
        reason: 'transientErrorQueuedOutbox',
        error: err instanceof Error ? err.message : String(err),
      });
      return { synced: false };
    }
    logPerfDiag('writeCloud:outcome', 'error', {
      uid,
      attemptId: clean.attemptId,
      synced: false,
      reason: 'nonTransientError',
      error: err instanceof Error ? err.message : String(err),
    });
    throw err;
  }
}

export async function flushPendingPerformanceOutbox(uid: string): Promise<{ flushedCount: number }> {
  if (!uid) return { flushedCount: 0 };
  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    return { flushedCount: 0 };
  }

  let flushedCount = 0;
  const pendingGoals = getPendingGoalsOutbox(uid);
  if (pendingGoals) {
    try {
      await savePerformanceGoalsCloud(uid, pendingGoals);
    } catch (err) {
      logPerfDiag('outbox:goalsFlushError', 'warn', {
        uid,
        error: err instanceof Error ? err.message : String(err),
      });
      if (!isTransientOfflineError(err) && isPermissionDeniedError(err)) {
        // Keep flushing attempts independently; do not abort the entire outbox.
      }
    }
  }

  const pending = getPendingOutboxAttempts(uid);
  if (pending.length === 0) {
    return { flushedCount };
  }

  const stillPending: PerformanceAttemptRecord[] = [];
  for (const att of [...pending].reverse()) {
    try {
      await recordPerformanceAttemptCloud(uid, att);
      flushedCount++;
    } catch (err) {
      stillPending.push(att);
      if (isTransientOfflineError(err) || isPermissionDeniedError(err)) {
        // Stop further attempts while offline or permission-denied; preserve remaining items.
        const processedOrFailed = new Set(stillPending.map((s) => s.attemptId));
        for (const rem of pending) {
          if (rem.attemptId !== att.attemptId && !processedOrFailed.has(rem.attemptId)) {
            stillPending.push(rem);
          }
        }
        break;
      }
    }
  }
  setPendingOutboxAttempts(uid, stillPending);
  return { flushedCount };
}

function isPermissionDeniedError(err: unknown): boolean {
  const msg = (err instanceof Error ? err.message : String(err || '')).toLowerCase();
  return (
    msg.includes('permission-denied') ||
    msg.includes('missing or insufficient permissions') ||
    msg.includes('insufficient permissions')
  );
}

async function fetchServerOrFallbackDoc(ref: ReturnType<typeof doc>) {
  try {
    return await getDocFromServer(ref);
  } catch (err) {
    if (isTransientOfflineError(err)) {
      return getDoc(ref);
    }
    throw err;
  }
}

async function fetchServerOrFallbackDocs(q: ReturnType<typeof query>) {
  try {
    return await getDocsFromServer(q);
  } catch (err) {
    if (isTransientOfflineError(err)) {
      return getDocs(q);
    }
    throw err;
  }
}

export async function loadCloudPerformanceData(uid: string): Promise<{
  goals: PerformanceGoals;
  rollupsByDate: Record<string, DailyPerformanceRollup>;
  recentAttempts: PerformanceAttemptRecord[];
  fromCache: boolean;
}> {
  logPerfDiag('loadCloud:start', 'info', {
    uid,
    pendingOutboxCount: getPendingOutboxAttempts(uid).length,
    hasPendingGoalsOutbox: getPendingGoalsOutbox(uid) !== null,
  });

  try {
    const flushRes = await flushPendingPerformanceOutbox(uid).catch((flushErr) => {
      logPerfDiag('loadCloud:flushOutboxError', 'warn', {
        uid,
        error: flushErr instanceof Error ? flushErr.message : String(flushErr),
      });
      return { flushedCount: 0 };
    });
    logPerfDiag('loadCloud:outboxFlushed', 'info', { uid, flushedCount: flushRes.flushedCount });

    let dailyUsedFallback = false;
    let attemptsUsedFallback = false;
    let dailyOrderErr: string | null = null;
    let attemptsOrderErr: string | null = null;

    const goalsPromise = fetchServerOrFallbackDoc(
      doc(db, 'userProgress', uid, 'preferences', 'performanceGoals'),
    );

    const dailyPromise = fetchServerOrFallbackDocs(
      query(
        collection(db, 'userProgress', uid, 'dailyPerformance'),
        orderBy('dateKey', 'desc'),
        limit(60),
      ),
    ).catch(async (err) => {
      if (isPermissionDeniedError(err) || isTransientOfflineError(err)) {
        throw err;
      }
      dailyUsedFallback = true;
      dailyOrderErr = err instanceof Error ? err.message : String(err);
      return fetchServerOrFallbackDocs(
        query(collection(db, 'userProgress', uid, 'dailyPerformance'), limit(90)),
      );
    });

    const attemptsPromise = fetchServerOrFallbackDocs(
      query(
        collection(db, 'userProgress', uid, 'performanceAttempts'),
        orderBy('endTimeMs', 'desc'),
        limit(100),
      ),
    ).catch(async (err) => {
      if (isPermissionDeniedError(err) || isTransientOfflineError(err)) {
        throw err;
      }
      attemptsUsedFallback = true;
      attemptsOrderErr = err instanceof Error ? err.message : String(err);
      return fetchServerOrFallbackDocs(
        query(collection(db, 'userProgress', uid, 'performanceAttempts'), limit(100)),
      );
    });

    const [goalsSnap, dailySnap, attemptsSnap] = await Promise.all([
      goalsPromise,
      dailyPromise,
      attemptsPromise,
    ]);

    logPerfDiag('loadCloud:queries', 'ok', {
      uid,
      goalsExists: goalsSnap.exists(),
      goalsData: goalsSnap.exists() ? goalsSnap.data() : null,
      dailyDocsCount: dailySnap.docs.length,
      dailyDocIds: dailySnap.docs.map((d) => d.id),
      dailyUsedFallback,
      dailyOrderErr,
      attemptsDocsCount: attemptsSnap.docs.length,
      attemptDocIds: attemptsSnap.docs.map((d) => d.id),
      attemptsUsedFallback,
      attemptsOrderErr,
    });

    const cloudGoals = goalsSnap.exists()
      ? sanitizePerformanceGoals(goalsSnap.data())
      : DEFAULT_PERFORMANCE_GOALS;

    const cloudRollups: Record<string, DailyPerformanceRollup> = {};
    dailySnap.docs.forEach((d) => {
      const data = d.data() as Partial<DailyPerformanceRollup>;
      const dateKey = isValidDateKey(data.dateKey) ? data.dateKey : d.id;
      if (!isValidDateKey(dateKey)) return;
      cloudRollups[dateKey] = normalizeDailyRollup(data, uid, dateKey);
    });

    const cloudAttempts: PerformanceAttemptRecord[] = [];
    attemptsSnap.docs.forEach((d) => {
      const clean = sanitizeAttemptRecord(d.data(), uid);
      if (clean && clean.uid === uid) cloudAttempts.push(clean);
    });
    cloudAttempts.sort((a, b) => (b.endTimeMs || 0) - (a.endTimeMs || 0));

    // Reconcile daily rollups against fetched attempts so any lagged/missing day rollup still displays accurately
    const rebuiltFromAttempts = buildRollupsFromAttempts(cloudAttempts, uid);
    for (const [dateKey, rebuilt] of Object.entries(rebuiltFromAttempts)) {
      const existingDay = cloudRollups[dateKey];
      if (!existingDay || rebuilt.totalAnswered > existingDay.totalAnswered) {
        cloudRollups[dateKey] = rebuilt;
      }
    }

    writeCachedCloudPerformance(uid, {
      goals: cloudGoals,
      rollupsByDate: cloudRollups,
      recentAttempts: cloudAttempts,
    });

    const combined = combineCloudAndPendingPerformance({
      uid,
      cloudGoals,
      cloudRollups,
      cloudAttempts,
    });

    logPerfDiag('loadCloud:serviceReturn', 'ok', {
      uid,
      goals: combined.goals,
      rollupDateKeys: Object.keys(combined.rollupsByDate),
      recentAttemptsCount: combined.recentAttempts.length,
      recentAttemptIds: combined.recentAttempts.map((a) => a.attemptId),
      fromCache: false,
    });

    return {
      ...combined,
      fromCache: false,
    };
  } catch (err) {
    const cached = readCachedCloudPerformance(uid);
    const hasPendingOutbox =
      getPendingOutboxAttempts(uid).length > 0 || getPendingGoalsOutbox(uid) !== null;
    const isOffline = typeof navigator !== 'undefined' && !navigator.onLine;
    const rawMsg = err instanceof Error ? err.message : String(err);

    logPerfDiag('loadCloud:error', 'error', {
      uid,
      error: rawMsg,
      isOffline,
      hasCached: cached !== null,
      hasPendingOutbox,
    });

    if ((isTransientOfflineError(err) && (cached !== null || hasPendingOutbox || isOffline)) || isOffline) {
      const combined = combineCloudAndPendingPerformance({
        uid,
        cloudGoals: cached?.goals || DEFAULT_PERFORMANCE_GOALS,
        cloudRollups: cached?.rollupsByDate || {},
        cloudAttempts: cached?.recentAttempts || [],
      });
      return {
        ...combined,
        fromCache: true,
      };
    }
    handleFirestoreError(err, OperationType.GET, `userProgress/${uid}/dailyPerformance`);
  }
}

export async function mergeGuestPerformanceIntoCloud(uid: string): Promise<void> {
  const guestAttempts = getGuestPerformanceAttempts();
  const guestGoals = getGuestPerformanceGoals();

  for (const att of [...guestAttempts].reverse()) {
    const res = await recordAttemptWithOfflineFallback(uid, { ...att, uid });
    void res;
  }

  const hasCustomGuestGoals =
    guestGoals.dailyQuestionTarget !== DEFAULT_PERFORMANCE_GOALS.dailyQuestionTarget ||
    guestGoals.weeklyQuestionTarget !== DEFAULT_PERFORMANCE_GOALS.weeklyQuestionTarget;
  if (hasCustomGuestGoals) {
    try {
      const existingSnap = await getDoc(
        doc(db, 'userProgress', uid, 'preferences', 'performanceGoals'),
      );
      if (!existingSnap.exists()) {
        await savePerformanceGoalsWithOfflineFallback(uid, guestGoals);
      }
    } catch {
      // ignore if offline or already set
    }
  }

  clearGuestPerformanceData();
}

export async function clearCloudPerformanceData(uid: string): Promise<void> {
  clearAllUserPerformanceStorage(uid);
  try {
    for (let pass = 0; pass < 5; pass++) {
      const [attSnap, dailySnap] = await Promise.all([
        getDocs(query(collection(db, 'userProgress', uid, 'performanceAttempts'), limit(100))),
        getDocs(query(collection(db, 'userProgress', uid, 'dailyPerformance'), limit(90))),
      ]);

      const batch = writeBatch(db);
      attSnap.docs.forEach((d) => batch.delete(d.ref));
      dailySnap.docs.forEach((d) => batch.delete(d.ref));
      if (pass === 0) {
        batch.delete(doc(db, 'userProgress', uid, 'preferences', 'performanceGoals'));
      }
      if (pass === 0 || attSnap.docs.length > 0 || dailySnap.docs.length > 0) {
        await batch.commit();
      }
      if (attSnap.docs.length < 100 && dailySnap.docs.length < 90) {
        break;
      }
    }
  } catch (err) {
    // Fallback if one-off doc missing is handled gracefully by batch delete,
    // still surface unexpected permission errors.
    try {
      await deleteDoc(doc(db, 'userProgress', uid, 'preferences', 'performanceGoals'));
    } catch {
      // ignore
    }
    handleFirestoreError(err, OperationType.DELETE, `userProgress/${uid}/performanceAttempts`);
  }
}

export function loadGuestPerformanceState(): {
  goals: PerformanceGoals;
  rollupsByDate: Record<string, DailyPerformanceRollup>;
  recentAttempts: PerformanceAttemptRecord[];
} {
  const attempts = getGuestPerformanceAttempts().sort(
    (a, b) => (b.endTimeMs || 0) - (a.endTimeMs || 0),
  );
  const goals = getGuestPerformanceGoals();
  const rollupsByDate = buildRollupsFromAttempts(attempts, 'guest');
  return {
    goals,
    rollupsByDate,
    recentAttempts: attempts,
  };
}
