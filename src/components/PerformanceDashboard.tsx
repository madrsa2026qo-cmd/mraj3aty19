import React, { useMemo, useState } from 'react';
import {
  Activity,
  ArrowUpRight,
  Award,
  BarChart3,
  Calendar,
  CheckCircle2,
  Clock,
  Flame,
  Lightbulb,
  RefreshCw,
  SlidersHorizontal,
  Sparkles,
  Target,
  TrendingDown,
  TrendingUp,
  Trophy,
  XCircle,
} from 'lucide-react';
import {
  PerformanceAttemptMode,
  PerformanceDashboardSnapshot,
  PerformanceGoals,
} from '../types';
import { formatDurationArabic, sanitizePerformanceGoals } from '../utils/performanceEngine';
import { SubjectIcon } from './SubjectIcon';

interface PerformanceDashboardProps {
  snapshot: PerformanceDashboardSnapshot;
  isAuthenticated: boolean;
  pendingOutboxCount: number;
  loading: boolean;
  legacySavedExamsCount: number;
  onRefresh: () => void;
  onUpdateGoals: (goals: PerformanceGoals) => Promise<void>;
  onGoToSubjectsHub: () => void;
}

export const PerformanceDashboard: React.FC<PerformanceDashboardProps> = ({
  snapshot,
  isAuthenticated,
  pendingOutboxCount,
  loading,
  legacySavedExamsCount,
  onRefresh,
  onUpdateGoals,
  onGoToSubjectsHub,
}) => {
  const [editingGoals, setEditingGoals] = useState(false);
  const [dailyInput, setDailyInput] = useState(String(snapshot.goals.dailyQuestionTarget));
  const [weeklyInput, setWeeklyInput] = useState(String(snapshot.goals.weeklyQuestionTarget));
  const [savingGoals, setSavingGoals] = useState(false);
  const [selectedHour, setSelectedHour] = useState<number | null>(null);
  const [selectedWeekDayKey, setSelectedWeekDayKey] = useState<string | null>(snapshot.todayKey);
  const [attemptsFilter, setAttemptsFilter] = useState<'all' | PerformanceAttemptMode>('all');

  const { today, week, insights, goals } = snapshot;

  const activeHours = useMemo(
    () => today.hourlyActivity.filter((h) => h.answered > 0),
    [today.hourlyActivity],
  );

  const selectedHourInfo = useMemo(() => {
    if (selectedHour === null) {
      return activeHours[activeHours.length - 1] || null;
    }
    return today.hourlyActivity.find((h) => h.hour === selectedHour) || null;
  }, [activeHours, selectedHour, today.hourlyActivity]);

  const selectedWeekDay = useMemo(() => {
    const found = week.days.find((d) => d.dateKey === selectedWeekDayKey);
    return found || week.days.find((d) => d.isToday) || week.days[0] || null;
  }, [selectedWeekDayKey, week.days]);

  const filteredAttempts = useMemo(() => {
    if (attemptsFilter === 'all') return snapshot.recentAttempts;
    return snapshot.recentAttempts.filter((a) => a.mode === attemptsFilter);
  }, [attemptsFilter, snapshot.recentAttempts]);

  const handleOpenGoalEditor = () => {
    setDailyInput(String(goals.dailyQuestionTarget));
    setWeeklyInput(String(goals.weeklyQuestionTarget));
    setEditingGoals(true);
  };

  const handleSaveGoals = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingGoals(true);
    try {
      const next = sanitizePerformanceGoals({
        dailyQuestionTarget: parseInt(dailyInput, 10),
        weeklyQuestionTarget: parseInt(weeklyInput, 10),
      });
      await onUpdateGoals(next);
      setEditingGoals(false);
    } finally {
      setSavingGoals(false);
    }
  };

  // Chart 1: Weekly Accuracy Line Chart coordinates (SVG viewBox 640 x 210)
  const accuracyChart = useMemo(() => {
    const width = 640;
    const height = 210;
    const padL = 44;
    const padR = 24;
    const padT = 22;
    const padB = 34;
    const innerW = width - padL - padR;
    const innerH = height - padT - padB;

    const points = week.days.map((d, idx) => {
      const x = padL + (idx / 6) * innerW;
      const y =
        d.accuracyPercent !== null
          ? padT + innerH - (Math.max(0, Math.min(100, d.accuracyPercent)) / 100) * innerH
          : null;
      return { ...d, idx, x, y };
    });

    // Split contiguous studied segments so unstudied days aren't plotted at 0%
    const studiedPoints = points.filter((p): p is typeof p & { y: number } => p.y !== null);
    const polylineStr = studiedPoints.map((p) => `${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');

    return { width, height, padL, padR, padT, padB, innerW, innerH, points, studiedPoints, polylineStr };
  }, [week.days]);

  // Chart 2: Weekly Solved Questions Bar Chart scale
  const maxWeeklyDayQuestions = useMemo(() => {
    const maxData = Math.max(0, ...week.days.map((d) => d.answered));
    return Math.max(10, goals.dailyQuestionTarget, maxData);
  }, [goals.dailyQuestionTarget, week.days]);

  const maxHourlyQuestions = useMemo(() => {
    return Math.max(5, ...today.hourlyActivity.map((h) => h.answered));
  }, [today.hourlyActivity]);

  return (
    <section className="space-y-6">
      {/* الترويسة التعريفية للشاشة */}
      <div className="bg-gradient-to-l from-emerald-700 via-teal-700 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-lg space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold">
              <BarChart3 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>لوحة المتابعة والتحليل الدراسي · توقيت السعودية</span>
            </div>
            <h1 className="text-2xl sm:text-3xl font-black">أدائي الدراسي</h1>
            <p className="text-emerald-100 text-xs sm:text-sm max-w-2xl font-semibold leading-relaxed">
              تتبّع دقيق لمستواك اليومي والأسبوعي في جميع المواد، مع احتساب الدقة من الأسئلة المُجاب عنها فعلياً وتحليل نقاط القوة وفرص التحسن.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            {isAuthenticated && (
              <button
                type="button"
                onClick={onRefresh}
                disabled={loading}
                className="px-4 py-2.5 rounded-2xl bg-white/15 hover:bg-white/25 text-white text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer disabled:opacity-60"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} aria-hidden="true" />
                <span>{loading ? 'جارٍ التحديث...' : 'تحديث السحابة'}</span>
              </button>
            )}
            <button
              type="button"
              onClick={onGoToSubjectsHub}
              className="px-4 py-2.5 rounded-2xl bg-white text-emerald-900 hover:bg-emerald-50 text-xs font-black inline-flex items-center gap-1.5 shadow-xs transition cursor-pointer"
            >
              <span>ابدأ اختباراً جديداً</span>
              <ArrowUpRight className="w-4 h-4 shrink-0" aria-hidden="true" />
            </button>
          </div>
        </div>

        <div className="pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs font-bold text-emerald-50">
          <div className="flex flex-wrap items-center gap-3">
            <span className="inline-flex items-center gap-1.5">
              <Calendar className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span className="tabular-nums">اليوم: {snapshot.todayKey}</span>
            </span>
            <span className="text-emerald-200/70">|</span>
            <span className="tabular-nums">
              الأسبوع: {snapshot.weekStartKey} → {snapshot.weekEndKey}
            </span>
          </div>
          <div>
            {!isAuthenticated ? (
              <span className="text-amber-200">وضع الضيف: محفوظ محلياً على هذا الجهاز</span>
            ) : pendingOutboxCount > 0 ? (
              <span className="text-amber-200 tabular-nums">
                بانتظار مزامنة {pendingOutboxCount} محاولة عند استقرار الاتصال
              </span>
            ) : (
              <span className="text-emerald-200">متزامن مع حسابك السحابي</span>
            )}
          </div>
        </div>
      </div>

      {loading && !snapshot.hasAnyData && (
        <div className="rounded-2xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200 dark:border-teal-800 px-4 py-3 text-xs font-bold text-teal-900 dark:text-teal-200 leading-relaxed flex items-center gap-2">
          <RefreshCw className="w-4 h-4 animate-spin shrink-0" aria-hidden="true" />
          <span>جارٍ استرجاع بيانات «أدائي» من حسابك السحابي...</span>
        </div>
      )}

      {!loading && !snapshot.hasAnyData && legacySavedExamsCount > 0 && (
        <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs font-bold text-amber-900 dark:text-amber-200 leading-relaxed">
          ملاحظة حول السجلات السابقة: لديك {legacySavedExamsCount} اختبارات محفوظة سابقاً لا تحتوي على توقيت البدء والانتهاء أو عدد الأسئلة المتروكة، لذا يبدأ «أدائي» برصد محاولاتك المكتملة الجديدة من الآن بدقة كاملة دون تخمين تواريخ سابقة.
        </div>
      )}

      {/* القسم الأول: الأهداف الشخصية اليومية والأسبوعية */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="w-10 h-10 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
              <Target className="w-5 h-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100">أهدافي الشخصية</h2>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                حدّد عدد الأسئلة المستهدف يومياً وأسبوعياً وتابع نسبة إنجازك مباشرة
              </p>
            </div>
          </div>
          {!editingGoals && (
            <button
              type="button"
              onClick={handleOpenGoalEditor}
              className="px-3.5 py-2 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-xs font-extrabold inline-flex items-center gap-1.5 transition cursor-pointer"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" aria-hidden="true" />
              <span>تعديل الأهداف</span>
            </button>
          )}
        </div>

        {editingGoals ? (
          <form onSubmit={(e) => void handleSaveGoals(e)} className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-slate-200 dark:border-slate-700 space-y-4">
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div className="space-y-2">
                <label htmlFor="perf-daily-goal" className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">
                  الهدف اليومي (5 – 500 سؤالاً)
                </label>
                <input
                  id="perf-daily-goal"
                  type="number"
                  min={5}
                  max={500}
                  required
                  value={dailyInput}
                  onChange={(e) => setDailyInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-black text-slate-900 dark:text-white tabular-nums"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[10, 20, 30, 50].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setDailyInput(String(v))}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-500 cursor-pointer tabular-nums"
                    >
                      {v} سؤالاً
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-2">
                <label htmlFor="perf-weekly-goal" className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">
                  الهدف الأسبوعي (10 – 3500 سؤال)
                </label>
                <input
                  id="perf-weekly-goal"
                  type="number"
                  min={10}
                  max={3500}
                  required
                  value={weeklyInput}
                  onChange={(e) => setWeeklyInput(e.target.value)}
                  className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-sm font-black text-slate-900 dark:text-white tabular-nums"
                />
                <div className="flex flex-wrap gap-1.5">
                  {[50, 100, 150, 250].map((v) => (
                    <button
                      key={v}
                      type="button"
                      onClick={() => setWeeklyInput(String(v))}
                      className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-[11px] font-bold text-slate-700 dark:text-slate-200 hover:border-emerald-500 cursor-pointer tabular-nums"
                    >
                      {v} سؤالاً
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setEditingGoals(false)}
                disabled={savingGoals}
                className="px-4 py-2 rounded-xl bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-200 cursor-pointer"
              >
                إلغاء
              </button>
              <button
                type="submit"
                disabled={savingGoals}
                className="px-5 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black cursor-pointer disabled:opacity-60"
              >
                {savingGoals ? 'جارٍ الحفظ...' : 'حفظ الأهداف'}
              </button>
            </div>
          </form>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/70 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-emerald-900 dark:text-emerald-200">الهدف اليومي</span>
                <span className="text-emerald-700 dark:text-emerald-300 font-black tabular-nums">
                  {today.answeredQuestions} / {goals.dailyQuestionTarget} سؤالاً ({today.dailyGoalPercent}%)
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-white dark:bg-slate-800 overflow-hidden border border-emerald-200/60 dark:border-emerald-900">
                <div
                  className="h-full bg-gradient-to-l from-emerald-600 to-teal-500 transition-all duration-300"
                  style={{ width: `${today.dailyGoalPercent}%` }}
                />
              </div>
              <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                {today.answeredQuestions >= goals.dailyQuestionTarget
                  ? 'أنجزت هدفك اليومي بالكامل! أحسنت الاستمرار.'
                  : `المتبقي اليوم: ${goals.dailyQuestionTarget - today.answeredQuestions} سؤالاً للوصول إلى هدفك.`}
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200/80 dark:border-indigo-800/70 space-y-2.5">
              <div className="flex items-center justify-between text-xs font-extrabold">
                <span className="text-indigo-900 dark:text-indigo-200">الهدف الأسبوعي (الأحد – السبت)</span>
                <span className="text-indigo-700 dark:text-indigo-300 font-black tabular-nums">
                  {week.answeredQuestions} / {goals.weeklyQuestionTarget} سؤالاً ({week.weeklyGoalPercent}%)
                </span>
              </div>
              <div className="w-full h-3 rounded-full bg-white dark:bg-slate-800 overflow-hidden border border-indigo-200/60 dark:border-indigo-900">
                <div
                  className="h-full bg-gradient-to-l from-indigo-600 to-violet-500 transition-all duration-300"
                  style={{ width: `${week.weeklyGoalPercent}%` }}
                />
              </div>
              <div className="text-[11px] font-bold text-slate-600 dark:text-slate-300">
                {week.answeredQuestions >= goals.weeklyQuestionTarget
                  ? 'اكتمل هدفك الأسبوعي بنجاح!'
                  : `المتبقي هذا الأسبوع: ${goals.weeklyQuestionTarget - week.answeredQuestions} سؤالاً.`}
              </div>
            </div>
          </div>
        )}
      </div>

      {/* القسم الثاني: الأداء اليومي */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <Activity className="w-5 h-5 text-emerald-600 dark:text-emerald-400" aria-hidden="true" />
              <span>الأداء اليومي</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
              ملخص اليوم ({snapshot.todayKey}) بناءً على الاختبارات والتحديات المكتملة فقط
            </p>
          </div>
          {today.bestSubject && (
            <div className="px-3.5 py-2 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 text-xs font-extrabold text-emerald-800 dark:text-emerald-200 inline-flex items-center gap-2">
              <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>أفضل مادة اليوم: {today.bestSubject.subjectName} ({today.bestSubject.accuracyPercent}%)</span>
            </div>
          )}
        </div>

        {/* مؤشرات اليوم */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1">
            <div className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">الأسئلة المجاب عنها</div>
            <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums">{today.answeredQuestions}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 space-y-1">
            <div className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">الإجابات الصحيحة</div>
            <div className="text-xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">{today.correctCount}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800 space-y-1">
            <div className="text-[11px] font-extrabold text-rose-800 dark:text-rose-300">الإجابات الخاطئة</div>
            <div className="text-xl font-black text-rose-700 dark:text-rose-400 tabular-nums">{today.wrongCount}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-800 space-y-1">
            <div className="text-[11px] font-extrabold text-teal-800 dark:text-teal-300">نسبة الدقة اليوم</div>
            <div className="text-xl font-black text-teal-700 dark:text-teal-400 tabular-nums">
              {today.answeredQuestions > 0 ? `${today.accuracyPercent}%` : '—'}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800 space-y-1">
            <div className="text-[11px] font-extrabold text-indigo-800 dark:text-indigo-300">الاختبارات المكتملة</div>
            <div className="text-xl font-black text-indigo-700 dark:text-indigo-400 tabular-nums">{today.completedExams}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800 space-y-1">
            <div className="text-[11px] font-extrabold text-amber-800 dark:text-amber-300">مدة التدريب اليوم</div>
            <div className="text-xl font-black text-amber-700 dark:text-amber-400 tabular-nums">
              {formatDurationArabic(today.totalDurationSeconds)}
            </div>
          </div>
        </div>

        {today.unansweredCount > 0 && (
          <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400">
            ملاحظة: توجد {today.unansweredCount} أسئلة غير مجاب عنها في اختبارات اليوم ولم تُحتسب ضمن الإجابات الصحيحة أو الخاطئة أو معادلة الدقة.
          </div>
        )}

        {/* الرسم البياني التفاعلي للنشاط اليومي */}
        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 p-4 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100">
                النشاط اليومي حسب الساعات
              </div>
              <div className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                انقر على أي ساعة نشطة لعرض عدد الأسئلة ونسبة الدقة خلالها
              </div>
            </div>
            {selectedHourInfo && selectedHourInfo.answered > 0 && (
              <div className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800 text-xs font-extrabold text-slate-800 dark:text-slate-100 tabular-nums">
                {selectedHourInfo.label}: {selectedHourInfo.answered} سؤالاً · دقة {selectedHourInfo.accuracyPercent}% ({selectedHourInfo.correct} صحيح / {selectedHourInfo.wrong} خطأ)
              </div>
            )}
          </div>

          {today.answeredQuestions === 0 ? (
            <div className="py-8 text-center text-xs font-bold text-slate-500 dark:text-slate-400">
              {loading && !snapshot.hasAnyData
                ? 'جارٍ تحميل سجل النشاط اليومي من السحابة...'
                : 'لم تسجل محاولات مكتملة اليوم بعد. أكمل اختباراً ليظهر توزيع نشاطك اليومي هنا تلقائياً.'}
            </div>
          ) : (
            <div className="grid grid-cols-12 sm:grid-cols-[repeat(24,minmax(0,1fr))] gap-1.5 items-end pt-3" dir="ltr">
              {today.hourlyActivity.map((h) => {
                const heightPct = h.answered > 0 ? Math.max(14, Math.round((h.answered / maxHourlyQuestions) * 100)) : 6;
                const isSelected = selectedHourInfo?.hour === h.hour;
                return (
                  <button
                    key={h.hour}
                    type="button"
                    onClick={() => setSelectedHour(h.hour)}
                    title={`${h.label}: ${h.answered} سؤالاً`}
                    className="flex flex-col items-center gap-1 group cursor-pointer focus:outline-none"
                  >
                    <div className="w-full h-24 flex items-end justify-center">
                      <div
                        className={`w-full max-w-[16px] rounded-t-lg transition-all ${
                          h.answered === 0
                            ? 'bg-slate-200/70 dark:bg-slate-700/50'
                            : isSelected
                              ? 'bg-emerald-600 ring-2 ring-emerald-400'
                              : 'bg-teal-500/85 hover:bg-emerald-600'
                        }`}
                        style={{ height: `${heightPct}%` }}
                      />
                    </div>
                    <span className="text-[9px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                      {h.hour % 3 === 0 ? h.hour : ''}
                    </span>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {/* توزيع الأداء اليومي حسب المواد الثمان */}
        <div className="space-y-3">
          <div className="text-xs sm:text-sm font-black text-slate-800 dark:text-slate-200">
            توزيع الأداء اليومي حسب المادة (جميع المواد الـ 8)
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
            {today.bySubject.map((subj) => (
              <div
                key={subj.subject}
                className={`p-3.5 rounded-2xl border transition ${
                  subj.answered > 0
                    ? 'bg-white dark:bg-slate-900 border-emerald-200 dark:border-emerald-800/80'
                    : 'bg-slate-50/70 dark:bg-slate-800/40 border-slate-200/70 dark:border-slate-800 opacity-80'
                }`}
              >
                <div className="flex items-center justify-between gap-2 mb-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                      <SubjectIcon subject={subj.subject} className="w-4 h-4" />
                    </span>
                    <span className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
                      {subj.subjectName}
                    </span>
                  </div>
                  <span className="text-xs font-black text-emerald-700 dark:text-emerald-400 tabular-nums shrink-0">
                    {subj.answered > 0 ? `${subj.accuracyPercent}%` : '—'}
                  </span>
                </div>
                {subj.answered > 0 ? (
                  <div className="space-y-1.5">
                    <div className="w-full h-1.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
                      <div
                        className="h-full bg-emerald-600 rounded-full"
                        style={{ width: `${subj.accuracyPercent}%` }}
                      />
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                      <span>{subj.answered} سؤالاً ({subj.correct}✓ / {subj.wrong}✗)</span>
                      <span>{subj.exams} اختبار</span>
                    </div>
                  </div>
                ) : (
                  <div className="text-[11px] font-semibold text-slate-400 dark:text-slate-500">
                    لم تُختبر اليوم بعد
                  </div>
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* القسم الثالث: الأداء الأسبوعي والرسوم البيانية */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
              <TrendingUp className="w-5 h-5 text-indigo-600 dark:text-indigo-400" aria-hidden="true" />
              <span>الأداء الأسبوعي (الأحد – السبت)</span>
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5 tabular-nums">
              الفترة من {snapshot.weekStartKey} إلى {snapshot.weekEndKey} · الدقة الأسبوعية محسوبة من مجموع الصحيح ÷ مجموع المجاب عنه
            </p>
          </div>

          {/* مقارنة الأسبوع الماضي */}
          <div className="px-3.5 py-2 rounded-2xl bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-xs font-extrabold inline-flex items-center gap-2">
            {week.prevWeek.deltaPercentagePoints === null ? (
              <span className="text-slate-500 dark:text-slate-400">
                لا توجد بيانات كافية في الأسبوع الماضي للمقارنة بعد
              </span>
            ) : week.prevWeek.deltaPercentagePoints >= 0 ? (
              <span className="text-emerald-700 dark:text-emerald-400 inline-flex items-center gap-1 tabular-nums">
                <TrendingUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  +{week.prevWeek.deltaPercentagePoints} نقطة مئوية مقارنة بالأسبوع الماضي ({week.prevWeek.accuracyPercent}%)
                </span>
              </span>
            ) : (
              <span className="text-rose-700 dark:text-rose-400 inline-flex items-center gap-1 tabular-nums">
                <TrendingDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>
                  {week.prevWeek.deltaPercentagePoints} نقطة مئوية مقارنة بالأسبوع الماضي ({week.prevWeek.accuracyPercent}%)
                </span>
              </span>
            )}
          </div>
        </div>

        {/* مؤشرات الأسبوع */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1">
            <div className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400">أسئلة الأسبوع</div>
            <div className="text-xl font-black text-slate-900 dark:text-white tabular-nums">{week.answeredQuestions}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 space-y-1">
            <div className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">صحيح الأسبوع</div>
            <div className="text-xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">{week.correctCount}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800 space-y-1">
            <div className="text-[11px] font-extrabold text-rose-800 dark:text-rose-300">خطأ الأسبوع</div>
            <div className="text-xl font-black text-rose-700 dark:text-rose-400 tabular-nums">{week.wrongCount}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800 space-y-1">
            <div className="text-[11px] font-extrabold text-indigo-800 dark:text-indigo-300">الدقة الأسبوعية</div>
            <div className="text-xl font-black text-indigo-700 dark:text-indigo-400 tabular-nums">
              {week.answeredQuestions > 0 ? `${week.accuracyPercent}%` : '—'}
            </div>
          </div>
          <div className="p-3.5 rounded-2xl bg-teal-50 dark:bg-teal-950/50 border border-teal-200/80 dark:border-teal-800 space-y-1">
            <div className="text-[11px] font-extrabold text-teal-800 dark:text-teal-300">اختبارات الأسبوع</div>
            <div className="text-xl font-black text-teal-700 dark:text-teal-400 tabular-nums">{week.completedExams}</div>
          </div>
          <div className="p-3.5 rounded-2xl bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800 space-y-1">
            <div className="text-[11px] font-extrabold text-amber-800 dark:text-amber-300">زمن التدريب الأسبوعي</div>
            <div className="text-xl font-black text-amber-700 dark:text-amber-400 tabular-nums">
              {formatDurationArabic(week.totalDurationSeconds)}
            </div>
          </div>
        </div>

        {/* أبرز نقاط الأسبوع */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-300">أكثر مادة تدربت عليها هذا الأسبوع:</span>
            <span className="font-black text-slate-900 dark:text-white">
              {week.mostPracticedSubject
                ? `${week.mostPracticedSubject.subjectName} (${week.mostPracticedSubject.answered} سؤالاً)`
                : 'لا توجد محاولات بعد'}
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between gap-2 text-xs">
            <span className="font-bold text-slate-600 dark:text-slate-300">أفضل يوم هذا الأسبوع:</span>
            <span className="font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
              {week.bestDay && week.bestDay.accuracyPercent !== null
                ? `${week.bestDay.dayLabel} (${week.bestDay.accuracyPercent}% · ${week.bestDay.answered} سؤالاً)`
                : 'لا توجد محاولات بعد'}
            </span>
          </div>
        </div>

        {/* تفاصيل اليوم المختار في الأسبوع */}
        {selectedWeekDay && (
          <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200/80 dark:border-indigo-800 flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold">
            <span className="text-indigo-900 dark:text-indigo-200">
              تفاصيل {selectedWeekDay.dayLabel} ({selectedWeekDay.dateKey}){selectedWeekDay.isToday ? ' · اليوم' : ''}:
            </span>
            {selectedWeekDay.hasData ? (
              <span className="text-slate-800 dark:text-slate-100 tabular-nums">
                {selectedWeekDay.answered} سؤالاً · دقة {selectedWeekDay.accuracyPercent}% ({selectedWeekDay.correct} صحيح / {selectedWeekDay.wrong} خطأ) · {selectedWeekDay.completedExams} اختبار · {formatDurationArabic(selectedWeekDay.durationSeconds)}
              </span>
            ) : (
              <span className="text-slate-500 dark:text-slate-400">لم تُسجل اختبارات في هذا اليوم</span>
            )}
          </div>
        )}

        {/* الرسمين البيانيين الأسبوعيين */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          {/* الرسم البياني 1: تطور نسبة الدقة خلال أيام الأسبوع السبعة */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">تطور نسبة الدقة (7 أيام)</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                  الأيام التي بلا دراسة تبقى فارغة دون احتساب دقة وهمية
                </p>
              </div>
              <span className="text-xs font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                {week.answeredQuestions > 0 ? `${week.accuracyPercent}%` : '—'}
              </span>
            </div>

            <div className="w-full overflow-x-auto" dir="ltr">
              <svg
                viewBox={`0 0 ${accuracyChart.width} ${accuracyChart.height}`}
                className="w-full min-w-[340px] h-52 select-none"
                role="img"
                aria-label="رسم بياني لتطور نسبة الدقة الأسبوعية من الأحد إلى السبت"
              >
                {[0, 25, 50, 75, 100].map((tick) => {
                  const y =
                    accuracyChart.padT +
                    accuracyChart.innerH -
                    (tick / 100) * accuracyChart.innerH;
                  return (
                    <g key={tick}>
                      <line
                        x1={accuracyChart.padL}
                        y1={y}
                        x2={accuracyChart.width - accuracyChart.padR}
                        y2={y}
                        stroke="currentColor"
                        className="text-slate-200 dark:text-slate-700"
                        strokeDasharray="4 4"
                        strokeWidth={1}
                      />
                      <text
                        x={accuracyChart.padL - 8}
                        y={y + 4}
                        textAnchor="end"
                        className="fill-slate-400 dark:fill-slate-500 text-[10px] font-bold"
                      >
                        {tick}%
                      </text>
                    </g>
                  );
                })}

                {accuracyChart.studiedPoints.length >= 2 && (
                  <polyline
                    fill="none"
                    stroke="#059669"
                    strokeWidth={3}
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    points={accuracyChart.polylineStr}
                  />
                )}

                {accuracyChart.points.map((p) => {
                  const isSelected = selectedWeekDay?.dateKey === p.dateKey;
                  return (
                    <g
                      key={p.dateKey}
                      onClick={() => setSelectedWeekDayKey(p.dateKey)}
                      className="cursor-pointer"
                    >
                      <rect
                        x={p.x - 24}
                        y={accuracyChart.padT}
                        width={48}
                        height={accuracyChart.innerH + 28}
                        fill="transparent"
                      />
                      {p.y !== null ? (
                        <>
                          <circle
                            cx={p.x}
                            cy={p.y}
                            r={isSelected ? 7 : 5}
                            className="fill-emerald-600 stroke-white dark:stroke-slate-900"
                            strokeWidth={2.5}
                          />
                          <text
                            x={p.x}
                            y={Math.max(14, p.y - 10)}
                            textAnchor="middle"
                            className="fill-slate-700 dark:fill-slate-200 text-[10px] font-black"
                          >
                            {p.accuracyPercent}%
                          </text>
                        </>
                      ) : (
                        <circle
                          cx={p.x}
                          cy={accuracyChart.padT + accuracyChart.innerH}
                          r={3.5}
                          className="fill-slate-300 dark:fill-slate-600"
                        />
                      )}
                      <text
                        x={p.x}
                        y={accuracyChart.height - 10}
                        textAnchor="middle"
                        className={`text-[11px] font-extrabold ${
                          p.isToday || isSelected
                            ? 'fill-emerald-700 dark:fill-emerald-400'
                            : 'fill-slate-500 dark:fill-slate-400'
                        }`}
                      >
                        {p.dayLabel}
                      </text>
                    </g>
                  );
                })}
              </svg>
            </div>
          </div>

          {/* الرسم البياني 2: عدد الأسئلة المحلولة يومياً خلال الأسبوع */}
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200/80 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-black text-slate-900 dark:text-slate-100">عدد الأسئلة المحلولة يومياً</h3>
                <p className="text-[11px] text-slate-500 dark:text-slate-400 font-semibold">
                  مقارنة نشاطك اليومي مع هدفك ({goals.dailyQuestionTarget} سؤالاً/يوم)
                </p>
              </div>
              <span className="text-xs font-black text-indigo-700 dark:text-indigo-400 tabular-nums">
                {week.answeredQuestions} سؤالاً
              </span>
            </div>

            <div className="pt-3 relative" dir="rtl">
              <div className="grid grid-cols-7 gap-2 sm:gap-3 items-end h-44">
                {week.days.map((d) => {
                  const pct = d.answered > 0 ? Math.max(10, Math.round((d.answered / maxWeeklyDayQuestions) * 100)) : 4;
                  const isSelected = selectedWeekDay?.dateKey === d.dateKey;
                  const metGoal = d.answered >= goals.dailyQuestionTarget;
                  return (
                    <button
                      key={d.dateKey}
                      type="button"
                      onClick={() => setSelectedWeekDayKey(d.dateKey)}
                      className="h-full flex flex-col items-center justify-end gap-1.5 cursor-pointer focus:outline-none"
                    >
                      <span className="text-[10px] font-black text-slate-700 dark:text-slate-200 tabular-nums">
                        {d.answered > 0 ? d.answered : '0'}
                      </span>
                      <div className="w-full flex-1 flex items-end justify-center">
                        <div
                          className={`w-full max-w-[34px] rounded-t-xl transition-all ${
                            d.answered === 0
                              ? 'bg-slate-200/80 dark:bg-slate-700/60'
                              : metGoal
                                ? 'bg-gradient-to-t from-emerald-600 to-teal-500'
                                : 'bg-gradient-to-t from-indigo-600 to-violet-500'
                          } ${isSelected ? 'ring-2 ring-amber-400' : ''}`}
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                      <span
                        className={`text-[11px] font-extrabold ${
                          d.isToday || isSelected
                            ? 'text-emerald-700 dark:text-emerald-400'
                            : 'text-slate-600 dark:text-slate-400'
                        }`}
                      >
                        {d.dayLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* القسم الرابع: التحليل الذكي والتوصيات المبنية على البيانات */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
        <div>
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 flex items-center gap-2">
            <Sparkles className="w-5 h-5 text-amber-500" aria-hidden="true" />
            <span>التحليل والتوصيات الذكية</span>
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
            استنتاجات وتوصيات مستخلصة حصراً من نتائجك الحقيقية المسجلة
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/35 border border-emerald-200/80 dark:border-emerald-800/70 space-y-1">
            <div className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300 flex items-center gap-1.5">
              <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>أعلى مادة أداءً</span>
            </div>
            <div className="text-sm font-black text-slate-900 dark:text-white">
              {insights.bestSubjectOverall ? insights.bestSubjectOverall.subjectName : '—'}
            </div>
            <div className="text-[11px] font-bold text-emerald-700 dark:text-emerald-400 tabular-nums">
              {insights.bestSubjectOverall
                ? `دقة ${insights.bestSubjectOverall.accuracyPercent}% (${insights.bestSubjectOverall.answered} سؤالاً)`
                : 'لا توجد بيانات بعد'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-amber-50/70 dark:bg-amber-950/35 border border-amber-200/80 dark:border-amber-800/70 space-y-1">
            <div className="text-[11px] font-extrabold text-amber-800 dark:text-amber-300 flex items-center gap-1.5">
              <Target className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>المادة التي تحتاج تدريباً</span>
            </div>
            <div className="text-sm font-black text-slate-900 dark:text-white">
              {insights.weakestSubjectOverall ? insights.weakestSubjectOverall.subjectName : 'متوازن'}
            </div>
            <div className="text-[11px] font-bold text-amber-700 dark:text-amber-400 tabular-nums">
              {insights.weakestSubjectOverall
                ? `دقة ${insights.weakestSubjectOverall.accuracyPercent}% (${insights.weakestSubjectOverall.answered} سؤالاً)`
                : snapshot.hasAnyData
                  ? 'أداء جيد في المواد المختبرة'
                  : 'بانتظار اختبار مادتين فأكثر'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/35 border border-indigo-200/80 dark:border-indigo-800/70 space-y-1">
            <div className="text-[11px] font-extrabold text-indigo-800 dark:text-indigo-300 flex items-center gap-1.5">
              <Award className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>أفضل نتيجة محققة</span>
            </div>
            <div className="text-sm font-black text-slate-900 dark:text-white tabular-nums">
              {insights.bestAttempt ? `${insights.bestAttempt.accuracyPercent}%` : '—'}
            </div>
            <div className="text-[11px] font-bold text-indigo-700 dark:text-indigo-400 truncate">
              {insights.bestAttempt
                ? `${insights.bestAttempt.subjectName} (${insights.bestAttempt.correctCount}/${insights.bestAttempt.answeredQuestions})`
                : 'لا توجد محاولات مكتملة'}
            </div>
          </div>

          <div className="p-4 rounded-2xl bg-teal-50/70 dark:bg-teal-950/35 border border-teal-200/80 dark:border-teal-800/70 space-y-1">
            <div className="text-[11px] font-extrabold text-teal-800 dark:text-teal-300 flex items-center gap-1.5">
              <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>سلسلة أيام الدراسة</span>
            </div>
            <div className="text-sm font-black text-slate-900 dark:text-white tabular-nums">
              {insights.studyStreakDays} {insights.studyStreakDays === 1 ? 'يوم' : 'أيام'} متتالية
            </div>
            <div className="text-[11px] font-bold text-teal-700 dark:text-teal-400">
              {insights.mostActiveDay
                ? `أكثر أيام الأسبوع نشاطاً: ${insights.mostActiveDay.dayLabel} (${insights.mostActiveDay.answered})`
                : 'ابدأ سلسلتك اليوم'}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
          {insights.recommendations.map((rec) => {
            const clsMap = {
              positive:
                'bg-emerald-50/60 dark:bg-emerald-950/30 border-emerald-200 dark:border-emerald-800/80 text-emerald-900 dark:text-emerald-200',
              focus:
                'bg-amber-50/70 dark:bg-amber-950/30 border-amber-200 dark:border-amber-800/80 text-amber-900 dark:text-amber-200',
              goal:
                'bg-indigo-50/60 dark:bg-indigo-950/30 border-indigo-200 dark:border-indigo-800/80 text-indigo-900 dark:text-indigo-200',
              info:
                'bg-slate-50 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 text-slate-900 dark:text-slate-100',
            };
            return (
              <div key={rec.id} className={`p-4 rounded-2xl border space-y-1.5 ${clsMap[rec.tone]}`}>
                <div className="text-xs sm:text-sm font-black flex items-center gap-2">
                  <Lightbulb className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{rec.title}</span>
                </div>
                <p className="text-xs font-semibold opacity-90 leading-relaxed">{rec.detail}</p>
              </div>
            );
          })}
        </div>
      </div>

      {/* القسم الخامس: سجل المحاولات المكتملة */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-slate-100">
              سجل الاختبارات والتحديات المكتملة
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
              يُحدّث تلقائياً بعد إتمام كل اختبار أو تحدٍ
            </p>
          </div>

          <div className="flex items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'الكل' },
                { id: 'exam', label: 'الاختبارات' },
                { id: 'challenge', label: 'التحديات' },
              ] as const
            ).map((tab) => (
              <button
                key={tab.id}
                type="button"
                onClick={() => setAttemptsFilter(tab.id)}
                className={`px-3 py-1.5 rounded-xl text-xs font-extrabold transition cursor-pointer ${
                  attemptsFilter === tab.id
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </div>
        </div>

        {filteredAttempts.length === 0 ? (
          <div className="p-8 rounded-2xl bg-slate-50 dark:bg-slate-800/40 border border-slate-200/70 dark:border-slate-800 text-center space-y-2">
            <div className="text-sm font-black text-slate-700 dark:text-slate-200">
              لا توجد محاولات مسجلة في هذا التصنيف حتى الآن
            </div>
            <p className="text-xs font-semibold text-slate-500 dark:text-slate-400">
              أكمل أي اختبار أو اختبار تحدٍ ليظهر هنا فوراً بكامل تفاصيله.
            </p>
          </div>
        ) : (
          <div className="space-y-2.5">
            {filteredAttempts.slice(0, 25).map((att) => (
              <div
                key={att.attemptId}
                className="p-3.5 sm:p-4 rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/50 dark:bg-slate-800/40 flex flex-wrap items-center justify-between gap-3"
              >
                <div className="flex items-center gap-3 min-w-0">
                  <span className="w-10 h-10 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0">
                    <SubjectIcon subject={att.subject} className="w-5 h-5" />
                  </span>
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs sm:text-sm font-black text-slate-900 dark:text-white truncate">
                        {att.subjectName}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-lg text-[10px] font-black ${
                          att.mode === 'challenge'
                            ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200'
                            : 'bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-200'
                        }`}
                      >
                        {att.mode === 'challenge' ? 'اختبار التحدي' : 'اختبار قياسي'}
                      </span>
                    </div>
                    <div className="text-[11px] font-semibold text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-2 tabular-nums">
                      <span>{att.dateKey}</span>
                      <span>·</span>
                      <span className="inline-flex items-center gap-1">
                        <Clock className="w-3 h-3" aria-hidden="true" />
                        <span>{formatDurationArabic(att.durationSeconds)}</span>
                      </span>
                      {att.unansweredCount > 0 && (
                        <>
                          <span>·</span>
                          <span>متروك: {att.unansweredCount}</span>
                        </>
                      )}
                    </div>
                  </div>
                </div>

                <div className="flex items-center gap-3 text-xs font-black tabular-nums">
                  <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400">
                    <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{att.correctCount}</span>
                  </span>
                  <span className="inline-flex items-center gap-1 text-rose-700 dark:text-rose-400">
                    <XCircle className="w-3.5 h-3.5" aria-hidden="true" />
                    <span>{att.wrongCount}</span>
                  </span>
                  <span className="px-3 py-1 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 text-slate-900 dark:text-white">
                    {att.accuracyPercent}%
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};
