import {
  DailyPerformanceRollup,
  DailySubjectBucket,
  HourlyActivityPoint,
  PerformanceAttemptMode,
  PerformanceAttemptRecord,
  PerformanceDashboardSnapshot,
  PerformanceGoals,
  PerformanceRecommendation,
  ShuffledQuestion,
  SubjectKey,
  SubjectPerformanceSummary,
  WeeklyDayPoint,
} from '../types';

export const RIYADH_TIMEZONE = 'Asia/Riyadh';

export const ALL_SUBJECT_KEYS: SubjectKey[] = [
  'biology',
  'kifayat',
  'chemistry',
  'english',
  'critical_thinking',
  'quran',
  'digital_tech',
  'math',
];

export const SUBJECT_DISPLAY_NAMES: Record<SubjectKey, string> = {
  biology: 'الأحياء 1',
  kifayat: 'الكفايات اللغوية 1-1',
  chemistry: 'الكيمياء 1',
  english: 'اللغة الإنجليزية (Mega Goal 1)',
  critical_thinking: 'التفكير الناقد',
  quran: 'القرآن الكريم وتفسيره',
  digital_tech: 'التقنية الرقمية 1',
  math: 'الرياضيات 1-1',
};

export const ARABIC_WEEKDAY_LABELS = [
  'الأحد',
  'الإثنين',
  'الثلاثاء',
  'الأربعاء',
  'الخميس',
  'الجمعة',
  'السبت',
] as const;

export const DEFAULT_PERFORMANCE_GOALS: PerformanceGoals = {
  dailyQuestionTarget: 20,
  weeklyQuestionTarget: 100,
};

export function sanitizePerformanceGoals(raw: unknown): PerformanceGoals {
  const r = raw && typeof raw === 'object' ? (raw as Partial<PerformanceGoals>) : {};
  const dailyNum = Number(r.dailyQuestionTarget);
  const weeklyNum = Number(r.weeklyQuestionTarget);
  const dailyQuestionTarget = Number.isFinite(dailyNum)
    ? Math.max(5, Math.min(500, Math.round(dailyNum)))
    : DEFAULT_PERFORMANCE_GOALS.dailyQuestionTarget;
  const weeklyQuestionTarget = Number.isFinite(weeklyNum)
    ? Math.max(10, Math.min(3500, Math.round(weeklyNum)))
    : DEFAULT_PERFORMANCE_GOALS.weeklyQuestionTarget;
  return {
    dailyQuestionTarget,
    weeklyQuestionTarget,
  };
}

export function getRiyadhDateParts(dateInput: Date | number = Date.now()): {
  dateKey: string;
  year: number;
  month: number;
  day: number;
  hour: number;
  weekdayIndex: number; // 0 = Sunday .. 6 = Saturday
} {
  const date = typeof dateInput === 'number' ? new Date(dateInput) : dateInput;
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone: RIYADH_TIMEZONE,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    hourCycle: 'h23',
    weekday: 'short',
  });
  const parts = formatter.formatToParts(date);
  const map: Record<string, string> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = part.value;
    }
  }
  const year = parseInt(map.year || '2026', 10);
  const month = parseInt(map.month || '1', 10);
  const day = parseInt(map.day || '1', 10);
  const rawHour = parseInt(map.hour || '0', 10);
  const hour = Number.isFinite(rawHour) ? rawHour % 24 : 0;

  const weekdayMap: Record<string, number> = {
    Sun: 0,
    Mon: 1,
    Tue: 2,
    Wed: 3,
    Thu: 4,
    Fri: 5,
    Sat: 6,
  };
  const weekdayIndex =
    weekdayMap[map.weekday || ''] ?? new Date(Date.UTC(year, month - 1, day)).getUTCDay();

  const dateKey = `${String(year).padStart(4, '0')}-${String(month).padStart(2, '0')}-${String(day).padStart(2, '0')}`;
  return { dateKey, year, month, day, hour, weekdayIndex };
}

export function isValidDateKey(val: unknown): val is string {
  return typeof val === 'string' && /^[0-9]{4}-[0-9]{2}-[0-9]{2}$/.test(val);
}

export function shiftDateKey(dateKey: string, deltaDays: number): string {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const y = parseInt(yStr, 10);
  const m = parseInt(mStr, 10);
  const d = parseInt(dStr, 10);
  const shifted = new Date(Date.UTC(y, m - 1, d + deltaDays));
  const sy = shifted.getUTCFullYear();
  const sm = shifted.getUTCMonth() + 1;
  const sd = shifted.getUTCDate();
  return `${String(sy).padStart(4, '0')}-${String(sm).padStart(2, '0')}-${String(sd).padStart(2, '0')}`;
}

export function getWeekdayIndexFromDateKey(dateKey: string): number {
  const [yStr, mStr, dStr] = dateKey.split('-');
  const utc = new Date(Date.UTC(parseInt(yStr, 10), parseInt(mStr, 10) - 1, parseInt(dStr, 10)));
  return utc.getUTCDay(); // 0 = Sunday .. 6 = Saturday
}

/**
 * Returns the 7 consecutive Asia/Riyadh date keys [Sunday..Saturday] containing `referenceDateKey`.
 */
export function getSaudiWeekDates(referenceDateKey: string): string[] {
  const weekdayIndex = getWeekdayIndexFromDateKey(referenceDateKey);
  const sundayKey = shiftDateKey(referenceDateKey, -weekdayIndex);
  return Array.from({ length: 7 }, (_, i) => shiftDateKey(sundayKey, i));
}

export function getPreviousSaudiWeekDates(referenceDateKey: string): string[] {
  const currentSunday = getSaudiWeekDates(referenceDateKey)[0];
  return getSaudiWeekDates(shiftDateKey(currentSunday, -7));
}

export function computeAccuracyPercent(correct: number, answered: number): number {
  if (answered <= 0 || correct <= 0) return 0;
  const boundedCorrect = Math.min(correct, answered);
  return Math.round((boundedCorrect / answered) * 1000) / 10;
}

export function generateAttemptId(prefix = 'att'): string {
  const nowPart = Date.now().toString(36);
  const randPart =
    typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
      ? crypto.randomUUID().replace(/-/g, '').slice(0, 10)
      : Math.random().toString(36).slice(2, 12);
  return `${prefix}_${nowPart}_${randPart}`.slice(0, 80);
}

export function buildAttemptRecord(params: {
  uid: string;
  attemptId: string;
  mode: PerformanceAttemptMode;
  subject: SubjectKey;
  questions: ShuffledQuestion[];
  userAnswers: (number | null)[];
  startTimeMs: number;
  endTimeMs?: number;
  explicitDurationSeconds?: number;
}): PerformanceAttemptRecord | null {
  const totalQuestions = params.questions.length;
  if (totalQuestions <= 0) return null;

  let answeredQuestions = 0;
  let correctCount = 0;
  for (let i = 0; i < totalQuestions; i++) {
    const ans = params.userAnswers[i];
    if (ans === null || ans === undefined) continue;
    answeredQuestions++;
    if (ans === params.questions[i].shuffledAnswerIndex) {
      correctCount++;
    }
  }

  // Do not record empty 0-answered exits as completed attempts
  if (answeredQuestions <= 0) return null;

  const wrongCount = answeredQuestions - correctCount;
  const unansweredCount = totalQuestions - answeredQuestions;
  const accuracyPercent = computeAccuracyPercent(correctCount, answeredQuestions);

  const safeEndMs = Math.max(0, Math.round(params.endTimeMs ?? Date.now()));
  const safeStartMs = Math.max(0, Math.min(safeEndMs, Math.round(params.startTimeMs || safeEndMs)));
  const computedDuration =
    params.explicitDurationSeconds !== undefined
      ? Math.round(params.explicitDurationSeconds)
      : Math.round((safeEndMs - safeStartMs) / 1000);
  const durationSeconds = Math.max(1, Math.min(86400, computedDuration));

  const riyadh = getRiyadhDateParts(safeEndMs);
  const subjectName = SUBJECT_DISPLAY_NAMES[params.subject] || params.subject;

  return {
    uid: params.uid,
    attemptId: params.attemptId,
    mode: params.mode,
    subject: params.subject,
    subjectName,
    dateKey: riyadh.dateKey,
    hourRiyadh: riyadh.hour,
    startTimeMs: safeStartMs,
    endTimeMs: safeEndMs,
    durationSeconds,
    totalQuestions,
    answeredQuestions,
    correctCount,
    wrongCount,
    unansweredCount,
    accuracyPercent,
  };
}

export function createEmptyDailyBucket(): DailySubjectBucket {
  return {
    answered: 0,
    correct: 0,
    wrong: 0,
    exams: 0,
    durationSeconds: 0,
  };
}

export function createEmptySubjectBuckets(): Record<SubjectKey, DailySubjectBucket> {
  return {
    biology: createEmptyDailyBucket(),
    kifayat: createEmptyDailyBucket(),
    chemistry: createEmptyDailyBucket(),
    english: createEmptyDailyBucket(),
    critical_thinking: createEmptyDailyBucket(),
    quran: createEmptyDailyBucket(),
    digital_tech: createEmptyDailyBucket(),
    math: createEmptyDailyBucket(),
  };
}

export function createEmptyDailyRollup(uid: string, dateKey: string): DailyPerformanceRollup {
  return {
    uid,
    dateKey,
    totalAnswered: 0,
    totalCorrect: 0,
    totalWrong: 0,
    totalUnanswered: 0,
    completedExams: 0,
    totalDurationSeconds: 0,
    bestAccuracyPercent: 0,
    bySubject: createEmptySubjectBuckets(),
    schemaVersion: 1,
  };
}

export function normalizeDailyRollup(raw: Partial<DailyPerformanceRollup>, uid: string, dateKey: string): DailyPerformanceRollup {
  const base = createEmptyDailyRollup(uid, dateKey);
  const buckets = createEmptySubjectBuckets();
  const rawBuckets = raw.bySubject || ({} as Partial<Record<SubjectKey, Partial<DailySubjectBucket>>>);
  for (const subj of ALL_SUBJECT_KEYS) {
    const b = rawBuckets[subj];
    if (b && typeof b === 'object') {
      const answered = Math.max(0, Math.floor(Number(b.answered) || 0));
      const correct = Math.max(0, Math.min(answered, Math.floor(Number(b.correct) || 0)));
      buckets[subj] = {
        answered,
        correct,
        wrong: answered - correct,
        exams: Math.max(0, Math.floor(Number(b.exams) || 0)),
        durationSeconds: Math.max(0, Math.floor(Number(b.durationSeconds) || 0)),
      };
    }
  }
  const totalAnswered = Math.max(0, Math.floor(Number(raw.totalAnswered) || 0));
  const totalCorrect = Math.max(0, Math.min(totalAnswered, Math.floor(Number(raw.totalCorrect) || 0)));
  return {
    ...base,
    totalAnswered,
    totalCorrect,
    totalWrong: totalAnswered - totalCorrect,
    totalUnanswered: Math.max(0, Math.floor(Number(raw.totalUnanswered) || 0)),
    completedExams: Math.max(0, Math.floor(Number(raw.completedExams) || 0)),
    totalDurationSeconds: Math.max(0, Math.floor(Number(raw.totalDurationSeconds) || 0)),
    bestAccuracyPercent: Math.max(0, Math.min(100, Number(raw.bestAccuracyPercent) || 0)),
    bySubject: buckets,
    schemaVersion: 1,
  };
}

export function applyAttemptToRollup(
  existing: DailyPerformanceRollup | null | undefined,
  attempt: PerformanceAttemptRecord,
): DailyPerformanceRollup {
  const base = existing
    ? normalizeDailyRollup(existing, attempt.uid, attempt.dateKey)
    : createEmptyDailyRollup(attempt.uid, attempt.dateKey);

  const prevBucket = base.bySubject[attempt.subject] || createEmptyDailyBucket();
  const nextBucketAnswered = Math.min(50000, prevBucket.answered + attempt.answeredQuestions);
  const nextBucketCorrect = Math.min(nextBucketAnswered, prevBucket.correct + attempt.correctCount);

  const nextTotalAnswered = Math.min(50000, base.totalAnswered + attempt.answeredQuestions);
  const nextTotalCorrect = Math.min(nextTotalAnswered, base.totalCorrect + attempt.correctCount);

  return {
    uid: attempt.uid,
    dateKey: attempt.dateKey,
    totalAnswered: nextTotalAnswered,
    totalCorrect: nextTotalCorrect,
    totalWrong: nextTotalAnswered - nextTotalCorrect,
    totalUnanswered: Math.min(50000, base.totalUnanswered + attempt.unansweredCount),
    completedExams: Math.min(5000, base.completedExams + 1),
    totalDurationSeconds: Math.min(864000, base.totalDurationSeconds + attempt.durationSeconds),
    bestAccuracyPercent: Math.max(base.bestAccuracyPercent, attempt.accuracyPercent),
    bySubject: {
      ...base.bySubject,
      [attempt.subject]: {
        answered: nextBucketAnswered,
        correct: nextBucketCorrect,
        wrong: nextBucketAnswered - nextBucketCorrect,
        exams: Math.min(5000, prevBucket.exams + 1),
        durationSeconds: Math.min(864000, prevBucket.durationSeconds + attempt.durationSeconds),
      },
    },
    schemaVersion: 1,
  };
}

export function removeAttemptFromRollup(
  existing: DailyPerformanceRollup | null | undefined,
  attempt: PerformanceAttemptRecord,
  remainingAttemptsForDate?: PerformanceAttemptRecord[],
): DailyPerformanceRollup | null {
  if (!existing) return null;
  const base = normalizeDailyRollup(existing, attempt.uid, attempt.dateKey);
  const nextTotalAnswered = Math.max(0, base.totalAnswered - attempt.answeredQuestions);
  const nextCompletedExams = Math.max(0, base.completedExams - 1);
  if (nextTotalAnswered === 0 && nextCompletedExams === 0) {
    return null;
  }

  const nextTotalCorrect = Math.max(
    0,
    Math.min(nextTotalAnswered, base.totalCorrect - attempt.correctCount),
  );
  const prevBucket = base.bySubject[attempt.subject] || createEmptyDailyBucket();
  const nextBucketAnswered = Math.max(0, prevBucket.answered - attempt.answeredQuestions);
  const nextBucketCorrect = Math.max(
    0,
    Math.min(nextBucketAnswered, prevBucket.correct - attempt.correctCount),
  );

  let nextBestAccuracy = base.bestAccuracyPercent;
  if (remainingAttemptsForDate) {
    const forDay = remainingAttemptsForDate.filter((a) => a.dateKey === attempt.dateKey);
    if (forDay.length > 0) {
      nextBestAccuracy = Math.max(...forDay.map((a) => a.accuracyPercent));
    } else if (base.bestAccuracyPercent === attempt.accuracyPercent) {
      nextBestAccuracy = computeAccuracyPercent(nextTotalCorrect, nextTotalAnswered);
    }
  }

  return {
    ...base,
    totalAnswered: nextTotalAnswered,
    totalCorrect: nextTotalCorrect,
    totalWrong: nextTotalAnswered - nextTotalCorrect,
    totalUnanswered: Math.max(0, base.totalUnanswered - attempt.unansweredCount),
    completedExams: nextCompletedExams,
    totalDurationSeconds: Math.max(0, base.totalDurationSeconds - attempt.durationSeconds),
    bestAccuracyPercent: nextBestAccuracy,
    bySubject: {
      ...base.bySubject,
      [attempt.subject]: {
        answered: nextBucketAnswered,
        correct: nextBucketCorrect,
        wrong: nextBucketAnswered - nextBucketCorrect,
        exams: Math.max(0, prevBucket.exams - 1),
        durationSeconds: Math.max(0, prevBucket.durationSeconds - attempt.durationSeconds),
      },
    },
    schemaVersion: 1,
  };
}

export function buildRollupsFromAttempts(
  attempts: PerformanceAttemptRecord[],
  uid = 'guest',
): Record<string, DailyPerformanceRollup> {
  const seen = new Set<string>();
  const map: Record<string, DailyPerformanceRollup> = {};
  for (const att of attempts) {
    if (!att || !att.attemptId || seen.has(att.attemptId)) continue;
    seen.add(att.attemptId);
    const normalizedAtt: PerformanceAttemptRecord = { ...att, uid: att.uid || uid };
    map[normalizedAtt.dateKey] = applyAttemptToRollup(map[normalizedAtt.dateKey], normalizedAtt);
  }
  return map;
}

export function formatDurationArabic(totalSeconds: number): string {
  const secs = Math.max(0, Math.round(totalSeconds));
  if (secs === 0) return '0 ث';
  const hours = Math.floor(secs / 3600);
  const mins = Math.floor((secs % 3600) / 60);
  const remSecs = secs % 60;
  if (hours > 0) {
    return mins > 0 ? `${hours} س ${mins} د` : `${hours} س`;
  }
  if (mins > 0) {
    return remSecs > 0 && mins < 10 ? `${mins} د ${remSecs} ث` : `${mins} د`;
  }
  return `${remSecs} ث`;
}

export function formatHourLabelArabic(hour: number): string {
  const h = ((hour % 24) + 24) % 24;
  if (h === 0) return '12 ص';
  if (h < 12) return `${h} ص`;
  if (h === 12) return '12 م';
  return `${h - 12} م`;
}

function summarizeSubjectsFromRollups(rollups: DailyPerformanceRollup[]): SubjectPerformanceSummary[] {
  const totals = createEmptySubjectBuckets();
  for (const rollup of rollups) {
    for (const subj of ALL_SUBJECT_KEYS) {
      const b = rollup.bySubject[subj];
      if (!b) continue;
      totals[subj].answered += b.answered;
      totals[subj].correct += b.correct;
      totals[subj].wrong += b.wrong;
      totals[subj].exams += b.exams;
      totals[subj].durationSeconds += b.durationSeconds;
    }
  }
  return ALL_SUBJECT_KEYS.map((subject) => {
    const t = totals[subject];
    return {
      subject,
      subjectName: SUBJECT_DISPLAY_NAMES[subject],
      answered: t.answered,
      correct: t.correct,
      wrong: t.wrong,
      exams: t.exams,
      durationSeconds: t.durationSeconds,
      accuracyPercent: computeAccuracyPercent(t.correct, t.answered),
    };
  });
}

function computeStudyStreakDays(
  rollupsByDate: Record<string, DailyPerformanceRollup>,
  todayKey: string,
): number {
  const hasActivity = (key: string) => (rollupsByDate[key]?.totalAnswered || 0) > 0;
  let cursor = hasActivity(todayKey) ? todayKey : shiftDateKey(todayKey, -1);
  if (!hasActivity(cursor)) return 0;

  let streak = 0;
  for (let i = 0; i < 365; i++) {
    if (!hasActivity(cursor)) break;
    streak++;
    cursor = shiftDateKey(cursor, -1);
  }
  return streak;
}

export function computePerformanceDashboardSnapshot(params: {
  rollupsByDate: Record<string, DailyPerformanceRollup>;
  recentAttempts: PerformanceAttemptRecord[];
  goals?: PerformanceGoals;
  nowMs?: number;
}): PerformanceDashboardSnapshot {
  const nowMs = params.nowMs ?? Date.now();
  const goals = sanitizePerformanceGoals(params.goals);
  const todayKey = getRiyadhDateParts(nowMs).dateKey;
  const currentWeekKeys = getSaudiWeekDates(todayKey);
  const prevWeekKeys = getPreviousSaudiWeekDates(todayKey);

  // Deduplicate & sort attempts newest first
  const dedupedAttemptsMap = new Map<string, PerformanceAttemptRecord>();
  for (const att of params.recentAttempts) {
    if (att && att.attemptId && !dedupedAttemptsMap.has(att.attemptId)) {
      dedupedAttemptsMap.set(att.attemptId, att);
    }
  }
  const recentAttempts = Array.from(dedupedAttemptsMap.values()).sort(
    (a, b) => (b.endTimeMs || 0) - (a.endTimeMs || 0),
  );

  // Today metrics
  const todayRollup = params.rollupsByDate[todayKey] || createEmptyDailyRollup('local', todayKey);
  const todayBySubject = summarizeSubjectsFromRollups([todayRollup]);
  const todayPracticedSubjects = todayBySubject.filter((s) => s.answered > 0);
  const todayBestSubject =
    todayPracticedSubjects.length > 0
      ? [...todayPracticedSubjects].sort(
          (a, b) =>
            b.accuracyPercent - a.accuracyPercent ||
            b.answered - a.answered ||
            b.correct - a.correct,
        )[0]
      : null;

  const todayAttempts = recentAttempts.filter((a) => a.dateKey === todayKey);
  const hourlyBuckets = Array.from({ length: 24 }, (_, hour) => ({
    hour,
    answered: 0,
    correct: 0,
    wrong: 0,
    exams: 0,
  }));
  for (const att of todayAttempts) {
    const h = Math.max(0, Math.min(23, Math.floor(att.hourRiyadh || 0)));
    hourlyBuckets[h].answered += att.answeredQuestions;
    hourlyBuckets[h].correct += att.correctCount;
    hourlyBuckets[h].wrong += att.wrongCount;
    hourlyBuckets[h].exams += 1;
  }
  const hourlyActivity: HourlyActivityPoint[] = hourlyBuckets.map((b) => ({
    hour: b.hour,
    label: formatHourLabelArabic(b.hour),
    answered: b.answered,
    correct: b.correct,
    wrong: b.wrong,
    exams: b.exams,
    accuracyPercent: b.answered > 0 ? computeAccuracyPercent(b.correct, b.answered) : null,
  }));

  const todayAccuracy = computeAccuracyPercent(todayRollup.totalCorrect, todayRollup.totalAnswered);
  const dailyGoalPercent = Math.min(
    100,
    Math.round((todayRollup.totalAnswered / goals.dailyQuestionTarget) * 1000) / 10,
  );

  // Weekly metrics (7 consecutive Sun-Sat days)
  const currentWeekRollups: DailyPerformanceRollup[] = [];
  const weekDays: WeeklyDayPoint[] = currentWeekKeys.map((dateKey, idx) => {
    const r = params.rollupsByDate[dateKey];
    if (r && r.totalAnswered > 0) {
      currentWeekRollups.push(r);
      return {
        dateKey,
        dayLabel: ARABIC_WEEKDAY_LABELS[idx],
        isToday: dateKey === todayKey,
        hasData: true,
        answered: r.totalAnswered,
        correct: r.totalCorrect,
        wrong: r.totalWrong,
        completedExams: r.completedExams,
        durationSeconds: r.totalDurationSeconds,
        accuracyPercent: computeAccuracyPercent(r.totalCorrect, r.totalAnswered),
      };
    }
    return {
      dateKey,
      dayLabel: ARABIC_WEEKDAY_LABELS[idx],
      isToday: dateKey === todayKey,
      hasData: false,
      answered: 0,
      correct: 0,
      wrong: 0,
      completedExams: 0,
      durationSeconds: 0,
      accuracyPercent: null,
    };
  });

  const weekAnswered = weekDays.reduce((acc, d) => acc + d.answered, 0);
  const weekCorrect = weekDays.reduce((acc, d) => acc + d.correct, 0);
  const weekWrong = weekDays.reduce((acc, d) => acc + d.wrong, 0);
  const weekExams = weekDays.reduce((acc, d) => acc + d.completedExams, 0);
  const weekDuration = weekDays.reduce((acc, d) => acc + d.durationSeconds, 0);
  const weekAccuracy = computeAccuracyPercent(weekCorrect, weekAnswered);
  const weeklyGoalPercent = Math.min(
    100,
    Math.round((weekAnswered / goals.weeklyQuestionTarget) * 1000) / 10,
  );

  const weekBySubject = summarizeSubjectsFromRollups(currentWeekRollups).filter((s) => s.answered > 0);
  const mostPracticedSubject =
    weekBySubject.length > 0
      ? [...weekBySubject].sort(
          (a, b) =>
            b.answered - a.answered || b.exams - a.exams || b.accuracyPercent - a.accuracyPercent,
        )[0]
      : null;

  const studiedWeekDays = weekDays.filter((d) => d.hasData && d.accuracyPercent !== null);
  const bestDay =
    studiedWeekDays.length > 0
      ? [...studiedWeekDays].sort(
          (a, b) => (b.accuracyPercent || 0) - (a.accuracyPercent || 0) || b.answered - a.answered,
        )[0]
      : null;
  const mostActiveDay =
    studiedWeekDays.length > 0
      ? [...studiedWeekDays].sort(
          (a, b) => b.answered - a.answered || (b.accuracyPercent || 0) - (a.accuracyPercent || 0),
        )[0]
      : null;

  // Previous Saudi week comparison
  let prevAnswered = 0;
  let prevCorrect = 0;
  let prevWrong = 0;
  let prevExams = 0;
  for (const key of prevWeekKeys) {
    const r = params.rollupsByDate[key];
    if (!r) continue;
    prevAnswered += r.totalAnswered;
    prevCorrect += r.totalCorrect;
    prevWrong += r.totalWrong;
    prevExams += r.completedExams;
  }
  const prevHasData = prevAnswered > 0;
  const prevAccuracy = computeAccuracyPercent(prevCorrect, prevAnswered);
  const deltaPercentagePoints =
    weekAnswered > 0 && prevHasData ? Math.round((weekAccuracy - prevAccuracy) * 10) / 10 : null;

  // Overall insights across all fetched rollups
  const allRollups = Object.values(params.rollupsByDate).filter((r) => r.totalAnswered > 0);
  const overallSubjects = summarizeSubjectsFromRollups(allRollups).filter((s) => s.answered > 0);
  const substantialSubjects = overallSubjects.filter((s) => s.answered >= 5);
  const rankingSubjects = substantialSubjects.length >= 2 ? substantialSubjects : overallSubjects;

  const bestSubjectOverall =
    rankingSubjects.length > 0
      ? [...rankingSubjects].sort(
          (a, b) => b.accuracyPercent - a.accuracyPercent || b.answered - a.answered,
        )[0]
      : null;

  const weakestSubjectOverall =
    rankingSubjects.length >= 2
      ? [...rankingSubjects].sort(
          (a, b) => a.accuracyPercent - b.accuracyPercent || b.answered - a.answered,
        )[0]
      : rankingSubjects.length === 1 && rankingSubjects[0].accuracyPercent < 70
        ? rankingSubjects[0]
        : null;

  const bestAttempt =
    recentAttempts.length > 0
      ? [...recentAttempts].sort(
          (a, b) =>
            b.accuracyPercent - a.accuracyPercent ||
            b.answeredQuestions - a.answeredQuestions ||
            b.endTimeMs - a.endTimeMs,
        )[0]
      : null;

  const studyStreakDays = computeStudyStreakDays(params.rollupsByDate, todayKey);
  const hasAnyData = allRollups.length > 0 || recentAttempts.length > 0;

  // Data-backed Arabic recommendations (zero invented claims)
  const recommendations: PerformanceRecommendation[] = [];

  if (!hasAnyData) {
    recommendations.push({
      id: 'start_diagnostic',
      tone: 'info',
      title: 'ابدأ أول اختبار لتفعيل التحليل الذكي',
      detail: 'أكمل اختباراً واحداً في أي مادة ليبدأ «أدائي» برصد دقتك وتحديد نقاط قوتك وفرص التحسن بدقة.',
    });
  } else {
    if (weakestSubjectOverall && weakestSubjectOverall.accuracyPercent < 75) {
      recommendations.push({
        id: 'focus_weakest',
        tone: 'focus',
        title: `ركّز على ${weakestSubjectOverall.subjectName}`,
        detail: `دقتك الحالية في ${weakestSubjectOverall.subjectName} هي ${weakestSubjectOverall.accuracyPercent}% (${weakestSubjectOverall.correct} من ${weakestSubjectOverall.answered} سؤالاً). يُنصح بمراجعة الدروس ثم حل اختبار قصير في هذه المادة.`,
      });
    } else if (bestSubjectOverall) {
      recommendations.push({
        id: 'strongest_subject',
        tone: 'positive',
        title: `تفوّق واضح في ${bestSubjectOverall.subjectName}`,
        detail: `حققت دقة ${bestSubjectOverall.accuracyPercent}% في ${bestSubjectOverall.subjectName} عبر ${bestSubjectOverall.answered} سؤالاً مُجاباً. حافظ على هذا المستوى المتقدم.`,
      });
    }

    if (deltaPercentagePoints !== null) {
      if (deltaPercentagePoints >= 2) {
        recommendations.push({
          id: 'weekly_up',
          tone: 'positive',
          title: `تحسّن ملحوظ بمقدار +${deltaPercentagePoints} نقطة مئوية`,
          detail: `ارتفعت دقتك هذا الأسبوع إلى ${weekAccuracy}% مقارنة بـ ${prevAccuracy}% في الأسبوع الماضي.`,
        });
      } else if (deltaPercentagePoints <= -2) {
        recommendations.push({
          id: 'weekly_down',
          tone: 'focus',
          title: `انتبه لتراجع الدقة بمقدار ${deltaPercentagePoints} نقطة مئوية`,
          detail: `بلغت دقتك هذا الأسبوع ${weekAccuracy}% مقابل ${prevAccuracy}% في الأسبوع الماضي؛ راجع الأسئلة المحفوظة والأخطاء المتكررة.`,
        });
      }
    }

    const remainingToday = Math.max(0, goals.dailyQuestionTarget - todayRollup.totalAnswered);
    if (remainingToday === 0 && todayRollup.totalAnswered > 0) {
      recommendations.push({
        id: 'daily_goal_done',
        tone: 'goal',
        title: 'أنجزت هدفك اليومي بنجاح!',
        detail: `أجبت اليوم عن ${todayRollup.totalAnswered} سؤالاً من أصل هدف ${goals.dailyQuestionTarget} سؤالاً (${dailyGoalPercent}%).`,
      });
    } else if (todayRollup.totalAnswered > 0 && remainingToday > 0) {
      recommendations.push({
        id: 'daily_goal_remaining',
        tone: 'goal',
        title: `تبقّى ${remainingToday} سؤالاً لإتمام هدفك اليومي`,
        detail: `أكملت حتى الآن ${todayRollup.totalAnswered} من ${goals.dailyQuestionTarget} سؤالاً اليوم (${dailyGoalPercent}%).`,
      });
    } else if (todayRollup.totalAnswered === 0) {
      recommendations.push({
        id: 'today_start',
        tone: 'goal',
        title: `هدفك اليومي: ${goals.dailyQuestionTarget} سؤالاً`,
        detail:
          studyStreakDays > 0
            ? `لديك سلسلة دراسة من ${studyStreakDays} ${studyStreakDays === 1 ? 'يوم' : 'أيام'}؛ أكمل اختباراً اليوم للحفاظ عليها.`
            : 'لم تسجل اختبارات اليوم بعد؛ ابدأ باختبار قصير لبدء سلسلتك اليومية.',
      });
    }

    if (todayRollup.totalUnanswered > 0 && todayRollup.completedExams > 0) {
      recommendations.push({
        id: 'unanswered_pacing',
        tone: 'info',
        title: 'حسّن إدارة وقت الاختبار',
        detail: `تبقّت ${todayRollup.totalUnanswered} أسئلة دون إجابة في محاولات اليوم؛ جرّب زيادة مدة الاختبار أو تفعيل الوضع المفتوح أثناء المراجعة.`,
      });
    }
  }

  // Home card trend summary
  let homeTrend: PerformanceDashboardSnapshot['homeTrend'] = {
    direction: 'none',
    label: 'ابدأ أول اختبار لعرض مؤشر التطور',
  };
  if (deltaPercentagePoints !== null) {
    if (deltaPercentagePoints > 0.5) {
      homeTrend = {
        direction: 'up',
        label: `+${deltaPercentagePoints}% مقارنة بالأسبوع الماضي`,
      };
    } else if (deltaPercentagePoints < -0.5) {
      homeTrend = {
        direction: 'down',
        label: `${deltaPercentagePoints}% مقارنة بالأسبوع الماضي`,
      };
    } else {
      homeTrend = {
        direction: 'flat',
        label: `مستوى مستقر (${weekAccuracy}% هذا الأسبوع)`,
      };
    }
  } else if (todayRollup.totalAnswered > 0) {
    homeTrend = {
      direction: 'up',
      label: `${dailyGoalPercent}% من هدفك اليومي (${todayRollup.totalAnswered}/${goals.dailyQuestionTarget})`,
    };
  } else if (weekAnswered > 0) {
    homeTrend = {
      direction: 'flat',
      label: `أسبوعياً: ${weekAnswered} سؤالاً بدقة ${weekAccuracy}%`,
    };
  }

  return {
    todayKey,
    weekStartKey: currentWeekKeys[0],
    weekEndKey: currentWeekKeys[6],
    hasAnyData,
    goals,
    today: {
      answeredQuestions: todayRollup.totalAnswered,
      correctCount: todayRollup.totalCorrect,
      wrongCount: todayRollup.totalWrong,
      unansweredCount: todayRollup.totalUnanswered,
      completedExams: todayRollup.completedExams,
      totalDurationSeconds: todayRollup.totalDurationSeconds,
      accuracyPercent: todayAccuracy,
      dailyGoalPercent,
      bySubject: todayBySubject,
      bestSubject: todayBestSubject,
      hourlyActivity,
      attempts: todayAttempts,
    },
    week: {
      answeredQuestions: weekAnswered,
      correctCount: weekCorrect,
      wrongCount: weekWrong,
      completedExams: weekExams,
      totalDurationSeconds: weekDuration,
      accuracyPercent: weekAccuracy,
      weeklyGoalPercent,
      mostPracticedSubject,
      bestDay,
      days: weekDays,
      prevWeek: {
        hasData: prevHasData,
        answeredQuestions: prevAnswered,
        correctCount: prevCorrect,
        wrongCount: prevWrong,
        completedExams: prevExams,
        accuracyPercent: prevAccuracy,
        deltaPercentagePoints,
      },
    },
    insights: {
      bestSubjectOverall,
      weakestSubjectOverall,
      bestAttempt,
      studyStreakDays,
      mostActiveDay,
      weeklyImprovementPoints: deltaPercentagePoints,
      recommendations: recommendations.slice(0, 4),
    },
    recentAttempts,
    homeTrend,
  };
}
