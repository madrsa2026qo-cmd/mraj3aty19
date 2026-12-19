import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  ALL_SUBJECT_KEYS,
  applyAttemptToRollup,
  buildAttemptRecord,
  buildRollupsFromAttempts,
  computeAccuracyPercent,
  computePerformanceDashboardSnapshot,
  getPreviousSaudiWeekDates,
  getRiyadhDateParts,
  getSaudiWeekDates,
  sanitizePerformanceGoals,
} from '../src/utils/performanceEngine';
import {
  combineCloudAndPendingPerformance,
  isTransientOfflineError,
} from '../src/services/performanceService';
import { PerformanceAttemptRecord, ShuffledQuestion } from '../src/types';

function makeMockQuestion(id: string, answerIdx = 0): ShuffledQuestion {
  return {
    id,
    subject: 'math',
    period: 'period1',
    lessonId: 'math_l1',
    lessonTitle: 'درس تجريبي',
    difficulty: 'medium',
    q: `سؤال ${id}`,
    options: ['أ', 'ب', 'ج', 'د'],
    answer: answerIdx,
    hint: 'تلميح',
    explanation: 'شرح',
    shuffledOptions: ['أ', 'ب', 'ج', 'د'],
    shuffledAnswerIndex: answerIdx,
  };
}

let passed = 0;
function test(name: string, fn: () => void) {
  try {
    fn();
    passed++;
    console.log(`PASS: ${name}`);
  } catch (err) {
    console.error(`FAIL: ${name}`);
    throw err;
  }
}

// 1. Asia/Riyadh timezone & Sunday-Saturday week boundaries
test('Asia/Riyadh date conversion shifts UTC 21:30 Saturday into Sunday in Saudi Arabia', () => {
  // 2026-12-12 is a Saturday. 21:30 UTC == 00:30 Sunday 2026-12-13 in Asia/Riyadh (UTC+3)
  const utcSaturdayLate = Date.UTC(2026, 11, 12, 21, 30, 0);
  const parts = getRiyadhDateParts(utcSaturdayLate);
  assert.equal(parts.dateKey, '2026-12-13');
  assert.equal(parts.hour, 0);
  assert.equal(parts.weekdayIndex, 0); // Sunday
});

test('Saudi week returns 7 consecutive days Sunday -> Saturday', () => {
  const week = getSaudiWeekDates('2026-12-16'); // Wednesday
  assert.equal(week.length, 7);
  assert.equal(week[0], '2026-12-13'); // Sunday
  assert.equal(week[6], '2026-12-19'); // Saturday
  const prev = getPreviousSaudiWeekDates('2026-12-16');
  assert.equal(prev[0], '2026-12-06');
  assert.equal(prev[6], '2026-12-12');
});

// 2. Accuracy math & exclusion of unanswered questions
test('Unanswered (null) questions are excluded from correct, wrong, and accuracy denominator', () => {
  const questions = Array.from({ length: 10 }, (_, i) => makeMockQuestion(`q${i}`, 1));
  // 6 correct (1), 2 wrong (0), 2 unanswered (null)
  const answers: (number | null)[] = [1, 1, 1, 1, 1, 1, 0, 0, null, null];
  const record = buildAttemptRecord({
    uid: 'student_1',
    attemptId: 'att_unanswered_test',
    mode: 'exam',
    subject: 'math',
    questions,
    userAnswers: answers,
    startTimeMs: 1765800000000,
    endTimeMs: 1765800120000,
  });
  assert.ok(record);
  assert.equal(record.totalQuestions, 10);
  assert.equal(record.answeredQuestions, 8);
  assert.equal(record.correctCount, 6);
  assert.equal(record.wrongCount, 2);
  assert.equal(record.unansweredCount, 2);
  assert.equal(record.accuracyPercent, 75); // 6 / 8 = 75%, NOT 60%
  assert.equal(record.durationSeconds, 120);
});

test('Exam ended with 0 answered questions returns null (not recorded)', () => {
  const questions = [makeMockQuestion('q0', 0), makeMockQuestion('q1', 1)];
  const record = buildAttemptRecord({
    uid: 'student_1',
    attemptId: 'att_empty_test',
    mode: 'exam',
    subject: 'biology',
    questions,
    userAnswers: [null, null],
    startTimeMs: 1765800000000,
    endTimeMs: 1765800010000,
  });
  assert.equal(record, null);
});

// 3. Weekly accuracy uses (totalCorrect / totalAnswered) * 100, NOT average of daily %
test('Weekly accuracy computes weighted totalCorrect / totalAnswered and marks unstudied days null', () => {
  const sundayNoonRiyadh = Date.UTC(2026, 11, 13, 9, 0, 0); // 12:00 Riyadh
  const mondayNoonRiyadh = Date.UTC(2026, 11, 14, 9, 0, 0);
  const wednesdayNoonRiyadh = Date.UTC(2026, 11, 16, 9, 0, 0);

  const attSun: PerformanceAttemptRecord = {
    uid: 'u1',
    attemptId: 'att_sun',
    mode: 'exam',
    subject: 'biology',
    subjectName: 'الأحياء 1',
    dateKey: '2026-12-13',
    hourRiyadh: 12,
    startTimeMs: sundayNoonRiyadh - 60000,
    endTimeMs: sundayNoonRiyadh,
    durationSeconds: 60,
    totalQuestions: 10,
    answeredQuestions: 10,
    correctCount: 10,
    wrongCount: 0,
    unansweredCount: 0,
    accuracyPercent: 100,
  };
  const attMon: PerformanceAttemptRecord = {
    uid: 'u1',
    attemptId: 'att_mon',
    mode: 'challenge',
    subject: 'chemistry',
    subjectName: 'الكيمياء 1',
    dateKey: '2026-12-14',
    hourRiyadh: 12,
    startTimeMs: mondayNoonRiyadh - 45000,
    endTimeMs: mondayNoonRiyadh,
    durationSeconds: 45,
    totalQuestions: 2,
    answeredQuestions: 2,
    correctCount: 0,
    wrongCount: 2,
    unansweredCount: 0,
    accuracyPercent: 0,
  };

  const rollups = buildRollupsFromAttempts([attSun, attMon], 'u1');
  const snap = computePerformanceDashboardSnapshot({
    rollupsByDate: rollups,
    recentAttempts: [attSun, attMon],
    goals: { dailyQuestionTarget: 20, weeklyQuestionTarget: 100 },
    nowMs: wednesdayNoonRiyadh,
  });

  // Total 10/12 = 83.3% (NOT average (100+0)/2 = 50%)
  assert.equal(snap.week.answeredQuestions, 12);
  assert.equal(snap.week.correctCount, 10);
  assert.equal(snap.week.wrongCount, 2);
  assert.equal(snap.week.accuracyPercent, 83.3);
  assert.equal(snap.week.completedExams, 2);
  assert.equal(snap.week.mostPracticedSubject?.subject, 'biology');
  assert.equal(snap.week.bestDay?.dateKey, '2026-12-13');

  // Unstudied Tuesday must be null accuracy and hasData=false
  const tuesday = snap.week.days.find((d) => d.dateKey === '2026-12-15');
  assert.ok(tuesday);
  assert.equal(tuesday.hasData, false);
  assert.equal(tuesday.accuracyPercent, null);
  assert.equal(tuesday.answered, 0);
});

// 4. Duplicate attemptId idempotency & cloud+pending merge
test('Duplicate attemptId is never double-counted in rollups or cloud+pending combine', () => {
  const att: PerformanceAttemptRecord = {
    uid: 'u1',
    attemptId: 'att_dup_1',
    mode: 'exam',
    subject: 'math',
    subjectName: 'الرياضيات 1-1',
    dateKey: '2026-12-16',
    hourRiyadh: 15,
    startTimeMs: 1765886400000,
    endTimeMs: 1765886500000,
    durationSeconds: 100,
    totalQuestions: 5,
    answeredQuestions: 5,
    correctCount: 4,
    wrongCount: 1,
    unansweredCount: 0,
    accuracyPercent: 80,
  };

  const rollups = buildRollupsFromAttempts([att, att], 'u1');
  assert.equal(rollups['2026-12-16'].totalAnswered, 5);
  assert.equal(rollups['2026-12-16'].completedExams, 1);

  // Also test combineCloudAndPendingPerformance when localStorage isn't populated (returns cloud exactly)
  const combined = combineCloudAndPendingPerformance({
    uid: 'u1',
    cloudGoals: { dailyQuestionTarget: 30, weeklyQuestionTarget: 150 },
    cloudRollups: rollups,
    cloudAttempts: [att],
  });
  assert.equal(combined.rollupsByDate['2026-12-16'].totalAnswered, 5);
  assert.equal(combined.recentAttempts.length, 1);
});

// 5. Previous week comparison & consecutive study streak
test('Previous week delta and consecutive study streak compute accurately', () => {
  const prevSat: PerformanceAttemptRecord = {
    uid: 'u1',
    attemptId: 'att_prev_sat',
    mode: 'exam',
    subject: 'english',
    subjectName: 'اللغة الإنجليزية (Mega Goal 1)',
    dateKey: '2026-12-12', // Saturday of prev week
    hourRiyadh: 18,
    startTimeMs: 1000,
    endTimeMs: 2000,
    durationSeconds: 90,
    totalQuestions: 10,
    answeredQuestions: 10,
    correctCount: 7,
    wrongCount: 3,
    unansweredCount: 0,
    accuracyPercent: 70,
  };
  const currSun: PerformanceAttemptRecord = {
    ...prevSat,
    attemptId: 'att_curr_sun',
    dateKey: '2026-12-13', // Sunday of curr week
    correctCount: 9,
    wrongCount: 1,
    accuracyPercent: 90,
  };
  const currMon: PerformanceAttemptRecord = {
    ...prevSat,
    attemptId: 'att_curr_mon',
    dateKey: '2026-12-14', // Monday of curr week
    correctCount: 8,
    wrongCount: 2,
    accuracyPercent: 80,
  };

  const rollups = buildRollupsFromAttempts([prevSat, currSun, currMon], 'u1');
  const mondayEndRiyadh = Date.UTC(2026, 11, 14, 15, 0, 0);
  const snap = computePerformanceDashboardSnapshot({
    rollupsByDate: rollups,
    recentAttempts: [prevSat, currSun, currMon],
    goals: { dailyQuestionTarget: 10, weeklyQuestionTarget: 50 },
    nowMs: mondayEndRiyadh,
  });

  // Current week: 17/20 = 85%, Prev week: 7/10 = 70% => +15 pts
  assert.equal(snap.week.accuracyPercent, 85);
  assert.equal(snap.week.prevWeek.hasData, true);
  assert.equal(snap.week.prevWeek.accuracyPercent, 70);
  assert.equal(snap.week.prevWeek.deltaPercentagePoints, 15);
  assert.equal(snap.insights.studyStreakDays, 3); // 12, 13, 14 consecutive
  assert.equal(snap.homeTrend.direction, 'up');
});

// 6. Goals sanitization & recommendation truthfulness
test('Goals clamp within Firestore rule bounds and recommendations reflect weakest subject', () => {
  const clamped = sanitizePerformanceGoals({ dailyQuestionTarget: 1, weeklyQuestionTarget: 99999 });
  assert.equal(clamped.dailyQuestionTarget, 5);
  assert.equal(clamped.weeklyQuestionTarget, 3500);

  const mathAtt: PerformanceAttemptRecord = {
    uid: 'u1',
    attemptId: 'att_m',
    mode: 'exam',
    subject: 'math',
    subjectName: 'الرياضيات 1-1',
    dateKey: '2026-12-16',
    hourRiyadh: 10,
    startTimeMs: 1000,
    endTimeMs: 5000,
    durationSeconds: 120,
    totalQuestions: 10,
    answeredQuestions: 10,
    correctCount: 5,
    wrongCount: 5,
    unansweredCount: 0,
    accuracyPercent: 50,
  };
  const bioAtt: PerformanceAttemptRecord = {
    ...mathAtt,
    attemptId: 'att_b',
    subject: 'biology',
    subjectName: 'الأحياء 1',
    correctCount: 9,
    wrongCount: 1,
    accuracyPercent: 90,
  };

  let rollup = applyAttemptToRollup(null, mathAtt);
  rollup = applyAttemptToRollup(rollup, bioAtt);

  const snap = computePerformanceDashboardSnapshot({
    rollupsByDate: { '2026-12-16': rollup },
    recentAttempts: [mathAtt, bioAtt],
    nowMs: Date.UTC(2026, 11, 16, 10, 0, 0),
  });

  assert.equal(snap.insights.bestSubjectOverall?.subject, 'biology');
  assert.equal(snap.insights.weakestSubjectOverall?.subject, 'math');
  assert.ok(snap.insights.recommendations.some((r) => r.id === 'focus_weakest' && r.detail.includes('50%')));
  assert.equal(computeAccuracyPercent(0, 0), 0);
});

// 7. Blueprint & Firestore rules synchronization check
test('firestore.rules and firebase-blueprint.json contain all performance collections and invariants', () => {
  const blueprint = JSON.parse(readFileSync('firebase-blueprint.json', 'utf8'));
  assert.ok(blueprint.entities.PerformanceGoals);
  assert.ok(blueprint.entities.PerformanceAttempt);
  assert.ok(blueprint.entities.DailyPerformance);
  assert.ok(blueprint.firestore['/userProgress/{uid}/preferences/performanceGoals']);
  assert.ok(blueprint.firestore['/userProgress/{uid}/performanceAttempts/{attemptId}']);
  assert.ok(blueprint.firestore['/userProgress/{uid}/dailyPerformance/{dateKey}']);

  const rules = readFileSync('firestore.rules', 'utf8');
  assert.ok(rules.includes('isValidPerformanceGoals'));
  assert.ok(rules.includes('isValidPerformanceAttempt'));
  assert.ok(rules.includes('isValidDailyPerformance'));
  assert.ok(rules.includes('match /performanceAttempts/{attemptId}'));
  assert.ok(rules.includes('match /dailyPerformance/{dateKey}'));
  assert.ok(rules.includes('allow update: if false;'));
});

// 8. Exact write payload schema parity & permission-vs-offline classification
test('Generated attempt & rollup payloads match all Firestore rule key/invariant checks', () => {
  const questions = Array.from({ length: 5 }, (_, i) => makeMockQuestion(`q${i}`, 0));
  const att = buildAttemptRecord({
    uid: 'Jb9mCVqHb8RZNbRrpvgSkOZl0Qe2',
    attemptId: 'exam_mxq1d2em_516680ac88',
    mode: 'exam',
    subject: 'math',
    questions,
    userAnswers: [0, 0, 0, 1, null],
    startTimeMs: Date.UTC(2026, 11, 16, 11, 15, 0),
    endTimeMs: Date.UTC(2026, 11, 16, 11, 17, 17),
  });
  assert.ok(att);
  assert.match(att.uid, /^[a-zA-Z0-9_\-]{1,128}$/);
  assert.match(att.attemptId, /^[a-zA-Z0-9_\-]{1,96}$/);
  assert.match(att.dateKey, /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/);
  assert.equal(att.wrongCount, att.answeredQuestions - att.correctCount);
  assert.equal(att.unansweredCount, att.totalQuestions - att.answeredQuestions);

  const rollup = applyAttemptToRollup(null, att);
  assert.equal(rollup.totalWrong, rollup.totalAnswered - rollup.totalCorrect);
  assert.deepEqual(Object.keys(rollup.bySubject).sort(), [...ALL_SUBJECT_KEYS].sort());
  for (const subj of ALL_SUBJECT_KEYS) {
    const b = rollup.bySubject[subj];
    assert.equal(b.wrong, b.answered - b.correct);
  }
});

test('isTransientOfflineError queues network/aborted errors but never hides permission-denied', () => {
  assert.equal(isTransientOfflineError(new Error('Missing or insufficient permissions.')), false);
  assert.equal(isTransientOfflineError(new Error('permission-denied')), false);
  assert.equal(isTransientOfflineError(new Error('unavailable: The service is currently unavailable.')), true);
  assert.equal(isTransientOfflineError(new Error('Failed to get document because the client is offline.')), true);
  assert.equal(isTransientOfflineError(new Error('aborted: Transaction lock contention')), true);
});

console.log(`\nAll ${passed} performance analytics tests passed.`);
