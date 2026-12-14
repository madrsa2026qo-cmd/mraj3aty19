import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  CheckCircle2,
  Clock,
  GraduationCap,
  Lock,
  LogIn,
  Sparkles,
  Target,
} from 'lucide-react';
import { CurriculumRecord, CurriculumSelectionState, SchoolRecord } from '../types';
import { CurriculumSelector } from './CurriculumSelector';

/**
 * مفتاح تفعيل أو إيقاف بوابة الترحيب واختيار الصفوف في المرحلة الثانوية.
 * لتأجيل هذه الإضافة أو إزالتها لاحقاً: غيّر القيمة إلى false ليفتح الموقع مباشرة على صفحة المواد.
 */
export const ENABLE_GRADE_PORTAL = true;

interface SecondaryGradeOption {
  id: string;
  label: string;
  shortNum: string;
  unlocked: boolean;
  subtitle?: string;
}

const SECONDARY_GRADES: SecondaryGradeOption[] = [
  {
    id: 'sec-1',
    label: 'الصف الأول الثانوي',
    shortNum: '١',
    unlocked: true,
    subtitle: 'الفصل الدراسي الأول (1-1) متاح · 7 مواد رئيسية',
  },
  { id: 'sec-2', label: 'الصف الثاني الثانوي', shortNum: '٢', unlocked: false },
  { id: 'sec-3', label: 'الصف الثالث الثانوي', shortNum: '٣', unlocked: false },
];

interface PortalWelcomeScreenProps {
  selectedSchool?: SchoolRecord | null;
  isAuthenticated?: boolean;
  onSignIn: () => void;
  onStart: () => void;
}

export const PortalWelcomeScreen: React.FC<PortalWelcomeScreenProps> = ({
  selectedSchool,
  isAuthenticated = false,
  onSignIn,
  onStart,
}) => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.3 }}
      className="space-y-6"
    >
      {/* البطاقة الترحيبية الرئيسية */}
      <div className="relative overflow-hidden rounded-3xl bg-gradient-to-bl from-emerald-800 via-teal-800 to-slate-900 text-white p-7 sm:p-11 lg:p-14 shadow-xl border border-emerald-700/40">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-24 -left-24 w-72 h-72 rounded-full bg-emerald-400/15 blur-3xl"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -bottom-28 -right-20 w-80 h-80 rounded-full bg-teal-300/10 blur-3xl"
        />

        <div className="relative max-w-3xl space-y-6">
          <div className="flex items-center gap-2.5 text-emerald-100/95 text-xs sm:text-sm font-bold">
            <GraduationCap className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-300 shrink-0" />
            <span>
              {selectedSchool
                ? `${selectedSchool.name} · ${selectedSchool.identitySubtitle}`
                : 'منصة تعليمية للمرحلة الثانوية · المملكة العربية السعودية'}
            </span>
          </div>

          <div className="space-y-3">
            <h1 className="text-3xl sm:text-5xl font-black tracking-tight leading-tight flex flex-wrap items-baseline gap-x-3 gap-y-1">
              <span>مراجعاتي</span>
              <span className="text-emerald-300/60 font-bold">|</span>
              <span className="text-emerald-300 tracking-wide text-2xl sm:text-4xl" dir="ltr">
                Mraj3aty
              </span>
            </h1>
            <p className="text-base sm:text-lg text-emerald-50/90 leading-relaxed font-semibold max-w-2xl">
              منصتك التعليمية المخصصة لطلاب المرحلة الثانوية للمراجعة والاستعداد للاختبارات؛ تدرّب على بنوك أسئلة متدرجة، اختبر مستواك بتحديات ذكية، وتابع تقدمك خطوة بخطوة.
            </p>
          </div>

          <div className="pt-2 flex flex-wrap items-center gap-4">
            <button
              type="button"
              onClick={isAuthenticated ? onStart : onSignIn}
              className="group inline-flex items-center justify-center gap-3 px-8 py-4 rounded-2xl bg-white hover:bg-emerald-50 text-emerald-950 font-black text-base sm:text-lg shadow-lg transition-all cursor-pointer whitespace-nowrap focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
            >
              {!isAuthenticated && <LogIn className="w-5 h-5 text-emerald-700 shrink-0" />}
              <span>{isAuthenticated ? 'ابدأ المراجعة الآن' : 'سجّل الدخول وابدأ الآن'}</span>
              <ArrowLeft className="w-5 h-5 transition-transform group-hover:-translate-x-1 shrink-0" />
            </button>

            {!isAuthenticated ? (
              <button
                type="button"
                onClick={onStart}
                className="text-xs sm:text-sm font-bold text-emerald-100/90 hover:text-white underline underline-offset-4 transition cursor-pointer"
              >
                أو المتابعة كضيف · اختر صفك الدراسي
              </button>
            ) : (
              <span className="text-xs sm:text-sm font-bold text-emerald-100/85">
                بوابة المرحلة الثانوية · اختر صفك الدراسي وابدأ المراجعة
              </span>
            )}
          </div>

          <div className="pt-6 border-t border-white/15 flex flex-wrap items-center justify-between gap-2 text-xs sm:text-sm font-bold text-emerald-100/90">
            <span>إعداد الطلاب: نبراس قاسم-YE - عبدالغفار نضال-PS - إبراهيم محسن-YE</span>
            <span className="text-emerald-200/80">المرحلة الثانوية</span>
          </div>
        </div>
      </div>

      {/* نبذة سريعة عن المميزات */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-emerald-50 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
            <Target className="w-5 h-5" />
          </div>
          <h2 className="font-black text-base text-slate-900 dark:text-slate-100">اختبارات مخصصة وذكية</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            حدد الدروس التي تريد مراجعتها ومستوى الصعوبة والوقت المناسب لك مع شرح مفصل لكل سؤال.
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-sky-50 dark:bg-sky-950/70 text-sky-700 dark:text-sky-300 flex items-center justify-center">
            <Sparkles className="w-5 h-5" />
          </div>
          <h2 className="font-black text-base text-slate-900 dark:text-slate-100">مساعد ذكي وتحديات تفاعلية</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            مساعد ذكي يشرح المفاهيم الصعبة فوراً، بالإضافة إلى سؤال يومي متجدد واختبارات تحدٍ شاملة.
          </p>
        </div>

        <div className="rounded-2xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 space-y-2.5">
          <div className="w-10 h-10 rounded-xl bg-amber-50 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 flex items-center justify-center">
            <Award className="w-5 h-5" />
          </div>
          <h2 className="font-black text-base text-slate-900 dark:text-slate-100">سجل إنجازات ومصطلحات</h2>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            اجمع الأوسمة مع كل اختبار تجتازه، احفظ الأسئلة الصعبة، وتدرّب على قاموس المصطلحات العلمية.
          </p>
        </div>
      </div>
    </motion.section>
  );
};

interface PortalGradesScreenProps {
  selectedSchool?: SchoolRecord | null;
  selectedCurriculum?: CurriculumRecord | null;
  onSelectFirstSecondary: () => void;
  onBackToWelcome: () => void;
}

export const PortalGradesScreen: React.FC<PortalGradesScreenProps> = ({
  selectedSchool,
  selectedCurriculum,
  onSelectFirstSecondary,
  onBackToWelcome,
}) => {
  const [lockedNotice, setLockedNotice] = useState<string | null>(null);

  const handleGradeClick = (grade: SecondaryGradeOption) => {
    if (grade.unlocked) {
      setLockedNotice(null);
      onSelectFirstSecondary();
      return;
    }
    setLockedNotice(`«${grade.label}» مقفل حالياً وسيتم توفيره في التحديثات القادمة. الصف المتاح الآن هو الصف الأول الثانوي.`);
  };

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      {/* ترويسة اختيار الصف في المرحلة الثانوية */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            الخطوة ١ من ٣ · المرحلة الثانوية
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">
            اختر صفك الدراسي
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            المحتوى المتاح حالياً في المرحلة الثانوية هو{' '}
            <span className="font-black text-emerald-700 dark:text-emerald-400">الصف الأول الثانوي</span>، وسيتم إتاحة الصفين الثاني والثالث قريباً.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToWelcome}
          className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold transition whitespace-nowrap cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة للبداية</span>
        </button>
      </div>

      {lockedNotice && (
        <div
          role="status"
          className="rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2.5"
        >
          <Lock className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>{lockedNotice}</span>
        </div>
      )}

      {/* صفوف المرحلة الثانوية */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-5 sm:p-6 space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
          <h2 className="text-lg sm:text-xl font-black text-slate-900 dark:text-slate-100">المرحلة الثانوية</h2>
          <span className="text-xs font-bold text-slate-500 dark:text-slate-400">
            الصفوف من الأول إلى الثالث الثانوي
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {SECONDARY_GRADES.map((grade) => {
            if (grade.unlocked) {
              return (
                <button
                  key={grade.id}
                  type="button"
                  onClick={() => handleGradeClick(grade)}
                  className="text-right group rounded-2xl border-2 border-emerald-500 dark:border-emerald-500/80 bg-emerald-50/70 dark:bg-emerald-950/40 hover:bg-emerald-50 dark:hover:bg-emerald-950/70 p-5 sm:p-6 transition-all shadow-sm hover:shadow-md cursor-pointer flex flex-col justify-between gap-5"
                >
                  <div className="flex items-start gap-3">
                    <span className="w-11 h-11 rounded-xl bg-emerald-600 text-white font-black text-lg flex items-center justify-center shrink-0">
                      {grade.shortNum}
                    </span>
                    <div>
                      <div className="font-black text-base sm:text-lg text-slate-900 dark:text-slate-50">
                        {grade.label}
                      </div>
                      <div className="text-xs font-semibold text-emerald-800 dark:text-emerald-300 mt-1">
                        {selectedSchool
                          ? `${selectedSchool.name} · ${selectedCurriculum?.shortLabel || '1-1'}`
                          : grade.subtitle}
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center justify-between pt-3 border-t border-emerald-200/80 dark:border-emerald-800/70 text-xs sm:text-sm font-black text-emerald-800 dark:text-emerald-300">
                    <span className="inline-flex items-center gap-1.5">
                      <CheckCircle2 className="w-4 h-4" />
                      <span>متاح الآن</span>
                    </span>
                    <span className="inline-flex items-center gap-1">
                      <span>دخول</span>
                      <ArrowLeft className="w-4 h-4 transition-transform group-hover:-translate-x-1" />
                    </span>
                  </div>
                </button>
              );
            }

            return (
              <button
                key={grade.id}
                type="button"
                aria-disabled="true"
                onClick={() => handleGradeClick(grade)}
                className="text-right rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 hover:bg-slate-100/90 dark:hover:bg-slate-800/70 p-5 sm:p-6 transition flex flex-col justify-between gap-5 opacity-75 cursor-not-allowed"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <span className="w-11 h-11 rounded-xl bg-slate-200/80 dark:bg-slate-700/70 text-slate-500 dark:text-slate-400 font-black text-lg flex items-center justify-center shrink-0">
                      {grade.shortNum}
                    </span>
                    <div className="font-extrabold text-base text-slate-600 dark:text-slate-300">
                      {grade.label}
                    </div>
                  </div>
                  <Lock className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0 mt-1" />
                </div>

                <div className="flex items-center justify-between pt-3 border-t border-slate-200/70 dark:border-slate-700/60 text-xs font-bold text-slate-500 dark:text-slate-400">
                  <span>مقفل حالياً</span>
                  <span>قريباً</span>
                </div>
              </button>
            );
          })}
        </div>
      </div>
    </motion.section>
  );
};

interface PortalTermsScreenProps {
  selectedSchool?: SchoolRecord | null;
  onSelectTermOne: () => void;
  onOpenCurriculumScreen?: () => void;
  onBackToGrades: () => void;
}

export const PortalTermsScreen: React.FC<PortalTermsScreenProps> = ({
  selectedSchool,
  onSelectTermOne,
  onOpenCurriculumScreen,
  onBackToGrades,
}) => {
  const [termTwoNotice, setTermTwoNotice] = useState(false);

  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      {/* ترويسة اختيار الترم */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            الخطوة ٢ من ٣ · الصف الأول الثانوي{selectedSchool ? ` · ${selectedSchool.name}` : ''}
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">
            اختر الفصل الدراسي
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            {selectedSchool
              ? 'حدد الفصل الدراسي للمتابعة بمنهج مدرستك، أو قم بتغيير المنهج عند الحاجة.'
              : 'حدد الفصل الدراسي للانتقال بعدها إلى صفحة اختيار المنهج الدراسي.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start sm:self-center">
          {selectedSchool && onOpenCurriculumScreen && (
            <button
              type="button"
              onClick={onOpenCurriculumScreen}
              className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-emerald-200 dark:border-emerald-800 bg-emerald-50 dark:bg-emerald-950/60 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300 text-sm font-bold transition whitespace-nowrap cursor-pointer"
            >
              <span>تغيير المنهج</span>
            </button>
          )}
          <button
            type="button"
            onClick={onBackToGrades}
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold transition whitespace-nowrap cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>تغيير الصف الدراسي</span>
          </button>
        </div>
      </div>

      {termTwoNotice && (
        <div
          role="status"
          className="rounded-2xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm font-bold text-amber-900 dark:text-amber-200 flex items-center gap-2.5"
        >
          <Clock className="w-4 h-4 shrink-0 text-amber-600 dark:text-amber-400" />
          <span>محتوى الفصل الدراسي الثاني قيد التجهيز وسيتم افتتاحه قريباً (Coming Soon).</span>
        </div>
      )}

      {/* خيارا الترم الأول والثاني */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* الفصل الدراسي الأول - مفعّل */}
        <button
          type="button"
          onClick={onSelectTermOne}
          className="text-right group rounded-3xl border-2 border-emerald-500 dark:border-emerald-500/80 bg-white dark:bg-slate-900 hover:bg-emerald-50/40 dark:hover:bg-emerald-950/30 p-6 sm:p-7 transition-all shadow-md hover:shadow-lg cursor-pointer flex flex-col justify-between gap-6"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="w-12 h-12 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
                <BookOpen className="w-6 h-6" />
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-700 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4" />
                <span>متاح ومفعّل الآن</span>
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-slate-100">
                الفصل الدراسي الأول (أولى ثانوي 1-1)
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                يشمل المنهج الكامل للفصل الأول مع اختبارات مخصصة، سؤال اليوم، اختبار التحدي، وقاموس المصطلحات.
              </p>
            </div>

            <div className="pt-2 text-xs font-extrabold text-slate-700 dark:text-slate-300">
              المواد المتوفرة: الأحياء 1 · الكفايات اللغوية 1-1 · الكيمياء 1 · اللغة الإنجليزية · التفكير الناقد · القرآن الكريم وتفسيره · التقنية الرقمية 1
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-100 dark:border-slate-800 text-sm sm:text-base font-black text-emerald-700 dark:text-emerald-400">
            <span>{selectedSchool ? 'دخول إلى المواد الدراسية' : 'متابعة لاختيار المنهج'}</span>
            <ArrowLeft className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
          </div>
        </button>

        {/* الفصل الدراسي الثاني - قريباً */}
        <button
          type="button"
          aria-disabled="true"
          onClick={() => setTermTwoNotice(true)}
          className="text-right rounded-3xl border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900/60 hover:bg-slate-100/80 dark:hover:bg-slate-800/50 p-6 sm:p-7 transition flex flex-col justify-between gap-6 opacity-80 cursor-not-allowed"
        >
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="w-12 h-12 rounded-2xl bg-slate-200/80 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center">
                <Lock className="w-6 h-6" />
              </div>
              <span className="inline-flex items-center gap-1.5 text-xs font-black text-amber-700 dark:text-amber-400">
                <Clock className="w-4 h-4" />
                <span>قريباً · Coming Soon</span>
              </span>
            </div>

            <div className="space-y-2">
              <h2 className="text-xl sm:text-2xl font-black text-slate-700 dark:text-slate-200">
                الفصل الدراسي الثاني
              </h2>
              <p className="text-sm text-slate-500 dark:text-slate-400 leading-relaxed">
                يجري العمل حالياً على إعداد وتدقيق أسئلة ودروس الفصل الدراسي الثاني لتظهر بنفس الجودة والتفاعلية.
              </p>
            </div>

            <div className="pt-2 text-xs font-bold text-slate-400 dark:text-slate-500">
              سيتم تفعيل هذا القسم عند اكتمال المحتوى
            </div>
          </div>

          <div className="flex items-center justify-between pt-4 border-t border-slate-200/70 dark:border-slate-800 text-sm font-extrabold text-slate-500 dark:text-slate-400">
            <span>قيد التطوير</span>
            <span dir="ltr">Coming Soon</span>
          </div>
        </button>
      </div>
    </motion.section>
  );
};

interface PortalCurriculumScreenProps {
  selectedSchool: SchoolRecord | null;
  selectedCurriculum: CurriculumRecord | null;
  onSelectCurriculum: (selection: CurriculumSelectionState) => void;
  onSelectGeneralCurriculum: () => void;
  onBackToTerms: () => void;
}

export const PortalCurriculumScreen: React.FC<PortalCurriculumScreenProps> = ({
  selectedSchool,
  selectedCurriculum,
  onSelectCurriculum,
  onSelectGeneralCurriculum,
  onBackToTerms,
}) => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      {/* ترويسة اختيار المنهج المستقل */}
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-6 sm:p-7 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
            الخطوة ٣ من ٣ · الصف الأول الثانوي · الفصل الدراسي الأول
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-100">
            اختيار المنهج
          </h1>
          <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
            حدد المنهج المناسب أو أدخل كود مدرستك للدخول إلى قائمة المواد والاختبارات.
          </p>
        </div>

        <button
          type="button"
          onClick={onBackToTerms}
          className="self-start sm:self-center inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-sm font-bold transition whitespace-nowrap cursor-pointer"
        >
          <ArrowRight className="w-4 h-4" />
          <span>العودة للفصل الدراسي</span>
        </button>
      </div>

      <CurriculumSelector
        selectedSchool={selectedSchool}
        selectedCurriculum={selectedCurriculum}
        actionLabel="تأكيد والدخول إلى المواد ←"
        onConfirmSelection={onSelectCurriculum}
        onSelectGeneral={onSelectGeneralCurriculum}
      />
    </motion.section>
  );
};

interface PortalGeneralComingSoonScreenProps {
  onBack: () => void;
}

export const PortalGeneralComingSoonScreen: React.FC<PortalGeneralComingSoonScreenProps> = ({ onBack }) => {
  return (
    <motion.section
      initial={{ opacity: 0, y: 12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.28 }}
      className="space-y-6"
    >
      <div className="rounded-3xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 p-7 sm:p-10 shadow-sm text-center max-w-2xl mx-auto space-y-6">
        <div className="w-16 h-16 rounded-2xl bg-amber-100 dark:bg-amber-950/70 text-amber-700 dark:text-amber-300 flex items-center justify-center mx-auto">
          <Clock className="w-8 h-8" />
        </div>

        <div className="space-y-2.5">
          <span className="inline-flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-amber-50 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 text-amber-800 dark:text-amber-300 text-xs font-black">
            <Clock className="w-3.5 h-3.5" />
            <span>قريبًا · Coming Soon</span>
          </span>
          <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50">
            أولى ثانوي مسارات – عام
          </h1>
          <p className="text-sm sm:text-base text-slate-600 dark:text-slate-300 leading-relaxed font-semibold max-w-lg mx-auto">
            نعمل حالياً على تجهيز المنهج العام الموحّد ومراجعة مواده وبنوك أسئلته؛ وسيكون متاحاً قريباً في التحديثات القادمة.
          </p>
        </div>

        <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800 p-4 text-xs sm:text-sm font-bold text-slate-600 dark:text-slate-300">
          يمكنك حالياً اختيار منهج مدرستك وإدخال كود المدرسة للوصول إلى جميع المواد والاختبارات التفاعلية.
        </div>

        <div className="pt-2 flex justify-center">
          <button
            type="button"
            onClick={onBack}
            className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-sm shadow-sm transition whitespace-nowrap cursor-pointer"
          >
            <ArrowRight className="w-4 h-4" />
            <span>العودة لاختيار المنهج</span>
          </button>
        </div>
      </div>
    </motion.section>
  );
};

