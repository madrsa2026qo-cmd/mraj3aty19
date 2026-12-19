import React from 'react';
import {
  Activity,
  ArrowLeft,
  Award,
  BookOpen,
  Bot,
  Check,
  Flame,
  GraduationCap,
  Minus,
  Sun,
  TrendingDown,
  TrendingUp,
  Trophy,
  Zap,
} from 'lucide-react';
import { CurriculumRecord, PerformanceDashboardSnapshot, SubjectKey } from '../types';
import { computePerformanceDashboardSnapshot, DEFAULT_PERFORMANCE_GOALS } from '../utils/performanceEngine';
import { SubjectIcon } from './SubjectIcon';

interface SubjectsHubProps {
  dailyStreak: number;
  dailySolvedToday: boolean;
  achievementsUnlockedCount: number;
  achievementsTotalCount: number;
  selectedCurriculum?: CurriculumRecord | null;
  performanceSnapshot?: PerformanceDashboardSnapshot;
  performanceLoading?: boolean;
  onOpenAssistant: () => void;
  onOpenDailyModal: () => void;
  onOpenChallengeHub: () => void;
  onOpenAchievements: () => void;
  onOpenPerformance?: () => void;
  onOpenSubject: (subject: SubjectKey) => void;
}

export const SubjectsHub: React.FC<SubjectsHubProps> = ({
  dailyStreak,
  dailySolvedToday,
  achievementsUnlockedCount,
  achievementsTotalCount,
  selectedCurriculum,
  performanceSnapshot: performanceSnapshotProp,
  performanceLoading = false,
  onOpenAssistant,
  onOpenDailyModal,
  onOpenChallengeHub,
  onOpenAchievements,
  onOpenPerformance = () => {},
  onOpenSubject,
}) => {
  const shortStage = selectedCurriculum?.shortLabel || 'أولى ثانوي 1-1';
  const performanceSnapshot =
    performanceSnapshotProp ??
    computePerformanceDashboardSnapshot({
      rollupsByDate: {},
      recentAttempts: [],
      goals: DEFAULT_PERFORMANCE_GOALS,
    });

  return (
    <section className="space-y-6">
      {/* الترويسة التعريفية */}
      <div className="bg-gradient-to-l from-emerald-700 via-teal-700 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-lg">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/15 text-xs font-bold mb-3">
          <GraduationCap className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
          <span>المنهج العام الموحّد · المرحلة الثانوية</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-black mb-2 flex flex-wrap items-center gap-2.5">
          <span>مراجعاتي</span>
          <span className="text-emerald-200/60">|</span>
          <span className="text-emerald-200 tracking-wide" dir="ltr">
            Mraj3aty
          </span>
          <span className="px-3 py-1 rounded-xl bg-white text-emerald-900 text-xs sm:text-sm font-black shadow-xs">
            {shortStage}
          </span>
        </h1>
        <p className="text-emerald-100 text-sm sm:text-base max-w-3xl leading-relaxed font-semibold">
          منصتك الذكية للمراجعة والاختبارات للصف الأول الثانوي (الفصل الدراسي الأول)، طوّر مستواك، اختبر معرفتك، واجمع الإنجازات والأوسمة في رحلتك نحو التفوق.
        </p>
        <div className="mt-4 pt-3 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold text-emerald-50">
          <span>إعداد الطلاب: نبراس قاسم-YE - عبدالغفار نضال-PS - إبراهيم محسن-YE</span>
          <span className="text-emerald-200">الصف الأول الثانوي · الفصل الدراسي الأول</span>
        </div>
      </div>

      {/* بطاقات الأدوات السريعة */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div
          onClick={onOpenAssistant}
          className="card-hover cursor-pointer h-40 rounded-3xl bg-gradient-to-br from-emerald-600 via-teal-700 to-emerald-800 text-white p-4 shadow-md flex flex-col justify-between relative"
        >
          <div className="flex items-center justify-between">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center relative">
              <Bot className="w-6 h-6" aria-hidden="true" />
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-300 border-2 border-emerald-700 absolute -top-0.5 -right-0.5"></span>
            </div>
            <span className="px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-extrabold">ذكاء اصطناعي</span>
          </div>

          <div className="space-y-0.5">
            <div className="font-black text-sm leading-snug">المساعد الذكي</div>
            <div className="text-[11px] text-emerald-100 font-semibold leading-tight">
              يشرح الدروس، يختبرك، ويجيبك فوراً
            </div>
          </div>
        </div>

        <div
          onClick={onOpenDailyModal}
          className="card-hover cursor-pointer h-40 rounded-3xl bg-gradient-to-br from-amber-500 via-orange-500 to-rose-600 text-white p-4 shadow-md flex flex-col justify-between relative"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
              <Sun className="w-6 h-6" aria-hidden="true" />
            </div>
            <div className="flex items-center gap-1.5">
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-white text-orange-700 text-[11px] font-black shadow-xs">
                <Flame className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{dailyStreak}</span> يوم
              </span>
            </div>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-black text-sm leading-snug">سؤال اليوم</span>
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold">
                <span>{dailySolvedToday ? 'مكتمل' : 'متاح'}</span>
                {dailySolvedToday && <Check className="w-3 h-3 shrink-0" aria-hidden="true" />}
              </span>
            </div>
            <div className="text-[11px] text-amber-50 font-semibold leading-tight">
              {dailySolvedToday ? 'أحسنت! تم حل سؤال اليوم بنجاح' : 'يتجدد كل 24 ساعة • احفظ سلسلتك'}
            </div>
          </div>
        </div>

        <div
          onClick={onOpenChallengeHub}
          className="card-hover cursor-pointer h-40 rounded-3xl bg-gradient-to-br from-indigo-600 via-violet-600 to-purple-800 text-white p-4 shadow-md flex flex-col justify-between relative"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
              <Trophy className="w-6 h-6" aria-hidden="true" />
            </div>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white/15 text-[10px] font-black">
              <span>تحدٍ ومنافسة</span>
              <Zap className="w-3 h-3 shrink-0" aria-hidden="true" />
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-black text-sm leading-snug">اختبار التحدي</span>
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold">من 100</span>
            </div>
            <div className="text-[11px] text-indigo-100 font-semibold leading-tight">
              أسئلة تحليلية متنوعة • فترات ومستويات
            </div>
          </div>
        </div>

        <div
          onClick={onOpenAchievements}
          className="card-hover cursor-pointer h-40 rounded-3xl bg-gradient-to-br from-amber-600 via-yellow-600 to-amber-800 text-white p-4 shadow-md flex flex-col justify-between relative"
        >
          <div className="flex items-center justify-between gap-2">
            <div className="w-11 h-11 rounded-2xl bg-white/15 flex items-center justify-center">
              <Award className="w-6 h-6" aria-hidden="true" />
            </div>
            <span className="px-2.5 py-0.5 rounded-full bg-white text-amber-900 text-[11px] font-black shadow-xs">
              {achievementsUnlockedCount} / {achievementsTotalCount} مفتوح
            </span>
          </div>

          <div className="space-y-1">
            <div className="flex items-center justify-between gap-2">
              <span className="font-black text-sm leading-snug">إنجازاتي</span>
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-[10px] font-extrabold">حسب المادة</span>
            </div>
            <div className="text-[11px] text-amber-50 font-semibold leading-tight">
              أوسمة برونزية وفضية وذهبية وأسطورية
            </div>
          </div>
        </div>
      </div>

      {/* بطاقة متابعة الأداء الدراسي — أدائي */}
      <div
        role="button"
        tabIndex={0}
        onClick={onOpenPerformance}
        onKeyDown={(e) => {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            onOpenPerformance();
          }
        }}
        className="card-hover cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-teal-500/40 dark:border-teal-500/30 hover:border-teal-500 p-5 sm:p-6 shadow-sm transition space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-11 h-11 rounded-2xl bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 flex items-center justify-center shrink-0">
              <Activity className="w-6 h-6" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100">أدائي</h2>
                <span className="px-2.5 py-0.5 rounded-full bg-teal-50 dark:bg-teal-950/70 text-teal-800 dark:text-teal-300 text-[11px] font-extrabold">
                  تحليل يومي وأسبوعي
                </span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold truncate">
                متابعة مستواك الدراسي وأهدافك الشخصية في جميع المواد
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 text-xs font-extrabold">
            <span
              className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl border tabular-nums ${
                performanceLoading && !performanceSnapshot.hasAnyData
                  ? 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
                  : performanceSnapshot.homeTrend.direction === 'up'
                    ? 'bg-emerald-50 dark:bg-emerald-950/60 border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300'
                    : performanceSnapshot.homeTrend.direction === 'down'
                      ? 'bg-rose-50 dark:bg-rose-950/60 border-rose-200 dark:border-rose-800 text-rose-700 dark:text-rose-300'
                      : 'bg-slate-50 dark:bg-slate-800/70 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300'
              }`}
            >
              {performanceLoading && !performanceSnapshot.hasAnyData ? (
                <Minus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : performanceSnapshot.homeTrend.direction === 'up' ? (
                <TrendingUp className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : performanceSnapshot.homeTrend.direction === 'down' ? (
                <TrendingDown className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              ) : (
                <Minus className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              )}
              <span>
                {performanceLoading && !performanceSnapshot.hasAnyData
                  ? 'جارٍ المزامنة مع السحابة...'
                  : performanceSnapshot.homeTrend.label}
              </span>
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 flex items-center justify-between">
            <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300">الأسئلة المحلولة اليوم</span>
            <span className="text-lg font-black text-slate-900 dark:text-white tabular-nums">
              {performanceLoading && !performanceSnapshot.hasAnyData
                ? '…'
                : performanceSnapshot.today.answeredQuestions}
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800 flex items-center justify-between">
            <span className="text-xs font-extrabold text-emerald-800 dark:text-emerald-300">نسبة الدقة اليوم</span>
            <span className="text-lg font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
              {performanceLoading && !performanceSnapshot.hasAnyData
                ? '…'
                : performanceSnapshot.today.answeredQuestions > 0
                  ? `${performanceSnapshot.today.accuracyPercent}%`
                  : '—'}
            </span>
          </div>
          <div className="p-3.5 rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-200/80 dark:border-indigo-800 flex items-center justify-between">
            <span className="text-xs font-extrabold text-indigo-800 dark:text-indigo-300">الاختبارات المكتملة اليوم</span>
            <span className="text-lg font-black text-indigo-700 dark:text-indigo-400 tabular-nums">
              {performanceLoading && !performanceSnapshot.hasAnyData
                ? '…'
                : performanceSnapshot.today.completedExams}
            </span>
          </div>
        </div>

        <div className="flex items-center justify-between pt-2 border-t border-slate-100 dark:border-slate-800 text-xs sm:text-sm font-extrabold text-teal-700 dark:text-teal-400">
          <span>فتح لوحة «أدائي» والتحليل التفصيلي</span>
          <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
        </div>
      </div>

      {/* ترويسة قائمة المواد */}
      <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
        <div>
          <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100 flex flex-wrap items-center gap-2.5">
            <BookOpen className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>مواد أولى ثانوي 1-1</span>
            <span className="text-xs sm:text-sm font-extrabold px-2.5 py-0.5 rounded-lg bg-emerald-100 dark:bg-emerald-950/70 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70">
              الفصل الدراسي الأول
            </span>
          </h2>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 font-semibold mt-0.5">
            الصف الأول الثانوي · اختر المادة الدراسية لبدء المراجعة والاختبار
          </p>
        </div>
        <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400">
          8 مواد دراسية معتمدة
        </span>
      </div>

      {/* شبكة المواد */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        <div
          onClick={() => onOpenSubject('biology')}
          className="card-hover cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-emerald-500/40 dark:border-emerald-500/30 hover:border-emerald-500 p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                <SubjectIcon subject="biology" className="w-6 h-6" />
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 text-xs font-extrabold">
                23 درساً · 3 فترات مستقلة
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-slate-100">الأحياء 1</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              استكشف أسرار الحياة وتنوع الكائنات من الخلية المجهرية إلى الممالك الحيوية؛ يشمل دراسة خصائص المخلوقات الحية، التصنيف الحديث، البكتيريا والفيروسات، الطلائعيات والفطريات، وعالم اللافقاريات وتنوع المفصليات.
            </p>
            <div className="text-xs font-bold text-emerald-700 dark:text-emerald-400 pt-0.5">
              الفترة الأولى (د 1–11) · الفترة الثانية (د 12–21) · النهائي (د 1–23)
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-sm font-extrabold text-emerald-700 dark:text-emerald-400">
            <span>دخول قسم الأحياء</span>
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </div>
        </div>

        <div
          onClick={() => onOpenSubject('kifayat')}
          className="card-hover cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-sky-500/40 dark:border-sky-500/30 hover:border-sky-500 p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="w-12 h-12 rounded-2xl bg-sky-100 dark:bg-sky-950 text-sky-700 dark:text-sky-300 flex items-center justify-center">
                <SubjectIcon subject="kifayat" className="w-6 h-6" />
              </span>
              <span className="px-3 py-1 rounded-full bg-sky-50 dark:bg-sky-950/60 text-sky-700 dark:text-sky-300 text-xs font-extrabold">
                3 فترات · نحو وإملاء وقراءة
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-slate-100">الكفايات اللغوية 1-1</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              أتقن مهارات اللغة العربية الأساسية نحواً وإملاءً وقراءةً وتواصلاً كتابياً؛ يغطي الجملة العربية والنواسخ، قواعد الهمزات والألف المتطرفة والترقيم، واستراتيجيات القراءة المتعمقة وبناء النصوص.
            </p>
            <div className="text-xs font-bold text-sky-700 dark:text-sky-400 pt-0.5">
              الفترة الأولى (1–5) · الفترة الثانية (6–14) · النهائي الشامل
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-sm font-extrabold text-sky-700 dark:text-sky-400">
            <span>دخول قسم الكفايات اللغوية 1-1</span>
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </div>
        </div>

        <div
          onClick={() => onOpenSubject('chemistry')}
          className="card-hover cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-violet-500/40 dark:border-violet-500/30 hover:border-violet-500 p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="w-12 h-12 rounded-2xl bg-violet-100 dark:bg-violet-950 text-violet-700 dark:text-violet-300 flex items-center justify-center">
                <SubjectIcon subject="chemistry" className="w-6 h-6" />
              </span>
              <span className="px-3 py-1 rounded-full bg-violet-50 dark:bg-violet-950/60 text-violet-800 dark:text-violet-300 text-xs font-extrabold">
                مفاهيم وحسابات كيميائية
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-slate-100">الكيمياء 1</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              افهم بنية المادة وتفاعلاتها بأسلوب مبسط ومتدرج؛ يتناول خصائص المادة وتغيراتها، تركيب الذرة والنظائر والتوزيع الإلكتروني، أساسيات التفاعلات والمعادلات الكيميائية، وحسابات المول والكتلة المولية.
            </p>
            <div className="text-xs font-bold text-violet-700 dark:text-violet-400 pt-0.5">
              المادة والذرة · التوزيع الإلكتروني · التفاعلات وحسابات المول
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-sm font-extrabold text-violet-700 dark:text-violet-400">
            <span>دخول قسم الكيمياء 1</span>
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </div>
        </div>

        <div
          onClick={() => onOpenSubject('english')}
          className="card-hover cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-rose-500/40 dark:border-rose-500/30 hover:border-rose-500 p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="w-12 h-12 rounded-2xl bg-rose-100 dark:bg-rose-950 text-rose-700 dark:text-rose-300 flex items-center justify-center">
                <SubjectIcon subject="english" englishClassName="w-7 h-7" />
              </span>
              <span className="px-3 py-1 rounded-full bg-rose-50 dark:bg-rose-950/60 text-rose-800 dark:text-rose-300 text-xs font-extrabold">
                6 وحدات · قواعد ومفردات
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-slate-100">اللغة الإنجليزية (Mega Goal 1)</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              طوّر طلاقتك في القواعد والمفردات الإنجليزية عبر وحدات المنهج المتكاملة؛ يركز على الأزمنة الأساسية، الأسئلة الذيلية والتوافق اللغوي، صيغ المستقبل والعادات، وبناء جمل صحيحة في مواقف الحياة اليومية.
            </p>
            <div className="text-xs font-bold text-rose-700 dark:text-rose-400 pt-0.5" dir="ltr">
              Grammar &amp; Tenses · Tag Questions · Vocabulary &amp; Usage
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-sm font-extrabold text-rose-700 dark:text-rose-400">
            <span>دخول قسم اللغة الإنجليزية</span>
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </div>
        </div>

        <div
          onClick={() => onOpenSubject('critical_thinking')}
          className="card-hover cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-teal-500/40 dark:border-teal-500/30 hover:border-teal-500 p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="w-12 h-12 rounded-2xl bg-teal-100 dark:bg-teal-950 text-teal-700 dark:text-teal-300 flex items-center justify-center">
                <SubjectIcon subject="critical_thinking" className="w-6 h-6" />
              </span>
              <span className="px-3 py-1 rounded-full bg-teal-50 dark:bg-teal-950/60 text-teal-800 dark:text-teal-300 text-xs font-extrabold">
                16 درساً · الفترة الشاملة والتحديد الحر
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-slate-100">التفكير الناقد</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              نمِّ مهاراتك في حل المشكلات واتخاذ القرار، والعمل الجماعي والحوار والحجاج والمناظرة، والتفكير الإبداعي والعلمي ومواجهة الفكر الضال، إلى جانب وجاهة الشواهد وكشف المغالطات المنطقية الصورية وغير الصورية والمنهج الرياضي والتجريبي والذكاء الاصطناعي والحقيقة العلمية.
            </p>
            <div className="text-xs font-bold text-teal-700 dark:text-teal-400 pt-0.5">
              الفترة الشاملة (كامل المنهج تلقائياً: الوحدتان الأولى والثانية) · التحديد الحر للدروس
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-sm font-extrabold text-teal-700 dark:text-teal-400">
            <span>دخول قسم التفكير الناقد</span>
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </div>
        </div>

        <div
          onClick={() => onOpenSubject('quran')}
          className="card-hover cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-amber-500/40 dark:border-amber-500/30 hover:border-amber-500 p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="w-12 h-12 rounded-2xl bg-amber-100 dark:bg-amber-950 text-amber-700 dark:text-amber-300 flex items-center justify-center">
                <SubjectIcon subject="quran" className="w-6 h-6" />
              </span>
              <span className="px-3 py-1 rounded-full bg-amber-50 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 text-xs font-extrabold">
                25 درساً · 10 وحدات · تقويم مستمر
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-slate-100">القرآن الكريم وتفسيره</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              تعلّم أصول التفسير وضوابطه ومفاهيم التجويد وتفسير السور المقررة من الفاتحة ويونس وهود ويوسف والرعد وإبراهيم والحجر والنحل والإسراء؛ عبر 25 درساً معتمداً في بنك أسئلة شامل بلا فترات دراسية.
            </p>
            <div className="text-xs font-bold text-amber-700 dark:text-amber-400 pt-0.5">
              تقويم مستمر · اختبار شامل للمنهج كاملاً (25 درساً / بدون فترات)
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-sm font-extrabold text-amber-700 dark:text-amber-400">
            <span>دخول قسم القرآن الكريم وتفسيره</span>
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </div>
        </div>

        <div
          onClick={() => onOpenSubject('digital_tech')}
          className="card-hover cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-cyan-500/40 dark:border-cyan-500/30 hover:border-cyan-500 p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="w-12 h-12 rounded-2xl bg-cyan-100 dark:bg-cyan-950 text-cyan-700 dark:text-cyan-300 flex items-center justify-center">
                <SubjectIcon subject="digital_tech" className="w-6 h-6" />
              </span>
              <span className="px-3 py-1 rounded-full bg-cyan-50 dark:bg-cyan-950/60 text-cyan-800 dark:text-cyan-300 text-xs font-extrabold">
                11 درساً · فترتان (2–5، 6–12)
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-slate-100">التقنية الرقمية 1</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              تعلّم تمثيل البيانات وبنية الحاسب وأنظمة التشغيل والشبكات والتخزين السحابي والخرائط الذهنية وأنظمة المراقبة والتحكم والذكاء الاصطناعي والتقنيات الناشئة والصحة والبيئة؛ عبر 11 درساً بنظام التقويم المستمر دون اختبار نهائي.
            </p>
            <div className="text-xs font-bold text-cyan-700 dark:text-cyan-400 pt-0.5">
              الفترة الأولى (د 2–5) · الفترة الثانية (د 6–12) · تحديد حر (بدون اختبار نهائي)
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-sm font-extrabold text-cyan-700 dark:text-cyan-400">
            <span>دخول قسم التقنية الرقمية 1</span>
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </div>
        </div>

        <div
          onClick={() => onOpenSubject('math')}
          className="card-hover cursor-pointer bg-white dark:bg-slate-900 rounded-3xl border-2 border-indigo-500/40 dark:border-indigo-500/30 hover:border-indigo-500 p-6 flex flex-col justify-between gap-4"
        >
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-2">
              <span className="w-12 h-12 rounded-2xl bg-indigo-100 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 flex items-center justify-center">
                <SubjectIcon subject="math" className="w-6 h-6" />
              </span>
              <span className="px-3 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-indigo-800 dark:text-indigo-300 text-xs font-extrabold">
                27 درساً · 4 فصول · 100 شكل هندسي
              </span>
            </div>
            <h2 className="text-xl font-black text-slate-900 dark:text-slate-100">الرياضيات 1-1</h2>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              أتقن التبرير والبرهان، التوازي والتعامد، المثلثات المتطابقة، والعلاقات في المثلث عبر 27 درساً معتمداً مع 100 شكل هندسي مستخرج بدقة ومرتبط مباشرة بالأسئلة.
            </p>
            <div className="text-xs font-bold text-indigo-700 dark:text-indigo-400 pt-0.5">
              الفترة الأولى (ص 12–73) · الفترة الثانية (ص 86–262) · النهائي (ص 12–262)
            </div>
          </div>
          <div className="flex items-center justify-between pt-3 border-t border-slate-100 dark:border-slate-800 text-sm font-extrabold text-indigo-700 dark:text-indigo-400">
            <span>دخول قسم الرياضيات 1-1</span>
            <ArrowLeft className="w-4 h-4 shrink-0" aria-hidden="true" />
          </div>
        </div>
      </div>
    </section>
  );
};
