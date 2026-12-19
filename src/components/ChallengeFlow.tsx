import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Flag,
  Infinity as InfinityIcon,
  Lock,
  RefreshCw,
  Timer,
  Trophy,
  X,
  XCircle,
  Zap,
} from 'lucide-react';
import { LESSONS_DATA, SUBJECT_META } from '../data/curriculum';
import {
  ChallengeDifficultyChoice,
  ChallengePeriodKey,
  ShuffledQuestion,
  SubjectKey,
} from '../types';
import { SubjectIcon } from './SubjectIcon';
import { EnglishQuestionAudio } from './EnglishQuestionAudio';
import { QuestionMediaFigure } from './QuestionMediaFigure';

interface ChallengeSetupProps {
  challengeSubject: SubjectKey;
  challengePeriod: ChallengePeriodKey;
  challengeDifficulty: ChallengeDifficultyChoice;
  challengeCount: number;
  availableCount?: number;
  challengeTimerEnabled: boolean;
  challengeTimerMinutes: number;
  onSelectSubject: (subj: SubjectKey) => void;
  onSelectPeriod: (period: ChallengePeriodKey) => void;
  onSelectDifficulty: (diff: ChallengeDifficultyChoice) => void;
  onChangeCount: (val: number) => void;
  onToggleTimerEnabled: (enabled: boolean) => void;
  onChangeTimerMinutes: (mins: number) => void;
  onStartChallenge: () => void;
}

export const ChallengeSetupScreen: React.FC<ChallengeSetupProps> = ({
  challengeSubject,
  challengePeriod,
  challengeDifficulty,
  challengeCount,
  availableCount,
  challengeTimerEnabled,
  challengeTimerMinutes,
  onSelectSubject,
  onSelectPeriod,
  onSelectDifficulty,
  onChangeCount,
  onToggleTimerEnabled,
  onChangeTimerMinutes,
  onStartChallenge,
}) => {
  const meta = SUBJECT_META[challengeSubject];

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div>
            <div className="inline-flex items-center gap-1.5 text-xs font-black text-indigo-700 dark:text-indigo-400 mb-1">
              <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>اختبار التحدي المستقل</span>
            </div>
            <h1 className="text-2xl font-black text-slate-900 dark:text-slate-100">إعداد اختبار التحدي</h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
              اختر المادة والفترة ومستوى الصعوبة لخوض تحدٍ يضم أسئلة الفهم والتحليل والتفكير والدقة.
            </p>
          </div>
          <span className="px-3.5 py-2 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 text-xs font-black inline-flex items-center gap-1.5">
            <span>الدرجة من 100</span>
            <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          </span>
        </div>

        <div className="space-y-2.5">
          <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">1. اختر المادة الدراسية:</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {(
              [
                {
                  key: 'biology',
                  title: 'الأحياء 1',
                  sub: 'الأولى (د 1–11) والثانية (د 12–21) والنهائية (د 1–23)',
                  badgeCls: 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300',
                },
                {
                  key: 'kifayat',
                  title: 'الكفايات اللغوية 1-1',
                  sub: 'الأولى (1–5) والثانية (6–14) والنهائية الشاملة',
                  badgeCls: 'bg-sky-100 dark:bg-sky-950/70 text-sky-800 dark:text-sky-300',
                },
                {
                  key: 'chemistry',
                  title: 'الكيمياء 1',
                  sub: 'الفترة الأولى (1–16) والثانية (17–26) والنهائية',
                  badgeCls: 'bg-violet-100 dark:bg-violet-950/70 text-violet-800 dark:text-violet-300',
                },
                {
                  key: 'english',
                  title: 'الإنجليزية (Mega Goal 1)',
                  sub: 'الأولى (6–48) والثانية (54–96) والنهائية (2–96)',
                  badgeCls: 'bg-rose-100 dark:bg-rose-950/70 text-rose-800 dark:text-rose-300',
                },
                {
                  key: 'critical_thinking',
                  title: 'التفكير الناقد',
                  sub: 'الفترة الشاملة (الوحدتان الأولى والثانية · 16 درساً)',
                  badgeCls: 'bg-teal-100 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300',
                },
                {
                  key: 'quran',
                  title: 'القرآن الكريم وتفسيره',
                  sub: 'تقويم مستمر · شامل للمنهج كاملاً (بدون فترات)',
                  badgeCls: 'bg-amber-100 dark:bg-amber-950/70 text-amber-800 dark:text-amber-300',
                },
                {
                  key: 'digital_tech',
                  title: 'التقنية الرقمية 1',
                  sub: 'تقويم مستمر · الأولى (2–5) والثانية (6–12) دون نهائي',
                  badgeCls: 'bg-cyan-100 dark:bg-cyan-950/70 text-cyan-800 dark:text-cyan-300',
                },
                {
                  key: 'math',
                  title: 'الرياضيات 1-1',
                  sub: 'الأولى (12–73) والثانية (86–262) والنهائية (12–262)',
                  badgeCls: 'bg-indigo-100 dark:bg-indigo-950/70 text-indigo-800 dark:text-indigo-300',
                },
              ] as const
            ).map((item) => {
              const active = challengeSubject === item.key;
              const hasSubjQuestions = LESSONS_DATA.some(
                (l) => l.subject === item.key && l.questions.length > 0,
              );
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => onSelectSubject(item.key)}
                  className={`p-4 rounded-2xl border-2 text-right transition flex items-center justify-between gap-2 ${
                    active
                      ? 'bg-indigo-600 text-white border-indigo-600 shadow-xs'
                      : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  <div>
                    <div className="font-black text-sm flex items-center gap-1.5">
                      <SubjectIcon subject={item.key} className="w-4 h-4 shrink-0" englishClassName="w-4 h-4 shrink-0" />
                      <span>{item.title}</span>
                    </div>
                    <div className={`text-xs mt-0.5 ${active ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'}`}>{item.sub}</div>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-xl text-[11px] font-black shrink-0 ${
                      active ? 'bg-white/20 text-white' : item.badgeCls
                    }`}
                  >
                    {hasSubjQuestions ? 'متاحة' : 'بانتظار الأسئلة'}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5">
          <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">
            {meta.continuousAssessment ? '2. نظام التحدي في هذه المادة:' : '2. اختر النطاق الزمني في المنهج:'}
          </label>
          {meta.continuousAssessment ? (
            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => onSelectPeriod('full')}
                className="p-4 rounded-2xl border-2 text-right transition bg-indigo-600 text-white border-indigo-600"
              >
                <div className="font-black text-xs sm:text-sm flex items-center gap-1.5">
                  <Award className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>تقويم مستمر — الاختبار الشامل للمنهج كاملاً (بدون فترات)</span>
                </div>
                <div className="text-[11px] font-semibold mt-0.5 opacity-90">
                  {meta.comprehensiveSub || 'مادة تقويم مستمر بدون فترات — يشمل كامل المنهج المعتمد تلقائياً'}
                </div>
              </button>
            </div>
          ) : meta.twoModeOnly ? (
            <div className="grid grid-cols-1 gap-3">
              <button
                type="button"
                onClick={() => onSelectPeriod('full')}
                className="p-4 rounded-2xl border-2 text-right transition bg-indigo-600 text-white border-indigo-600"
              >
                <div className="font-black text-xs sm:text-sm flex items-center gap-1.5">
                  <BookOpen className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>الفترة الشاملة (كامل المنهج تلقائياً)</span>
                </div>
                <div className="text-[11px] font-semibold mt-0.5 opacity-90">
                  {meta.comprehensiveSub || 'جميع الدروس المعتمدة في الوحدتين الأولى والثانية (16 درساً)'}
                </div>
              </button>
            </div>
          ) : (
            <div
              className={
                meta.hasFinalPeriod
                  ? 'grid grid-cols-2 sm:grid-cols-4 gap-3'
                  : 'grid grid-cols-1 sm:grid-cols-3 gap-3'
              }
            >
              <button
                type="button"
                onClick={() => onSelectPeriod('period1')}
                className={`p-3.5 rounded-2xl border-2 text-right transition ${
                  challengePeriod === 'period1'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                <div className="font-black text-xs sm:text-sm">الفترة الأولى</div>
                <div
                  className={`text-[11px] font-semibold mt-0.5 ${
                    challengePeriod === 'period1' ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {meta.p1Range}
                </div>
              </button>

              <button
                type="button"
                onClick={() => onSelectPeriod('period2')}
                className={`p-3.5 rounded-2xl border-2 text-right transition ${
                  challengePeriod === 'period2'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                <div className="font-black text-xs sm:text-sm">الفترة الثانية</div>
                <div
                  className={`text-[11px] font-semibold mt-0.5 ${
                    challengePeriod === 'period2' ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {meta.p2Range}
                </div>
              </button>

              {meta.hasFinalPeriod && (
                <button
                  type="button"
                  onClick={() => onSelectPeriod('final')}
                  className={`p-3.5 rounded-2xl border-2 text-right transition ${
                    challengePeriod === 'final'
                      ? 'bg-indigo-600 text-white border-indigo-600'
                      : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                  }`}
                >
                  <div className="font-black text-xs sm:text-sm flex items-center gap-1.5">
                    <Trophy className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                    <span>الفترة النهائية</span>
                  </div>
                  <div
                    className={`text-[11px] font-semibold mt-0.5 ${
                      challengePeriod === 'final' ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    يشمل الفترتين 1 و 2 + النهائي
                  </div>
                </button>
              )}

              <button
                type="button"
                onClick={() => onSelectPeriod('full')}
                className={`p-3.5 rounded-2xl border-2 text-right transition ${
                  challengePeriod === 'full'
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                <div className="font-black text-xs sm:text-sm flex items-center gap-1.5">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>المنهج كاملاً</span>
                </div>
                <div
                  className={`text-[11px] font-semibold mt-0.5 ${
                    challengePeriod === 'full' ? 'opacity-90' : 'text-slate-500 dark:text-slate-400'
                  }`}
                >
                  {meta.hasFinalPeriod ? 'جميع الدروس المعتمدة' : meta.comprehensiveRange || 'جميع الدروس المعتمدة'}
                </div>
              </button>
            </div>
          )}
        </div>

        <div className="space-y-2.5">
          <label className="block text-xs font-extrabold text-slate-700 dark:text-slate-300">3. اختر مستوى صعوبة التحدي:</label>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {(
              [
                { key: 'easy', label: 'سهل', dotCls: 'bg-emerald-500' },
                { key: 'medium', label: 'متوسط', dotCls: 'bg-amber-500' },
                { key: 'hard', label: 'صعب', dotCls: 'bg-rose-500' },
                { key: 'mixed', label: 'متدرج / شامل', dotCls: '' },
              ] as const
            ).map((d) => (
              <button
                key={d.key}
                type="button"
                onClick={() => onSelectDifficulty(d.key)}
                className={`p-2.5 rounded-2xl border-2 text-xs font-extrabold transition inline-flex items-center justify-center gap-1.5 ${
                  challengeDifficulty === d.key
                    ? 'bg-indigo-600 text-white border-indigo-600'
                    : 'bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-indigo-400'
                }`}
              >
                {d.dotCls ? (
                  <span
                    className={`w-2.5 h-2.5 rounded-full shrink-0 ${challengeDifficulty === d.key ? 'bg-white' : d.dotCls}`}
                    aria-hidden="true"
                  />
                ) : (
                  <Zap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                )}
                <span>{d.label}</span>
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 pt-1">
          <div className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700 space-y-2.5">
            <div className="flex items-center justify-between">
              <label htmlFor="challenge-q-count-select" className="text-xs font-extrabold text-slate-800 dark:text-slate-200">
                عدد أسئلة التحدي
              </label>
              <span className="px-3 py-1 rounded-xl bg-indigo-600 text-white text-xs font-black">
                {challengeCount} أسئلة
              </span>
            </div>
            <select
              id="challenge-q-count-select"
              value={challengeCount}
              onChange={(e) => onChangeCount(parseInt(e.target.value, 10))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100"
            >
              <option value={6}>6 أسئلة (تحدٍ سريع)</option>
              <option value={10}>10 أسئلة (تحدٍ قياسي)</option>
              <option value={15}>15 سؤالاً (تحدٍ متقدم)</option>
              <option value={20}>20 سؤالاً (تحدٍ شامل)</option>
            </select>
          </div>

          <div className="bg-slate-50 dark:bg-slate-800/70 rounded-2xl p-4 border border-slate-200/80 dark:border-slate-700 space-y-2.5">
            <div className="flex items-center justify-between">
              <label className="inline-flex items-center gap-2 text-xs font-extrabold text-slate-800 dark:text-slate-200 cursor-pointer">
                <input
                  type="checkbox"
                  checked={challengeTimerEnabled}
                  onChange={(e) => onToggleTimerEnabled(e.target.checked)}
                  className="w-4 h-4 rounded accent-indigo-600"
                />
                <span>تفعيل المؤقت الزمني (اختياري)</span>
              </label>
              <span className="px-3 py-1 rounded-xl bg-slate-900 dark:bg-slate-700 text-white text-xs font-black inline-flex items-center gap-1">
                {challengeTimerEnabled ? (
                  `${challengeTimerMinutes} دقيقة`
                ) : (
                  <>
                    <span>مفتوح</span>
                    <InfinityIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  </>
                )}
              </span>
            </div>
            <select
              value={challengeTimerMinutes}
              disabled={!challengeTimerEnabled}
              onChange={(e) => onChangeTimerMinutes(parseInt(e.target.value, 10))}
              className="w-full rounded-xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 disabled:opacity-50"
            >
              <option value={5}>5 دقائق</option>
              <option value={10}>10 دقائق</option>
              <option value={15}>15 دقيقة</option>
              <option value={20}>20 دقيقة</option>
              <option value={30}>30 دقيقة</option>
            </select>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-slate-100 dark:border-slate-800">
          <div className="text-xs font-bold text-slate-500 dark:text-slate-400">
            {availableCount === 0 ? (
              <span className="text-amber-700 dark:text-amber-300">
                {!LESSONS_DATA.some((l) => l.subject === challengeSubject && l.questions.length > 0)
                  ? `لم تُضف أسئلة معتمدة لمادة ${meta.name} بعد؛ سيتاح التحدي تلقائياً فور اعتماد المحتوى.`
                  : 'لا توجد أسئلة مطابقة لمستوى الصعوبة المختار في هذا النطاق حالياً.'}
              </span>
            ) : typeof availableCount === 'number' ? (
              <span>
                يتم توليد أسئلة متجددة وغير مكررة من نفس المستوى المختار (المتاح المطابق: {availableCount} سؤال).
              </span>
            ) : (
              'يتم توليد أسئلة غير مكررة وتتجدد عند كل إعادة للاختبار.'
            )}
          </div>
          <button
            type="button"
            disabled={availableCount === 0}
            onClick={onStartChallenge}
            className="px-7 py-3.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 disabled:bg-slate-300 dark:disabled:bg-slate-700 disabled:cursor-not-allowed text-white font-black text-sm sm:text-base shadow-md transition flex items-center gap-2"
          >
            <Zap className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>ابدأ اختبار التحدي</span>
          </button>
        </div>
      </div>
    </section>
  );
};

interface ChallengeExamScreenProps {
  challengeSubject: SubjectKey;
  challengeQuestions: ShuffledQuestion[];
  challengeIndex: number;
  challengeAnswers: (number | null)[];
  challengeLocked: boolean[];
  challengePendingOption: number | null;
  challengeTimerEnabled: boolean;
  challengeSecondsLeft: number;
  showDifficultyBadge?: boolean;
  requireAnswerConfirmation?: boolean;
  onSelectPendingOption: (optIdx: number) => void;
  onConfirmAnswer: () => void;
  onNavigate: (delta: number) => void;
  onJumpTo: (idx: number) => void;
  onSubmitChallenge: () => void;
}

export const ChallengeExamScreen: React.FC<ChallengeExamScreenProps> = ({
  challengeSubject,
  challengeQuestions,
  challengeIndex,
  challengeAnswers,
  challengeLocked,
  challengePendingOption,
  challengeTimerEnabled,
  challengeSecondsLeft,
  showDifficultyBadge = true,
  requireAnswerConfirmation = true,
  onSelectPendingOption,
  onConfirmAnswer,
  onNavigate,
  onJumpTo,
  onSubmitChallenge,
}) => {
  const [reviewOpen, setReviewOpen] = useState(false);

  const total = challengeQuestions.length;
  const q = challengeQuestions[challengeIndex];
  if (!q) return null;

  const subjName = (SUBJECT_META[challengeSubject] || SUBJECT_META.biology).name;
  const lockedCount = challengeLocked.filter(Boolean).length;
  const pct = total > 0 ? Math.round((lockedCount / total) * 100) : 0;
  const isLocked = challengeLocked[challengeIndex];
  const canProceed = isLocked || !requireAnswerConfirmation;
  const selectedOpt = requireAnswerConfirmation
    ? isLocked
      ? challengeAnswers[challengeIndex]
      : challengePendingOption
    : (challengeAnswers[challengeIndex] ?? challengePendingOption);
  const letters = ['أ', 'ب', 'ج', 'د'];
  const diffMap = {
    easy: { label: 'سهل', dotCls: 'bg-emerald-500' },
    medium: { label: 'متوسط', dotCls: 'bg-amber-500' },
    hard: { label: 'صعب', dotCls: 'bg-rose-500' },
  };

  const m = Math.max(0, Math.floor(challengeSecondsLeft / 60));
  const s = Math.max(0, challengeSecondsLeft % 60);
  const timerNode = challengeTimerEnabled ? (
    `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
  ) : (
    <span className="inline-flex items-center gap-1">
      <span>مفتوح</span>
      <InfinityIcon className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
    </span>
  );

  return (
    <>
      <section className="space-y-5">
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-4 sm:px-6 shadow-sm space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-extrabold text-indigo-700 dark:text-indigo-400">اختبار التحدي • {subjName}</div>
              <div className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100">
                السؤال <span>{challengeIndex + 1}</span> من <span>{total}</span>
              </div>
            </div>

            <div className="flex items-center gap-2.5">
              <div className="px-3.5 py-2 rounded-2xl bg-slate-900 dark:bg-slate-800 text-white font-black text-xs sm:text-sm flex items-center gap-1.5 tabular-nums">
                <Timer className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{timerNode}</span>
              </div>
              <button
                type="button"
                onClick={() => setReviewOpen(true)}
                className="px-3.5 py-2 rounded-2xl bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 font-extrabold text-xs sm:text-sm transition"
              >
                مراجعة قبل التسليم
              </button>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
              <span>نسبة التقدم في الاختبار</span>
              <span>{pct}%</span>
            </div>
            <div className="w-full h-2.5 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
              <div
                className="h-full bg-gradient-to-l from-indigo-600 to-violet-600 transition-all duration-300"
                style={{ width: `${pct}%` }}
              ></div>
            </div>
          </div>
        </div>

        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-950 text-indigo-800 dark:text-indigo-200 text-xs font-black">
                {q.difficulty === 'hard' ? 'تحليل واستنتاج' : 'فهم وتطبيق'}
              </span>
              {showDifficultyBadge && (
                <span className="px-3 py-1 rounded-full bg-amber-100 dark:bg-amber-950 text-amber-800 dark:text-amber-200 text-xs font-black inline-flex items-center gap-1.5">
                  <span
                    className={`w-2 h-2 rounded-full shrink-0 ${(diffMap[q.difficulty] || diffMap.medium).dotCls}`}
                    aria-hidden="true"
                  />
                  <span>{(diffMap[q.difficulty] || diffMap.medium).label}</span>
                </span>
              )}
            </div>
            <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400">{q.lessonTitle}</span>
          </div>

          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100 leading-relaxed">{q.q}</h2>

          {q.subject === 'english' && (
            <EnglishQuestionAudio text={q.q} options={q.shuffledOptions} accent="indigo" />
          )}

          <QuestionMediaFigure question={q} />

          <div className="space-y-3">
            {q.shuffledOptions.map((optText, optIdx) => {
              let cls =
                'border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 hover:border-indigo-500 text-slate-800 dark:text-slate-100';
              if (selectedOpt === optIdx) {
                cls = isLocked
                  ? 'border-indigo-700 bg-indigo-50 dark:bg-indigo-950/60 text-indigo-950 dark:text-indigo-100 font-extrabold'
                  : 'border-indigo-600 bg-indigo-50/70 dark:bg-indigo-950/50 text-indigo-950 dark:text-indigo-100 font-extrabold';
              }
              return (
                <button
                  key={optIdx}
                  type="button"
                  disabled={requireAnswerConfirmation && isLocked}
                  onClick={() => onSelectPendingOption(optIdx)}
                  className={`w-full text-right p-4 rounded-2xl border-2 flex items-center gap-3 text-sm sm:text-base font-bold transition ${cls}`}
                >
                  <span className="w-8 h-8 rounded-xl bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 flex items-center justify-center text-xs font-black shrink-0">
                    {letters[optIdx]}
                  </span>
                  <span className="flex-1">{optText}</span>
                </button>
              );
            })}
          </div>

          {requireAnswerConfirmation && (
            <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
              <div className="text-xs font-bold text-slate-500 dark:text-slate-400 flex items-center gap-1.5">
                {isLocked ? (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                    <span>تم اعتماد إجابتك لهذا السؤال.</span>
                  </>
                ) : (
                  <span>اختر أحد الخيارات ثم اضغط «اعتماد الإجابة».</span>
                )}
              </div>
              <button
                type="button"
                disabled={isLocked}
                onClick={onConfirmAnswer}
                className={`px-6 py-3 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-sm shadow-xs transition inline-flex items-center gap-1.5 ${
                  isLocked ? 'opacity-50' : ''
                }`}
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>اعتماد الإجابة</span>
              </button>
            </div>
          )}

          {requireAnswerConfirmation && !isLocked && challengeIndex < total - 1 && (
            <div className="text-xs font-bold text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/50 border border-amber-200/80 dark:border-amber-800 px-3.5 py-2 rounded-xl flex items-center gap-2">
              <Lock className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>يجب اختيار واعتماد إجابة السؤال الحالي للانتقال إلى السؤال التالي.</span>
            </div>
          )}

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800">
            <button
              type="button"
              disabled={challengeIndex === 0}
              onClick={() => onNavigate(-1)}
              className="px-5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-bold text-sm transition disabled:opacity-40"
            >
              → السابق
            </button>
            <button
              type="button"
              aria-disabled={!canProceed}
              onClick={() => (challengeIndex === total - 1 && canProceed ? setReviewOpen(true) : onNavigate(1))}
              className={`px-6 py-2.5 rounded-2xl font-bold text-sm transition inline-flex items-center gap-1.5 ${
                canProceed
                  ? 'bg-indigo-600 hover:bg-indigo-700 text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-500 cursor-not-allowed'
              }`}
            >
              {challengeIndex === total - 1 ? (
                <>
                  <span>مراجعة وتسليم التحدي</span>
                  <Flag className="w-4 h-4 shrink-0" aria-hidden="true" />
                </>
              ) : (
                <span>التالي ←</span>
              )}
            </button>
          </div>
        </div>
      </section>

      {reviewOpen && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-xs flex items-center justify-center p-4 no-print"
          onClick={(e) => {
            if (e.target === e.currentTarget) setReviewOpen(false);
          }}
        >
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl w-full max-w-2xl overflow-hidden flex flex-col max-h-[88vh]">
            <div className="bg-gradient-to-l from-indigo-700 to-violet-700 text-white px-5 py-4 flex items-center justify-between gap-3">
              <div>
                <div className="font-black text-sm sm:text-base">مراجعة الإجابات قبل التسليم</div>
                <div className="text-[11px] text-indigo-100 font-semibold">تحقق من إجاباتك ثم اعتمد التسليم النهائي</div>
              </div>
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                aria-label="إغلاق"
                className="w-9 h-9 rounded-xl bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
              >
                <X className="w-4 h-4" aria-hidden="true" />
              </button>
            </div>

            <div className="p-5 overflow-y-auto space-y-2.5 flex-1">
              {challengeQuestions.map((rq, idx) => {
                const answered = challengeLocked[idx];
                const ansIdx = challengeAnswers[idx];
                return (
                  <div key={rq.id + idx} className="p-3.5 rounded-2xl border border-slate-200 dark:border-slate-800 flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
                        س{idx + 1}: {rq.q}
                      </div>
                      <div className={`text-[11px] font-bold ${answered ? 'text-emerald-700 dark:text-emerald-400' : 'text-amber-700 dark:text-amber-400'}`}>
                        {answered && ansIdx !== null ? `مُجاب: ${rq.shuffledOptions[ansIdx]}` : 'لم تُعتمد إجابة بعد'}
                      </div>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setReviewOpen(false);
                        onJumpTo(idx);
                      }}
                      className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-xs font-extrabold text-slate-800 dark:text-slate-100 shrink-0"
                    >
                      انتقال
                    </button>
                  </div>
                );
              })}
            </div>

            <div className="p-4 bg-slate-50 dark:bg-slate-800/70 border-t border-slate-200 dark:border-slate-800 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setReviewOpen(false)}
                className="px-4 py-2.5 rounded-2xl bg-white dark:bg-slate-900 hover:bg-slate-100 dark:hover:bg-slate-800 border border-slate-300 dark:border-slate-700 text-slate-800 dark:text-slate-100 font-extrabold text-xs sm:text-sm transition"
              >
                متابعة المراجعة
              </button>
              <button
                type="button"
                onClick={() => {
                  setReviewOpen(false);
                  onSubmitChallenge();
                }}
                className="px-6 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-black text-xs sm:text-sm transition inline-flex items-center gap-1.5"
              >
                <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>تأكيد التسليم وعرض النتيجة</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};

interface ChallengeResultsScreenProps {
  challengeQuestions: ShuffledQuestion[];
  challengeAnswers: (number | null)[];
  challengeSecondsElapsed: number;
  onRestart: () => void;
  onGoToSubjectsHub: () => void;
}

export const ChallengeResultsScreen: React.FC<ChallengeResultsScreenProps> = ({
  challengeQuestions,
  challengeAnswers,
  challengeSecondsElapsed,
  onRestart,
  onGoToSubjectsHub,
}) => {
  const total = challengeQuestions.length;
  let correct = 0;
  challengeQuestions.forEach((q, idx) => {
    if (challengeAnswers[idx] === q.shuffledAnswerIndex) correct++;
  });
  const wrong = total - correct;
  const score100 = total > 0 ? Math.round((correct / total) * 100) : 0;

  const mins = Math.floor(challengeSecondsElapsed / 60);
  const secs = challengeSecondsElapsed % 60;
  const timeSpent = `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;

  let evalText = 'تقدير ممتاز ومتفوق! أداء بطولي في التحدي';
  if (score100 < 60) evalText = 'بداية جيدة، راجع الشروحات وحاول مجدداً لرفع مستواك';
  else if (score100 < 85) evalText = 'مستوى جيد جداً! خطوة واحدة تفصلك عن القمة';

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-8 shadow-sm space-y-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div>
            <div className="text-xs font-black text-indigo-700 dark:text-indigo-400 mb-1">تقرير اختبار التحدي • مراجعاتي | Mraj3aty</div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">النتيجة والتقييم النهائي</h1>
            <p className="text-sm font-extrabold text-violet-700 dark:text-violet-400 mt-1 flex items-center gap-1.5">
              <Trophy className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{evalText}</span>
            </p>
          </div>
          <div className="text-left">
            <div className="text-4xl font-black text-indigo-600 dark:text-indigo-400 tabular-nums">{score100} / 100</div>
            <div className="text-xs font-extrabold text-slate-500 dark:text-slate-400 mt-0.5 tabular-nums">النسبة المئوية: {score100}%</div>
          </div>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3.5">
          <div className="p-4 rounded-2xl bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/80 dark:border-emerald-800 space-y-1">
            <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">الإجابات الصحيحة</div>
            <div className="text-xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">{correct}</div>
          </div>
          <div className="p-4 rounded-2xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200/80 dark:border-rose-800 space-y-1">
            <div className="text-xs font-extrabold text-rose-800 dark:text-rose-300">الإجابات الخاطئة</div>
            <div className="text-xl font-black text-rose-700 dark:text-rose-400 tabular-nums">{wrong}</div>
          </div>
          <div className="p-4 rounded-2xl bg-indigo-50 dark:bg-indigo-950/50 border border-indigo-200/80 dark:border-indigo-800 space-y-1">
            <div className="text-xs font-extrabold text-indigo-800 dark:text-indigo-300">النسبة المئوية</div>
            <div className="text-xl font-black text-indigo-700 dark:text-indigo-400 tabular-nums">{score100}%</div>
          </div>
          <div className="p-4 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 space-y-1">
            <div className="text-xs font-extrabold text-slate-700 dark:text-slate-300">الوقت المستغرق</div>
            <div className="text-xl font-black text-slate-800 dark:text-slate-100 tabular-nums">{timeSpent}</div>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
          <button
            type="button"
            onClick={onRestart}
            className="px-5 py-2.5 rounded-2xl bg-indigo-600 hover:bg-indigo-700 text-white font-bold text-sm transition inline-flex items-center gap-2"
          >
            <RefreshCw className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>إعادة التحدي</span>
          </button>
          <button
            type="button"
            onClick={onGoToSubjectsHub}
            className="px-5 py-2.5 rounded-2xl bg-slate-900 dark:bg-slate-800 hover:bg-slate-800 dark:hover:bg-slate-700 text-white font-bold text-sm transition"
          >
            العودة للمواد
          </button>
        </div>
      </div>

      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm space-y-4">
        <h2 className="text-lg font-black text-slate-900 dark:text-slate-100">التصحيح وشرح سبب الإجابة الصحيحة</h2>
        <div className="space-y-4">
          {challengeQuestions.map((q, idx) => {
            const ans = challengeAnswers[idx];
            const isRight = ans === q.shuffledAnswerIndex;
            return (
              <div
                key={q.id + idx}
                className={`p-5 rounded-2xl border-2 space-y-2 ${
                  isRight
                    ? 'border-emerald-200 dark:border-emerald-800 bg-emerald-50/30 dark:bg-emerald-950/30'
                    : 'border-rose-200 dark:border-rose-800 bg-rose-50/30 dark:bg-rose-950/30'
                }`}
              >
                <div className="flex items-center justify-between text-xs font-black text-slate-700 dark:text-slate-300">
                  <span>
                    السؤال {idx + 1} • {q.lessonTitle}
                  </span>
                  <span className={`inline-flex items-center gap-1 ${isRight ? 'text-emerald-700 dark:text-emerald-400' : 'text-rose-700 dark:text-rose-400'}`}>
                    {isRight ? (
                      <>
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>صحيح</span>
                      </>
                    ) : (
                      <>
                        <XCircle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>خطأ</span>
                      </>
                    )}
                  </span>
                </div>
                <div className="font-black text-sm sm:text-base text-slate-900 dark:text-slate-100">{q.q}</div>
                <QuestionMediaFigure question={q} compact />
                <div className="text-xs font-bold text-slate-700 dark:text-slate-300">
                  إجابتك: {ans !== null ? q.shuffledOptions[ans] : 'لم تُجب'}
                </div>
                <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-400">
                  الإجابة الصحيحة: {q.shuffledOptions[q.shuffledAnswerIndex]}
                </div>
                <div className="text-xs text-slate-600 dark:text-slate-300 bg-white dark:bg-slate-900 p-3 rounded-xl border border-slate-200 dark:border-slate-800">{q.explanation}</div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
