import React from 'react';
import {
  AlertTriangle,
  Award,
  BookOpen,
  Check,
  Dices,
  Infinity as InfinityIcon,
  Play,
  Plus,
  Target,
  Trophy,
} from 'lucide-react';
import { SUBJECT_META } from '../data/curriculum';
import { ExamDifficultyChoice, LessonData, PeriodKey, SubjectKey } from '../types';
import { getLessonOrderNumber, resolveLessonRange } from '../utils/lessonRange';
import { dedupeQuestions } from '../utils/storage';

interface SubjectSetupProps {
  currentSubject: SubjectKey;
  currentPeriodTab: PeriodKey;
  visibleLessons: LessonData[];
  selectedLessonIds: Set<string>;
  examDifficulty: ExamDifficultyChoice;
  easyCount: number;
  mediumCount: number;
  hardCount: number;
  maxAvailable: number;
  questionCount: number;
  durationMinutes: number;
  noTimer: boolean;
  instantFeedback: boolean;
  showDifficultyNotice: boolean;
  customRangeStartId?: string | null;
  customRangeEndId?: string | null;
  onSelectPeriodTab: (period: PeriodKey) => void;
  onToggleLesson: (lessonId: string) => void;
  onSelectAllVisible: (selectAll: boolean) => void;
  onChangeCustomRange?: (startLessonId: string, endLessonId: string) => void;
  onSelectDifficulty: (diff: ExamDifficultyChoice) => void;
  onChangeQuestionCount: (val: number) => void;
  onChangeDuration: (val: number) => void;
  onToggleNoTimer: (checked: boolean) => void;
  onToggleInstantFeedback: (checked: boolean) => void;
  onStartExam: () => void;
}

export const SubjectSetup: React.FC<SubjectSetupProps> = ({
  currentSubject,
  currentPeriodTab,
  visibleLessons,
  selectedLessonIds,
  examDifficulty,
  easyCount,
  mediumCount,
  hardCount,
  maxAvailable,
  questionCount,
  durationMinutes,
  noTimer,
  instantFeedback,
  showDifficultyNotice,
  customRangeStartId,
  customRangeEndId,
  onSelectPeriodTab,
  onToggleLesson,
  onSelectAllVisible,
  onChangeCustomRange,
  onSelectDifficulty,
  onChangeQuestionCount,
  onChangeDuration,
  onToggleNoTimer,
  onToggleInstantFeedback,
  onStartExam,
}) => {
  const meta = SUBJECT_META[currentSubject];
  const isLessonRangeCustom = meta.customRangeMode === 'lesson_range';
  const lessonRangeInfo = isLessonRangeCustom
    ? resolveLessonRange(visibleLessons, customRangeStartId, customRangeEndId)
    : null;
  const minVal = maxAvailable === 0 ? 0 : Math.min(5, maxAvailable);
  const stepVal = maxAvailable >= 10 ? 5 : 1;

  const presets =
    maxAvailable > 0
      ? [5, 10, 15, 20, 30, 50, maxAvailable].filter((v, idx, arr) => v <= maxAvailable && arr.indexOf(v) === idx)
      : [];

  const diffLabels: Record<ExamDifficultyChoice, { label: string; dotCls?: string; cls: string }> = {
    easy: { label: 'سهل', dotCls: 'bg-emerald-500', cls: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300' },
    medium: { label: 'متوسط', dotCls: 'bg-amber-500', cls: 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300' },
    hard: { label: 'صعب', dotCls: 'bg-rose-500', cls: 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300' },
    random: { label: 'توزيع متوازن / شامل', cls: 'bg-purple-100 dark:bg-purple-950/70 text-purple-800 dark:text-purple-300' },
  };

  const p1ScopedCount = visibleLessons
    .filter((l) => l.period === 'period1')
    .reduce((acc, l) => acc + l.questions.length, 0);
  const p2ScopedCount = visibleLessons
    .filter((l) => l.period === 'period2')
    .reduce((acc, l) => acc + l.questions.length, 0);
  const finalScopedCount = visibleLessons
    .filter((l) => l.period === 'final')
    .reduce((acc, l) => acc + l.questions.length, 0);
  const totalScopedQuestions = dedupeQuestions(visibleLessons.flatMap((l) => l.questions)).length;

  const isContinuous = Boolean(meta.continuousAssessment);

  let periodDescription = 'نطاق الفترة الأولى المعتمد';
  let periodSubText = meta.p1Sub;
  let periodRangeLabel = meta.p1Range;
  if (isContinuous) {
    periodDescription = `الاختبار الشامل للمنهج — ${meta.name}`;
    periodSubText = meta.comprehensiveSub || 'مادة تقويم مستمر بدون فترات — يشمل كامل المنهج المعتمد تلقائياً';
    periodRangeLabel = meta.comprehensiveRange || 'المنهج كاملاً';
  } else if (currentPeriodTab === 'comprehensive') {
    periodDescription = `نطاق الفترة الشاملة — ${meta.name}`;
    periodSubText = meta.comprehensiveSub || 'يشمل كامل محتوى المنهج والوحدات تلقائياً';
    periodRangeLabel = meta.comprehensiveRange || 'شامل المنهج';
  } else if (currentPeriodTab === 'period2') {
    periodDescription = 'نطاق الفترة الثانية المعتمد';
    periodSubText = meta.p2Sub;
    periodRangeLabel = meta.p2Range;
  } else if (currentPeriodTab === 'final') {
    periodDescription = `نطاق الفترة النهائية الشامل — ${meta.name}`;
    periodSubText = meta.finalSub;
    periodRangeLabel = meta.finalBadge || 'نهائي شامل';
  } else if (currentPeriodTab === 'custom') {
    periodDescription = isLessonRangeCustom
      ? 'تحديد حر: اختر درس البداية ودرس النهاية من الدروس المتاحة لبناء اختبارك:'
      : meta.twoModeOnly
        ? 'التحديد الحر: اختر الدروس والموضوعات التي تريد الاختبار منها يدوياً:'
        : meta.hasFinalPeriod
          ? 'تحديد حر: اختر أي دروس أو وحدات من الفترات الثلاث:'
          : 'تحديد حر: اختر أي دروس أو صفحات من الفترتين:';
  }

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400 mb-1">{meta.badge}</div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100">
              {isContinuous
                ? 'إعداد الاختبار الشامل للمنهج'
                : currentPeriodTab === 'custom'
                  ? 'التحديد الخاص للدروس وإعداد الاختبار'
                  : 'تحديد الفترة وإعداد الاختبار'}
            </h1>
          </div>
          {isContinuous ? (
            <div className="text-xs font-bold text-slate-500 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3.5 py-2 rounded-xl tabular-nums">
              بنك المادة: <span className="text-emerald-700 dark:text-emerald-400 font-black">{totalScopedQuestions}</span> سؤال
            </div>
          ) : currentPeriodTab === 'custom' ? (
            <div className="text-xs font-bold text-slate-500 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3.5 py-2 rounded-xl tabular-nums">
              الدروس المختارة: <span className="text-emerald-700 dark:text-emerald-400 font-black">{selectedLessonIds.size}</span>
            </div>
          ) : (
            <div className="text-xs font-bold text-slate-500 dark:text-slate-300 bg-slate-100 dark:bg-slate-800 px-3.5 py-2 rounded-xl tabular-nums">
              بنك الفترة: <span className="text-emerald-700 dark:text-emerald-400 font-black">{totalScopedQuestions}</span> سؤال
            </div>
          )}
        </div>

        {isContinuous ? (
          <div className="rounded-2xl bg-amber-50/70 dark:bg-amber-950/35 border-2 border-amber-400/50 dark:border-amber-700/60 p-4 sm:p-5 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1.5">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100 inline-flex items-center gap-2">
                  <Award className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
                  <span>نظام التقويم المستمر — {periodDescription}</span>
                </span>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 dark:bg-amber-900/70 text-amber-900 dark:text-amber-200 text-[11px] font-extrabold">
                  بدون فترات دراسية
                </span>
              </div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                {visibleLessons.length === 0 || totalScopedQuestions === 0
                  ? 'لم تُضف دروس أو أسئلة معتمدة لهذه المادة بعد؛ تعتمد المادة نظام التقويم المستمر بدون فترات، وسيتاح الاختبار الشامل للمنهج كاملاً هنا تلقائياً فور إضافة المحتوى المعتمد.'
                  : `${periodSubText} — تم شمول جميع الدروس (${visibleLessons.length} درساً) تلقائياً في الاختبار الشامل للمنهج.`}
              </p>
            </div>
            <div className="text-xs font-black text-amber-800 dark:text-amber-300 bg-white dark:bg-slate-900 border border-amber-200 dark:border-amber-800/80 px-3.5 py-2 rounded-xl tabular-nums">
              {totalScopedQuestions} سؤال معتمد
            </div>
          </div>
        ) : meta.twoModeOnly ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              onClick={() => onSelectPeriodTab('comprehensive')}
              className={`p-4 rounded-2xl border-2 text-right transition font-extrabold text-sm ${
                currentPeriodTab === 'comprehensive'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>الفترة الشاملة</span>
                </span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full ${
                    currentPeriodTab === 'comprehensive'
                      ? 'bg-white/20 text-white'
                      : 'bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300'
                  }`}
                >
                  {meta.comprehensiveRange || 'كامل المنهج'}
                </span>
              </div>
              <div
                className={`text-xs font-semibold ${
                  currentPeriodTab === 'comprehensive' ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {meta.comprehensiveSub || 'تحديد تلقائي لكامل المنهج دون حاجة للاختيار اليدوي'}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectPeriodTab('custom')}
              className={`p-4 rounded-2xl border-2 text-right transition font-extrabold text-sm ${
                currentPeriodTab === 'custom'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="inline-flex items-center gap-1.5">
                  <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>التحديد الحر</span>
                </span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full ${
                    currentPeriodTab === 'custom'
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  اختيار يدوي
                </span>
              </div>
              <div
                className={`text-xs font-semibold ${
                  currentPeriodTab === 'custom' ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                اختر الدروس والموضوعات التي تريد الاختبار منها يدوياً
              </div>
            </button>
          </div>
        ) : (
          <div
            className={
              meta.hasFinalPeriod && meta.finalAvailable
                ? 'grid grid-cols-2 lg:grid-cols-4 gap-3'
                : 'grid grid-cols-1 sm:grid-cols-3 gap-3'
            }
          >
            <button
              type="button"
              onClick={() => onSelectPeriodTab('period1')}
              className={`p-4 rounded-2xl border-2 text-right transition font-extrabold text-sm ${
                currentPeriodTab === 'period1'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>الفترة الأولى</span>
                </span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full ${
                    currentPeriodTab === 'period1' ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {meta.p1Range}
                </span>
              </div>
              <div
                className={`text-xs font-semibold ${
                  currentPeriodTab === 'period1' ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {meta.p1Sub}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectPeriodTab('period2')}
              className={`p-4 rounded-2xl border-2 text-right transition font-extrabold text-sm ${
                currentPeriodTab === 'period2'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="inline-flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>الفترة الثانية</span>
                </span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full ${
                    currentPeriodTab === 'period2' ? 'bg-white/20' : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {meta.p2Range}
                </span>
              </div>
              <div
                className={`text-xs font-semibold ${
                  currentPeriodTab === 'period2' ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {meta.p2Sub}
              </div>
            </button>

            <button
              type="button"
              onClick={() => onSelectPeriodTab('custom')}
              className={`p-4 rounded-2xl border-2 text-right transition font-extrabold text-sm ${
                currentPeriodTab === 'custom'
                  ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                  : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
              }`}
            >
              <div className="flex items-center justify-between mb-1">
                <span className="inline-flex items-center gap-1.5">
                  <Target className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{isLessonRangeCustom ? 'تحديد حر' : 'تحديد خاص / حر'}</span>
                </span>
                <span
                  className={`text-[11px] px-2 py-0.5 rounded-full ${
                    currentPeriodTab === 'custom'
                      ? 'bg-white/20 text-white'
                      : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {isLessonRangeCustom ? 'نطاق مخصص' : 'شامل'}
                </span>
              </div>
              <div
                className={`text-xs font-semibold ${
                  currentPeriodTab === 'custom' ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {isLessonRangeCustom ? 'حدد درس البداية ودرس النهاية يدوياً' : 'اختر دروساً محددة من المنهج'}
              </div>
            </button>

            {meta.hasFinalPeriod && meta.finalAvailable && (
              <button
                type="button"
                onClick={() => onSelectPeriodTab('final')}
                className={`p-4 rounded-2xl border-2 text-right transition font-extrabold text-sm ${
                  currentPeriodTab === 'final'
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-sm'
                    : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                <div className="flex items-center justify-between mb-1">
                  <span className="inline-flex items-center gap-1.5">
                    <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>الفترة النهائية</span>
                  </span>
                  <span
                    className={`text-[11px] px-2 py-0.5 rounded-full ${
                      currentPeriodTab === 'final'
                        ? 'bg-white/20 text-white'
                        : 'bg-violet-100 dark:bg-violet-950 text-violet-800 dark:text-violet-300'
                    }`}
                  >
                    {meta.finalBadge}
                  </span>
                </div>
                <div
                  className={`text-xs font-semibold ${
                    currentPeriodTab === 'final' ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {meta.finalSub}
                </div>
              </button>
            )}
          </div>
        )}

        {isContinuous ? null : currentPeriodTab === 'custom' && isLessonRangeCustom && lessonRangeInfo ? (
          <div className="space-y-4 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="text-sm font-extrabold text-slate-800 dark:text-slate-200">{periodDescription}</div>
              <span className="px-3 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 text-[11px] font-extrabold border border-cyan-200/80 dark:border-cyan-800">
                تقويم مستمر · فترتان (2–5 و 6–12)
              </span>
            </div>

            {lessonRangeInfo.available.length === 0 ? (
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 p-4 sm:p-5 space-y-1.5">
                <div className="text-sm font-black text-slate-900 dark:text-slate-100">
                  التحديد الحر جاهز لاستقبال دروس المنهج (الدروس 2–12)
                </div>
                <p className="text-xs font-semibold text-slate-600 dark:text-slate-300 leading-relaxed">
                  لا توجد دروس متاحة حالياً في بنك «{meta.name}»؛ فور اعتماد أوراق العمل ستظهر الدروس المتاحة تلقائياً في قائمتي «درس البداية» و«درس النهاية».
                </p>
              </div>
            ) : (
              <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 p-4 sm:p-5 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="custom-range-start-select"
                      className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      درس البداية
                    </label>
                    <select
                      id="custom-range-start-select"
                      value={lessonRangeInfo.startLesson?.id || ''}
                      onChange={(e) => {
                        const newStartId = e.target.value;
                        const newStartLesson = lessonRangeInfo.available.find((l) => l.id === newStartId);
                        const currEndLesson = lessonRangeInfo.endLesson;
                        const correctedEndId =
                          newStartLesson &&
                          currEndLesson &&
                          getLessonOrderNumber(currEndLesson) < getLessonOrderNumber(newStartLesson)
                            ? newStartId
                            : currEndLesson?.id || newStartId;
                        onChangeCustomRange?.(newStartId, correctedEndId);
                      }}
                      className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 focus:border-emerald-600 focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900"
                    >
                      {lessonRangeInfo.available.map((lesson) => (
                        <option key={lesson.id} value={lesson.id}>
                          {lesson.title} ({lesson.questions.length} سؤال) — {lesson.period === 'period1' ? 'الفترة 1' : 'الفترة 2'}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label
                      htmlFor="custom-range-end-select"
                      className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5"
                    >
                      درس النهاية
                    </label>
                    <select
                      id="custom-range-end-select"
                      value={lessonRangeInfo.endLesson?.id || ''}
                      onChange={(e) => {
                        const newEndId = e.target.value;
                        const startId = lessonRangeInfo.startLesson?.id || lessonRangeInfo.available[0].id;
                        onChangeCustomRange?.(startId, newEndId);
                      }}
                      className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 focus:border-emerald-600 focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-900"
                    >
                      {lessonRangeInfo.available.map((lesson) => {
                        const startOrder = lessonRangeInfo.startLesson
                          ? getLessonOrderNumber(lessonRangeInfo.startLesson)
                          : -Infinity;
                        const isBeforeStart = getLessonOrderNumber(lesson) < startOrder;
                        return (
                          <option key={lesson.id} value={lesson.id} disabled={isBeforeStart}>
                            {lesson.title} ({lesson.questions.length} سؤال){isBeforeStart ? ' — غير متاح قبل البداية' : ''}
                          </option>
                        );
                      })}
                    </select>
                  </div>
                </div>

                {!lessonRangeInfo.valid && lessonRangeInfo.error ? (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-extrabold text-rose-800 dark:text-rose-200 flex items-center gap-2">
                    <AlertTriangle className="w-4 h-4 shrink-0" aria-hidden="true" />
                    <span>{lessonRangeInfo.error}</span>
                  </div>
                ) : (
                  <div className="space-y-2 pt-1">
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-extrabold text-slate-700 dark:text-slate-300">
                      <span>
                        الدروس المشمولة في النطاق ({lessonRangeInfo.inRange.length} من {lessonRangeInfo.available.length} متاحة):
                      </span>
                      <span className="text-emerald-700 dark:text-emerald-400 tabular-nums">
                        {dedupeQuestions(lessonRangeInfo.inRange.flatMap((l) => l.questions)).length} سؤال في النطاق
                      </span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {lessonRangeInfo.inRange.map((lesson) => (
                        <span
                          key={lesson.id}
                          className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border text-xs font-extrabold ${
                            lesson.period === 'period1'
                              ? 'bg-sky-50 dark:bg-sky-950/50 border-sky-200 dark:border-sky-800 text-sky-900 dark:text-sky-200'
                              : 'bg-cyan-50 dark:bg-cyan-950/50 border-cyan-200 dark:border-cyan-800 text-cyan-900 dark:text-cyan-200'
                          }`}
                        >
                          <span>{lesson.period === 'period1' ? 'ف1' : 'ف2'}</span>
                          <span>·</span>
                          <span>{lesson.title}</span>
                          <span className="opacity-75 tabular-nums">({lesson.questions.length})</span>
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        ) : currentPeriodTab === 'custom' ? (
          <>
            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <div className="text-sm font-extrabold text-slate-800 dark:text-slate-200">{periodDescription}</div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => onSelectAllVisible(true)}
                  className="px-3.5 py-1.5 rounded-xl bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-xs font-extrabold transition"
                >
                  تحديد الكل
                </button>
                <button
                  type="button"
                  onClick={() => onSelectAllVisible(false)}
                  className="px-3.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold transition"
                >
                  إلغاء التحديد
                </button>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {visibleLessons.map((lesson) => {
                const isSelected = selectedLessonIds.has(lesson.id);
                const isUnitTwo = lesson.id.startsWith('ct_u2_');
                const periodLabel =
                  lesson.period === 'comprehensive'
                    ? isUnitTwo
                      ? 'الوحدة 2'
                      : 'الوحدة 1'
                    : lesson.period === 'period1'
                      ? 'فترة 1'
                      : lesson.period === 'final'
                        ? 'نهائي'
                        : 'فترة 2';
                const periodBadgeCls =
                  lesson.period === 'comprehensive'
                    ? isUnitTwo
                      ? 'bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-300'
                      : 'bg-teal-100 dark:bg-teal-950 text-teal-800 dark:text-teal-300'
                    : lesson.period === 'period1'
                      ? 'bg-sky-100 dark:bg-sky-950 text-sky-800 dark:text-sky-300'
                      : lesson.period === 'final'
                        ? 'bg-violet-100 dark:bg-violet-950 text-violet-800 dark:text-violet-300'
                        : 'bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-300';

                return (
                  <div
                    key={lesson.id}
                    onClick={() => onToggleLesson(lesson.id)}
                    className={
                      isSelected
                        ? 'cursor-pointer p-4 rounded-2xl border-2 border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/40 transition flex items-start justify-between gap-3'
                        : 'cursor-pointer p-4 rounded-2xl border-2 border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-emerald-300 transition flex items-start justify-between gap-3'
                    }
                  >
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-1.5">
                        <span className={`px-2 py-0.5 rounded-md text-[10px] font-extrabold ${periodBadgeCls}`}>
                          {periodLabel}
                        </span>
                        <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                          {lesson.questions.length} أسئلة
                        </span>
                      </div>
                      <div className="font-extrabold text-xs sm:text-sm text-slate-900 dark:text-slate-100 leading-snug">{lesson.title}</div>
                    </div>
                    <div
                      className={`w-6 h-6 rounded-lg flex items-center justify-center text-xs font-black shrink-0 ${
                        isSelected ? 'bg-emerald-600 text-white' : 'bg-slate-100 dark:bg-slate-800 text-slate-400'
                      }`}
                    >
                      {isSelected ? <Check className="w-3.5 h-3.5" aria-hidden="true" /> : <Plus className="w-3.5 h-3.5" aria-hidden="true" />}
                    </div>
                  </div>
                );
              })}
            </div>
          </>
        ) : (
          <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 p-4 flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-sm font-black text-slate-900 dark:text-slate-100">{periodDescription}</span>
                {periodRangeLabel && (
                  <span className="px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 text-[11px] font-extrabold">
                    {periodRangeLabel}
                  </span>
                )}
              </div>
              <p className="text-xs font-semibold text-slate-600 dark:text-slate-300">
                {currentPeriodTab === 'comprehensive'
                  ? `${periodSubText} — تم تحديد جميع الدروس (${visibleLessons.length} درساً) تلقائياً دون حاجة للاختيار اليدوي. للتخصيص اليدوي اختر «التحديد الحر».`
                  : currentPeriodTab === 'final'
                    ? finalScopedCount > 0
                      ? `${periodSubText} — يسحب بتوازن من الأقسام الثلاثة دون تكرار (الفترة 1: ${p1ScopedCount} · الفترة 2: ${p2ScopedCount} · النهائي: ${finalScopedCount}). للتخصيص اليدوي اختر «تحديد خاص / حر».`
                      : `${periodSubText} — يسحب بتوازن من الفترتين الأولى والثانية دون تكرار (الفترة 1: ${p1ScopedCount} · الفترة 2: ${p2ScopedCount}). للتخصيص اليدوي اختر «تحديد خاص / حر».`
                    : `${periodSubText} — يشمل تلقائياً كامل محتوى الفترة (${visibleLessons.length} دروس/وحدات). للتخصيص اليدوي اختر «${isLessonRangeCustom ? 'تحديد حر' : 'تحديد خاص / حر'}».`}
              </p>
            </div>
            <div className="text-xs font-black text-emerald-700 dark:text-emerald-400 bg-white dark:bg-slate-900 border border-emerald-200 dark:border-emerald-800/80 px-3.5 py-2 rounded-xl tabular-nums">
              {totalScopedQuestions} سؤال معتمد
            </div>
          </div>
        )}
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="text-lg font-black text-slate-900 dark:text-slate-100">تخصيص مستوى الأسئلة وعددها والوقت</h2>
          <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200/80 dark:border-emerald-800 px-3.5 py-1.5 rounded-xl tabular-nums">
            المتاح الصالح للاختبار: <span className="font-black">{maxAvailable}</span> سؤال • المختار:{' '}
            <span className="font-black">{questionCount}</span> سؤال
          </div>
        </div>

        {(isContinuous || isLessonRangeCustom) && totalScopedQuestions === 0 && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200 leading-relaxed">
            لا توجد دروس أو أسئلة معتمدة في بنك «{meta.name}» حالياً. فور إضافة المحتوى المعتمد للمادة سيتفعل زر بدء الاختبار تلقائياً.
          </div>
        )}

        {showDifficultyNotice && (
          <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-4 py-3 text-xs sm:text-sm font-bold text-amber-900 dark:text-amber-200 leading-relaxed">
            تنبيه: لا توجد أسئلة مطابقة لمستوى الصعوبة المختار في هذا النطاق حالياً. اختر مستوى آخر أو «توزيع متوازن / شامل» للبدء.
          </div>
        )}

        <div className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700 space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="text-sm font-extrabold text-slate-800 dark:text-slate-200">مستوى الأسئلة</label>
            <span className={`px-3 py-1 rounded-xl font-black text-xs inline-flex items-center gap-1.5 ${diffLabels[examDifficulty].cls}`}>
              {diffLabels[examDifficulty].dotCls ? (
                <span className={`w-2 h-2 rounded-full shrink-0 ${diffLabels[examDifficulty].dotCls}`} aria-hidden="true" />
              ) : (
                <Dices className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>{diffLabels[examDifficulty].label}</span>
            </span>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(
              [
                { key: 'easy', text: `سهل (${easyCount})`, dotCls: 'bg-emerald-500' },
                { key: 'medium', text: `متوسط (${mediumCount})`, dotCls: 'bg-amber-500' },
                { key: 'hard', text: `صعب (${hardCount})`, dotCls: 'bg-rose-500' },
                { key: 'random', text: 'توزيع متوازن / شامل', dotCls: '' },
              ] as const
            ).map((item) => (
              <button
                key={item.key}
                type="button"
                onClick={() => onSelectDifficulty(item.key)}
                className={`p-2.5 rounded-2xl border-2 text-xs font-extrabold transition inline-flex items-center justify-center gap-1.5 ${
                  examDifficulty === item.key
                    ? 'bg-emerald-600 text-white border-emerald-600'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                }`}
              >
                {item.dotCls ? (
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${examDifficulty === item.key ? 'bg-white' : item.dotCls}`}
                    aria-hidden="true"
                  />
                ) : (
                  <Dices className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{item.text}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
          <div className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label htmlFor="question-count-range" className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
                عدد الأسئلة
              </label>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-extrabold text-slate-600 dark:text-slate-400 tabular-nums">
                  المتاح: <span className="text-emerald-700 dark:text-emerald-400 font-black">{maxAvailable} سؤال</span>
                </span>
                <span className="px-3 py-1 rounded-xl bg-emerald-600 text-white font-black text-sm tabular-nums">
                  <span>{questionCount}</span> سؤال
                </span>
              </div>
            </div>
            <input
              id="question-count-range"
              type="range"
              min={minVal}
              max={maxAvailable}
              step={stepVal}
              value={questionCount}
              disabled={maxAvailable === 0}
              onChange={(e) => onChangeQuestionCount(parseInt(e.target.value, 10) || 0)}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex flex-wrap gap-1.5 pt-0.5">
              {presets.map((num) => (
                <button
                  key={num}
                  type="button"
                  onClick={() => onChangeQuestionCount(num)}
                  className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 hover:bg-emerald-50 dark:hover:bg-emerald-950/60 border border-slate-200 dark:border-slate-700 text-xs font-extrabold text-slate-700 dark:text-slate-200 transition tabular-nums"
                >
                  {num === maxAvailable ? `الكل (${num})` : num}
                </button>
              ))}
            </div>
            <div className="flex justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
              <span>{minVal} أسئلة</span>
              <span>بفواصل 5 أسئلة</span>
              <span>الحد المتاح: {maxAvailable}</span>
            </div>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700 space-y-3">
            <div className="flex items-center justify-between">
              <label htmlFor="duration-range" className="text-sm font-extrabold text-slate-800 dark:text-slate-200">
                مدة الاختبار
              </label>
              <span className="px-3 py-1 rounded-xl bg-slate-900 dark:bg-slate-700 text-white font-black text-sm tabular-nums inline-flex items-center gap-1.5">
                {noTimer ? (
                  <>
                    <span>بدون مؤقت</span>
                    <InfinityIcon className="w-4 h-4 shrink-0" aria-hidden="true" />
                  </>
                ) : (
                  `${durationMinutes} دقيقة`
                )}
              </span>
            </div>
            <input
              id="duration-range"
              type="range"
              min={5}
              max={180}
              step={5}
              value={durationMinutes}
              disabled={noTimer}
              onChange={(e) => onChangeDuration(parseInt(e.target.value, 10) || 30)}
              className="w-full accent-emerald-600 cursor-pointer"
            />
            <div className="flex justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400">
              <span>5 دقائق</span>
              <label className="inline-flex items-center gap-1.5 cursor-pointer text-slate-700 dark:text-slate-200">
                <input
                  type="checkbox"
                  checked={noTimer}
                  onChange={(e) => onToggleNoTimer(e.target.checked)}
                  className="rounded accent-emerald-600"
                />
                <span>بدون مؤقت</span>
              </label>
              <span>180 دقيقة (3 ساعات)</span>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-4 pt-2 border-t border-slate-100 dark:border-slate-800">
          <label className="inline-flex items-center gap-2.5 cursor-pointer text-sm font-bold text-slate-700 dark:text-slate-200">
            <input
              type="checkbox"
              checked={instantFeedback}
              onChange={(e) => onToggleInstantFeedback(e.target.checked)}
              className="w-4 h-4 rounded accent-emerald-600"
            />
            <span>تصحيح فوري وإظهار الشرح بعد اختيار الإجابة</span>
          </label>

          <button
            type="button"
            disabled={maxAvailable === 0 || questionCount === 0}
            onClick={onStartExam}
            className="px-8 py-3.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-black text-base shadow-md transition flex items-center gap-2"
          >
            <Play className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>ابدأ الاختبار الآن</span>
          </button>
        </div>
      </div>
    </section>
  );
};
