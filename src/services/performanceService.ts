import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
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
        if (clean) recentAttempts.push(clean);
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
  return (
    msg.includes('unavailable') ||
    msg.includes('client is offline') ||
    msg.includes('network-request-failed') ||
    msg.includes('failed to get document because the client is offline') ||
    msg.includes('deadline-exceeded')
  );
}

export async function recordPerformanceAttemptCloud(
  uid: string,
  rawAttempt: PerformanceAttemptRecord,
): Promise<{ alreadyExisted: boolean }> {
  const attempt = sanitizeAttemptRecord({ ...rawAttempt, uid }, uid);
  if (!attempt) {
    return { alreadyExisted: false };
  }

  const attemptRef = doc(db, 'userProgress', uid, 'performanceAttempts', attempt.attemptId);
  const dailyRef = doc(db, 'userProgress', uid, 'dailyPerformance', attempt.dateKey);

  try {
    const result = await runTransaction(db, async (tx) => {
      const [attSnap, dailySnap] = await Promise.all([tx.get(attemptRef), tx.get(dailyRef)]);
      if (attSnap.exists()) {
        return { alreadyExisted: true };
      }

      const existingDaily = dailySnap.exists()
        ? normalizeDailyRollup(dailySnap.data() as Partial<DailyPerformanceRollup>, uid, attempt.dateKey)
        : null;
      const nextDaily = applyAttemptToRollup(existingDaily, attempt);

      tx.set(attemptRef, {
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
      });

      tx.set(dailyRef, {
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
      });

      return { alreadyExisted: false };
    });

    return result;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userProgress/${uid}/performanceAttempts/${attempt.attemptId}`);
  }
}

export async function savePerformanceGoalsCloud(
  uid: string,
  goals: PerformanceGoals,
): Promise<PerformanceGoals> {
  const clean = sanitizePerformanceGoals(goals);
  try {
    await setDoc(doc(db, 'userProgress', uid, 'preferences', 'performanceGoals'), {
      uid,
      dailyQuestionTarget: clean.dailyQuestionTarget,
      weeklyQuestionTarget: clean.weeklyQuestionTarget,
      schemaVersion: 1,
      updatedAt: serverTimestamp(),
    });
    setPendingGoalsOutbox(uid, null);
    return clean;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `userProgress/${uid}/preferences/performanceGoals`);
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
    return { synced: false };
  }

  try {
    await recordPerformanceAttemptCloud(uid, clean);
    // Remove from outbox if previously queued
    const remaining = getPendingOutboxAttempts(uid).filter((a) => a.attemptId !== clean.attemptId);
    setPendingOutboxAttempts(uid, remaining);
    return { synced: true };
  } catch (err) {
    if (isTransientOfflineError(err) || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      enqueuePendingOutboxAttempt(uid, clean);
      return { synced: false };
    }
    // Even on unexpected non-permission errors keep it out of silent drop by queueing if offline-like;
    // permission errors still surface to caller / logger.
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
      if (!isTransientOfflineError(err)) throw err;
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
      if (isTransientOfflineError(err)) {
        // Stop further attempts while offline; preserve remaining items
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

export async function loadCloudPerformanceData(uid: string): Promise<{
  goals: PerformanceGoals;
  rollupsByDate: Record<string, DailyPerformanceRollup>;
  recentAttempts: PerformanceAttemptRecord[];
  fromCache: boolean;
}> {
  try {
    await flushPendingPerformanceOutbox(uid).catch(() => ({ flushedCount: 0 }));

    const [goalsSnap, dailySnap, attemptsSnap] = await Promise.all([
      getDoc(doc(db, 'userProgress', uid, 'preferences', 'performanceGoals')),
      getDocs(
        query(
          collection(db, 'userProgress', uid, 'dailyPerformance'),
          orderBy('dateKey', 'desc'),
          limit(60),
        ),
      ),
      getDocs(
        query(
          collection(db, 'userProgress', uid, 'performanceAttempts'),
          orderBy('endTimeMs', 'desc'),
          limit(100),
        ),
      ),
    ]);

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
      if (clean) cloudAttempts.push(clean);
    });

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

    return {
      ...combined,
      fromCache: false,
    };
  } catch (err) {
    if (isTransientOfflineError(err) || (typeof navigator !== 'undefined' && !navigator.onLine)) {
      const cached = readCachedCloudPerformance(uid);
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
    const [attSnap, dailySnap] = await Promise.all([
      getDocs(query(collection(db, 'userProgress', uid, 'performanceAttempts'), limit(100))),
      getDocs(query(collection(db, 'userProgress', uid, 'dailyPerformance'), limit(90))),
    ]);

    const batch = writeBatch(db);
    attSnap.docs.forEach((d) => batch.delete(d.ref));
    dailySnap.docs.forEach((d) => batch.delete(d.ref));
    batch.delete(doc(db, 'userProgress', uid, 'preferences', 'performanceGoals'));
    await batch.commit();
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
