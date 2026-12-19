import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { collection, doc, getDoc, getDocs, limit, query, setDoc } from 'firebase/firestore';
import { db } from '../src/services/firebase';
import {
  clearAllUserPerformanceStorage,
  clearGuestPerformanceData,
  clearUserPerformanceCache,
  combineCloudAndPendingPerformance,
  enqueuePendingOutboxAttempt,
  getGuestPerformanceAttempts,
  getGuestPerformanceGoals,
  getPendingOutboxAttempts,
  loadGuestPerformanceState,
  readCachedCloudPerformance,
  saveGuestPerformanceAttempt,
  saveGuestPerformanceGoals,
} from '../src/services/performanceService';
import { DailyPerformanceRollup, PerformanceAttemptRecord, PerformanceGoals } from '../src/types';
import {
  applyAttemptToRollup,
  buildAttemptRecord,
  buildRollupsFromAttempts,
  computePerformanceDashboardSnapshot,
  DEFAULT_PERFORMANCE_GOALS,
} from '../src/utils/performanceEngine';
import { STORAGE_KEYS } from '../src/utils/storage';
import { ShuffledQuestion } from '../src/types';

// Install deterministic in-memory localStorage for Node execution
const memStore = new Map<string, string>();
Object.defineProperty(globalThis, 'localStorage', {
  value: {
    getItem: (k: string) => (memStore.has(k) ? memStore.get(k)! : null),
    setItem: (k: string, v: string) => {
      memStore.set(k, String(v));
    },
    removeItem: (k: string) => {
      memStore.delete(k);
    },
    clear: () => {
      memStore.clear();
    },
    key: (idx: number) => Array.from(memStore.keys())[idx] ?? null,
    get length() {
      return memStore.size;
    },
  },
  configurable: true,
});

function makeQ(id: string, subject: 'math' | 'biology' = 'math', answer = 0): ShuffledQuestion {
  return {
    id,
    subject,
    lessonId: `${subject}_l1`,
    lessonTitle: 'درس تجريبي',
    period: 'period1',
    difficulty: 'medium',
    q: `سؤال ${id}`,
    options: ['أ', 'ب', 'ج', 'د'],
    answer,
    hint: '',
    explanation: 'شرح',
    shuffledOptions: ['أ', 'ب', 'ج', 'د'],
    shuffledAnswerIndex: answer,
  };
}

async function main() {
  const uidA = 'uid_student_A_111';
  const uidB = 'uid_student_B_222';

  // 1) Live Cloud Firestore unauthenticated probe (actual network call against deployed rules)
  const liveProbeTargets = [
    {
      label: 'GET userProgress/{uid}/preferences/performanceGoals',
      run: () => getDoc(doc(db, 'userProgress', uidA, 'preferences', 'performanceGoals')),
    },
    {
      label: 'LIST userProgress/{uid}/performanceAttempts',
      run: () => getDocs(query(collection(db, 'userProgress', uidA, 'performanceAttempts'), limit(10))),
    },
    {
      label: 'LIST userProgress/{uid}/dailyPerformance',
      run: () => getDocs(query(collection(db, 'userProgress', uidA, 'dailyPerformance'), limit(10))),
    },
    {
      label: 'WRITE userProgress/{uid}/preferences/performanceGoals',
      run: () =>
        setDoc(doc(db, 'userProgress', uidA, 'preferences', 'performanceGoals'), {
          uid: uidA,
          dailyQuestionTarget: 25,
          weeklyQuestionTarget: 150,
          schemaVersion: 1,
        }),
    },
  ];

  for (const probe of liveProbeTargets) {
    let denied = false;
    let errCode = '';
    try {
      await probe.run();
    } catch (err: unknown) {
      errCode = String((err as { code?: string })?.code || (err as Error)?.message || '');
      denied = errCode.includes('permission-denied') || errCode.includes('PERMISSION_DENIED');
    }
    assert.ok(denied, `Live Firestore probe should reject unauthenticated ${probe.label}, got: ${errCode || 'ALLOWED!'}`);
    console.log(`PASS [Live Firestore Rules]: Rejected unauthenticated ${probe.label} (${errCode})`);
  }

  // 2) Multi-account isolated lifecycle simulation (Account A -> SignOut -> Account B -> SignOut -> Account A -> Account B)
  interface CloudAccountStore {
    goals: PerformanceGoals;
    attempts: PerformanceAttemptRecord[];
    rollups: Record<string, DailyPerformanceRollup>;
  }
  const mockCloudDb = new Map<string, CloudAccountStore>();
  const ensureCloud = (uid: string): CloudAccountStore => {
    if (!mockCloudDb.has(uid)) {
      mockCloudDb.set(uid, { goals: DEFAULT_PERFORMANCE_GOALS, attempts: [], rollups: {} });
    }
    return mockCloudDb.get(uid)!;
  };

  // Step 1-2: Account A logs in, completes an exam in Math (4/5 correct), sets goals (40/240)
  const fixedNow = Date.UTC(2026, 11, 16, 10, 0, 0);
  const attA = buildAttemptRecord({
    uid: uidA,
    attemptId: 'exam_a_1',
    mode: 'exam',
    subject: 'math',
    questions: [makeQ('m1'), makeQ('m2'), makeQ('m3'), makeQ('m4'), makeQ('m5')],
    userAnswers: [0, 0, 0, 0, 1], // 4/5 = 80%
    startTimeMs: fixedNow - 120_000,
    endTimeMs: fixedNow,
  })!;
  assert.ok(attA);
  const cloudA = ensureCloud(uidA);
  cloudA.attempts.push(attA);
  cloudA.rollups[attA.dateKey] = applyAttemptToRollup(cloudA.rollups[attA.dateKey], attA);
  cloudA.goals = { dailyQuestionTarget: 40, weeklyQuestionTarget: 240 };
  // Also simulate writing cache & pending outbox for A
  localStorage.setItem(
    `${STORAGE_KEYS.PERF_CACHE_PREFIX}${uidA}`,
    JSON.stringify({ goals: cloudA.goals, rollupsByDate: cloudA.rollups, recentAttempts: cloudA.attempts, cachedAtMs: fixedNow }),
  );
  enqueuePendingOutboxAttempt(uidA, attA);
  assert.ok(readCachedCloudPerformance(uidA) !== null);

  // Step 3: Account A signs out -> read cache & guest storage must be wiped; A's outbox stays isolated under uidA
  clearUserPerformanceCache(uidA);
  clearGuestPerformanceData();
  assert.equal(readCachedCloudPerformance(uidA), null);
  assert.equal(getGuestPerformanceAttempts().length, 0);
  assert.equal(getGuestPerformanceGoals().dailyQuestionTarget, DEFAULT_PERFORMANCE_GOALS.dailyQuestionTarget);

  // Step 4-5: Account B logs in -> must have ZERO visibility into Account A's attempts, rollups, outbox, or goals
  const cloudB = ensureCloud(uidB);
  const stateBInitial = combineCloudAndPendingPerformance({
    uid: uidB,
    cloudGoals: cloudB.goals,
    cloudRollups: cloudB.rollups,
    cloudAttempts: cloudB.attempts,
  });
  const snapBInitial = computePerformanceDashboardSnapshot({
    rollupsByDate: stateBInitial.rollupsByDate,
    recentAttempts: stateBInitial.recentAttempts,
    goals: stateBInitial.goals,
    nowMs: fixedNow,
  });
  assert.equal(snapBInitial.today.answeredQuestions, 0);
  assert.equal(snapBInitial.today.completedExams, 0);
  assert.equal(snapBInitial.goals.dailyQuestionTarget, DEFAULT_PERFORMANCE_GOALS.dailyQuestionTarget);
  assert.equal(stateBInitial.recentAttempts.length, 0);
  assert.equal(getPendingOutboxAttempts(uidB).length, 0);

  // Step 6: Account B completes an exam in Biology (2/4 correct) and sets custom goals (15/75)
  const attB = buildAttemptRecord({
    uid: uidB,
    attemptId: 'exam_b_1',
    mode: 'challenge',
    subject: 'biology',
    questions: [makeQ('b1', 'biology'), makeQ('b2', 'biology'), makeQ('b3', 'biology'), makeQ('b4', 'biology')],
    userAnswers: [0, 0, 2, 3], // 2/4 = 50%
    startTimeMs: fixedNow + 60_000,
    endTimeMs: fixedNow + 180_000,
  })!;
  cloudB.attempts.push(attB);
  cloudB.rollups[attB.dateKey] = applyAttemptToRollup(cloudB.rollups[attB.dateKey], attB);
  cloudB.goals = { dailyQuestionTarget: 15, weeklyQuestionTarget: 75 };

  // Step 7-8: Account B signs out; Account A logs back in -> Account A sees ONLY A's data (5 answered, 80%, goals 40/240)
  clearUserPerformanceCache(uidB);
  clearGuestPerformanceData();
  const stateAReload = combineCloudAndPendingPerformance({
    uid: uidA,
    cloudGoals: cloudA.goals,
    cloudRollups: cloudA.rollups,
    cloudAttempts: cloudA.attempts,
  });
  const snapAReload = computePerformanceDashboardSnapshot({
    rollupsByDate: stateAReload.rollupsByDate,
    recentAttempts: stateAReload.recentAttempts,
    goals: stateAReload.goals,
    nowMs: fixedNow + 200_000,
  });
  assert.equal(snapAReload.today.answeredQuestions, 5);
  assert.equal(snapAReload.today.accuracyPercent, 80);
  assert.equal(snapAReload.goals.dailyQuestionTarget, 40);
  assert.equal(snapAReload.recentAttempts.length, 1);
  assert.equal(snapAReload.recentAttempts[0].subject, 'math');

  // Step 9: Switch back to Account B -> Account B sees ONLY B's data (4 answered, 50%, goals 15/75)
  clearUserPerformanceCache(uidA);
  const stateBReload = combineCloudAndPendingPerformance({
    uid: uidB,
    cloudGoals: cloudB.goals,
    cloudRollups: cloudB.rollups,
    cloudAttempts: cloudB.attempts,
  });
  const snapBReload = computePerformanceDashboardSnapshot({
    rollupsByDate: stateBReload.rollupsByDate,
    recentAttempts: stateBReload.recentAttempts,
    goals: stateBReload.goals,
    nowMs: fixedNow + 240_000,
  });
  assert.equal(snapBReload.today.answeredQuestions, 4);
  assert.equal(snapBReload.today.accuracyPercent, 50);
  assert.equal(snapBReload.goals.dailyQuestionTarget, 15);
  assert.equal(snapBReload.recentAttempts[0].subject, 'biology');
  console.log('PASS [Multi-Account Simulation]: Account A and Account B stay 100% isolated across sign-out/sign-in cycles');

  // 3) Guest isolation check: guest storage does not bleed into Account A/B
  saveGuestPerformanceAttempt(attA);
  saveGuestPerformanceGoals({ dailyQuestionTarget: 99, weeklyQuestionTarget: 999 });
  assert.equal(loadGuestPerformanceState().recentAttempts.length, 1);
  const freshUid = 'uid_student_C_333';
  const freshCombined = combineCloudAndPendingPerformance({
    uid: freshUid,
    cloudGoals: DEFAULT_PERFORMANCE_GOALS,
    cloudRollups: buildRollupsFromAttempts([], freshUid),
    cloudAttempts: [],
  });
  assert.equal(freshCombined.recentAttempts.length, 0);
  assert.equal(freshCombined.goals.dailyQuestionTarget, DEFAULT_PERFORMANCE_GOALS.dailyQuestionTarget);
  clearAllUserPerformanceStorage(uidA);
  clearAllUserPerformanceStorage(uidB);
  clearGuestPerformanceData();
  console.log('PASS [Guest Isolation]: Guest localStorage keys never pollute authenticated UID reads');

  // 4) Static verification of App.tsx epoch guards & firestore.rules UID ownership checks
  const appTsx = fs.readFileSync(path.resolve('src/App.tsx'), 'utf8');
  assert.ok(appTsx.includes('authSessionEpochRef'), 'App.tsx must guard async auth flights with authSessionEpochRef');
  assert.ok(appTsx.includes('activeAuthUidRef'), 'App.tsx must track activeAuthUidRef to prevent stale UID overwrites');
  assert.ok(appTsx.includes('recordedAttemptIdsRef.current.clear()'), 'App.tsx must clear recordedAttemptIdsRef on sign-out/switch');

  const rules = fs.readFileSync(path.resolve('firestore.rules'), 'utf8');
  assert.ok(rules.includes('function isOwner(uid) {\n      return isVerifiedUser() && request.auth.uid == uid;\n    }'));
  assert.ok(rules.includes('match /performanceAttempts/{attemptId}'));
  assert.ok(rules.includes('allow update: if false;'));
  assert.ok(rules.includes('match /dailyPerformance/{dateKey}'));
  console.log('PASS [Static Security Audit]: App.tsx epoch guards and firestore.rules UID ownership rules verified');
}

main().catch((err) => {
  console.error('AUDIT FAILED:', err);
  process.exit(1);
});
