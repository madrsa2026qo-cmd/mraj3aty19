import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle,
  Check,
  Cloud,
  Download,
  FileText,
  HardDrive,
  LogIn,
  Moon,
  Palette,
  School,
  Sun,
  Upload,
  Volume2,
} from 'lucide-react';
import {
  CurriculumRecord,
  CurriculumSelectionState,
  EnglishAudioSpeed,
  FontSizeScale,
  PublicUserProfile,
  SchoolRecord,
  SettingsScope,
  SiteSettings,
  ThemeMode,
} from '../types';
import { QURAN_RECITERS, QuranReciterId, SiteBackupPayload } from '../utils/storage';
import { CurriculumSelector } from './CurriculumSelector';

type SettingsSectionKey = 'account' | 'appearance' | 'curriculum' | 'exams' | 'audio' | 'data';

interface SettingsScreenProps {
  scope: SettingsScope;
  settings: SiteSettings;
  selectedSchool: SchoolRecord | null;
  selectedCurriculum: CurriculumRecord | null;
  isExamActive: boolean;
  isAuthenticated?: boolean;
  userProfile?: PublicUserProfile | null;
  onOpenAccountModal?: () => void;
  quranReciter: QuranReciterId;
  achievementSoundEnabled: boolean;
  statsSummary: {
    savedQuestionsCount: number;
    savedExamsCount: number;
    unlockedAchievementsCount: number;
    totalAchievementsCount: number;
    dailyStreak: number;
    masteredTermsCount: number;
    assistantMessagesCount: number;
  };
  onUpdateSettings: (patch: Partial<SiteSettings>) => void;
  onChangeCurriculum: (selection: CurriculumSelectionState) => void;
  onSelectGeneralCurriculum: () => void;
  onChangeQuranReciter: (id: QuranReciterId) => void;
  onToggleAchievementSound: (enabled: boolean) => void;
  onExportBackup: () => void;
  onImportBackup: (payload: SiteBackupPayload) => void;
  onClearAssistantHistory: () => void;
  onClearSavedCollections: () => void;
  onResetAllData: () => void;
}

const ALL_SECTION_ITEMS: {
  key: SettingsSectionKey;
  title: string;
  subtitleGlobal: string;
  subtitleStage: string;
  Icon: React.FC<{ className?: string }>;
  stageOnly?: boolean;
}[] = [
  {
    key: 'account',
    title: 'الحساب والمزامنة',
    subtitleGlobal: 'حساب Google والمزامنة السحابية',
    subtitleStage: 'حساب Google والمزامنة السحابية',
    Icon: Cloud,
  },
  {
    key: 'appearance',
    title: 'المظهر والقراءة',
    subtitleGlobal: 'الوضع الليلي وحجم الخط والحركة',
    subtitleStage: 'الوضع الليلي وحجم الخط والحركة',
    Icon: Palette,
  },
  {
    key: 'curriculum',
    title: 'المنهج والمدرسة',
    subtitleGlobal: 'عرض وتغيير المنهج أو المدرسة',
    subtitleStage: 'عرض وتغيير المنهج أو المدرسة',
    Icon: School,
  },
  {
    key: 'exams',
    title: 'الاختبارات والمراجعة',
    subtitleGlobal: '',
    subtitleStage: 'التصحيح والمدة والعدد الافتراضي',
    Icon: FileText,
    stageOnly: true,
  },
  {
    key: 'audio',
    title: 'الصوت والقرآن والنطق',
    subtitleGlobal: 'القارئ الافتراضي وصوت الأوسمة',
    subtitleStage: 'القارئ ونطق الإنجليزية والأوسمة',
    Icon: Volume2,
  },
  {
    key: 'data',
    title: 'النسخ الاحتياطي والبيانات',
    subtitleGlobal: '',
    subtitleStage: 'تصدير، استيراد، أو تصفير الحفظ',
    Icon: HardDrive,
    stageOnly: true,
  },
];

interface ToggleSwitchRowProps {
  id: string;
  title: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}

const ToggleSwitchRow: React.FC<ToggleSwitchRowProps> = ({
  id,
  title,
  description,
  checked,
  onChange,
}) => {
  return (
    <div className="flex items-center justify-between gap-4 py-4">
      <label htmlFor={id} className="cursor-pointer space-y-1 flex-1">
        <div className="text-sm font-black text-slate-900 dark:text-slate-100">{title}</div>
        <p className="text-xs font-medium text-slate-500 dark:text-slate-400 leading-relaxed">{description}</p>
      </label>
      <button
        id={id}
        type="button"
        role="switch"
        aria-checked={checked}
        onClick={() => onChange(!checked)}
        className={`relative inline-flex h-7 w-13 shrink-0 items-center rounded-full border-2 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-emerald-600 ${
          checked
            ? 'bg-emerald-600 border-emerald-600'
            : 'bg-slate-200 dark:bg-slate-700 border-slate-200 dark:border-slate-700'
        }`}
      >
        <span
          className={`inline-block h-5 w-5 rounded-full bg-white shadow-xs transition-transform ${
            checked ? '-translate-x-6' : '-translate-x-0.5'
          }`}
        />
      </button>
    </div>
  );
};

export const SettingsScreen: React.FC<SettingsScreenProps> = ({
  scope,
  settings,
  selectedSchool,
  selectedCurriculum,
  isExamActive,
  isAuthenticated = false,
  userProfile = null,
  onOpenAccountModal,
  quranReciter,
  achievementSoundEnabled,
  statsSummary,
  onUpdateSettings,
  onChangeCurriculum,
  onSelectGeneralCurriculum,
  onChangeQuranReciter,
  onToggleAchievementSound,
  onExportBackup,
  onImportBackup,
  onClearAssistantHistory,
  onClearSavedCollections,
  onResetAllData,
}) => {
  const [activeSection, setActiveSection] = useState<SettingsSectionKey>('appearance');
  const [changingCurriculum, setChangingCurriculum] = useState<boolean>(false);
  const [examGuardError, setExamGuardError] = useState<boolean>(false);
  const [confirmAction, setConfirmAction] = useState<'assistant' | 'saved' | 'reset' | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sectionItems = useMemo(
    () =>
      ALL_SECTION_ITEMS.filter((item) => scope === 'stage' || !item.stageOnly).map((item) => ({
        ...item,
        subtitle: scope === 'global' ? item.subtitleGlobal : item.subtitleStage,
      })),
    [scope],
  );

  useEffect(() => {
    if (scope === 'global' && (activeSection === 'exams' || activeSection === 'data')) {
      setActiveSection('appearance');
    }
  }, [scope, activeSection]);

  const handleFileImport = async (e: React.ChangeEvent<HTMLInputElement>) => {
    setImportError(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const parsed = JSON.parse(text) as Partial<SiteBackupPayload>;
      if (!parsed || parsed.app !== 'mraj3aty' || typeof parsed.settings !== 'object') {
        setImportError('الملف المحدد لا يطابق صيغة النسخة الاحتياطية الخاصة بمنصة مراجعاتي.');
        return;
      }
      onImportBackup(parsed as SiteBackupPayload);
    } catch {
      setImportError('تعذّر قراءة ملف النسخة الاحتياطية. تأكد من سلامة ملف JSON ثم حاول مجدداً.');
    }
  };

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-sm">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="space-y-1">
            <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
              {scope === 'global'
                ? 'الإعدادات العامة · مراجعاتي | Mraj3aty'
                : `إعدادات المرحلة والمنصة · مراجعاتي | Mraj3aty${selectedSchool ? ` — ${selectedSchool.name}` : ''}`}
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-slate-50">
              {scope === 'global' ? 'الإعدادات العامة للمنصة' : 'إعدادات الموقع والتفضيلات'}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              {scope === 'global'
                ? 'اضبط المظهر العام، حجم الخط، المنهج والمدرسة، وإعدادات التلاوة والأصوات العامة في جميع صفحات المنصة.'
                : 'اضبط المظهر العام، المنهج والمدرسة، تفضيلات الاختبارات الافتراضية، إعدادات الصوت والقرآن، وأدر بياناتك المحفوظة بسهولة.'}
            </p>
          </div>
          {scope === 'stage' && (
            <div className="text-xs font-bold text-slate-500 dark:text-slate-400 tabular-nums">
              الأوسمة {statsSummary.unlockedAchievementsCount}/{statsSummary.totalAchievementsCount} · المحفوظات{' '}
              {statsSummary.savedQuestionsCount + statsSummary.savedExamsCount}
            </div>
          )}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[260px_1fr] gap-6 pt-6 items-start">
          {/* قائمة الأقسام */}
          <nav className="grid grid-cols-2 lg:grid-cols-1 gap-2" aria-label="أقسام الإعدادات">
            {sectionItems.map((item) => {
              const isActive = activeSection === item.key;
              return (
                <button
                  key={item.key}
                  type="button"
                  onClick={() => {
                    setActiveSection(item.key);
                    setConfirmAction(null);
                    setImportError(null);
                    setExamGuardError(false);
                  }}
                  className={`w-full text-right p-3.5 rounded-2xl border transition flex items-start gap-3 cursor-pointer ${
                    isActive
                      ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                      : 'bg-slate-50 dark:bg-slate-800/60 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-800 hover:border-emerald-400 dark:hover:border-emerald-600'
                  }`}
                >
                  <item.Icon
                    className={`w-4 h-4 mt-0.5 shrink-0 ${
                      isActive ? 'text-white' : 'text-emerald-700 dark:text-emerald-400'
                    }`}
                  />
                  <div className="min-w-0">
                    <div className="text-xs sm:text-sm font-black truncate">{item.title}</div>
                    <div
                      className={`text-[11px] font-medium truncate mt-0.5 ${
                        isActive ? 'text-emerald-50' : 'text-slate-500 dark:text-slate-400'
                      }`}
                    >
                      {item.subtitle}
                    </div>
                  </div>
                </button>
              );
            })}
          </nav>

          {/* محتوى القسم المختار */}
          <div className="min-w-0">
            {activeSection === 'account' && (
              <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-5 space-y-4">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex items-center gap-3">
                    <div className="w-11 h-11 rounded-2xl bg-emerald-100 dark:bg-emerald-950 text-emerald-700 dark:text-emerald-300 flex items-center justify-center shrink-0">
                      <Cloud className="w-5 h-5" />
                    </div>
                    <div>
                      <h2 className="text-base font-black text-slate-900 dark:text-white">
                        {isAuthenticated && userProfile ? userProfile.displayName : 'وضع الضيف (حفظ محلي)'}
                      </h2>
                      <p className="text-xs text-slate-500 dark:text-slate-400 font-semibold">
                        {isAuthenticated && userProfile
                          ? `متصل بالحساب السحابي · @${userProfile.username}`
                          : 'بياناتك محفوظة محلياً على هذا الجهاز فقط. سجّل بحساب Google للمزامنة بين الأجهزة.'}
                      </p>
                    </div>
                  </div>
                  {onOpenAccountModal && (
                    <button
                      type="button"
                      onClick={onOpenAccountModal}
                      className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm inline-flex items-center gap-2 transition cursor-pointer"
                    >
                      <LogIn className="w-4 h-4" />
                      <span>{isAuthenticated ? 'إدارة الحساب' : 'تسجيل الدخول بـ Google'}</span>
                    </button>
                  )}
                </div>
              </div>
            )}

            {activeSection === 'appearance' && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                <div className="pb-5 space-y-3">
                  <div>
                    <h2 className="text-base font-black text-slate-900 dark:text-slate-100">نمط العرض والمظهر</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      اختر النمط المناسب لوقت المذاكرة لتقليل إجهاد العين.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {(
                      [
                        {
                          key: 'light' as ThemeMode,
                          Icon: Sun,
                          iconCls: 'text-amber-500',
                          title: 'الوضع الفاتح',
                          desc: 'ألوان نهارية مشرقة وواضحة للقراءة النهارية.',
                        },
                        {
                          key: 'dark' as ThemeMode,
                          Icon: Moon,
                          iconCls: 'text-indigo-500 dark:text-indigo-300',
                          title: 'الوضع الداكن',
                          desc: 'خلفية داكنة متوازنة ومريحة للمذاكرة الليلية.',
                        },
                      ] as const
                    ).map((opt) => {
                      const active = settings.themeMode === opt.key;
                      return (
                        <button
                          key={opt.key}
                          type="button"
                          onClick={() => onUpdateSettings({ themeMode: opt.key })}
                          className={`p-4 rounded-2xl border-2 text-right transition flex items-start gap-3 ${
                            active
                              ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/50 text-slate-900 dark:text-slate-100'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-700 dark:text-slate-300 hover:border-emerald-400'
                          }`}
                        >
                          <span className={`w-9 h-9 rounded-xl bg-slate-100 dark:bg-slate-800 flex items-center justify-center shrink-0 ${opt.iconCls}`}>
                            <opt.Icon className="w-5 h-5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0 flex-1">
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-sm font-black">{opt.title}</span>
                              {active && (
                                <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700 dark:text-emerald-400">
                                  <span>مفعّل</span>
                                  <Check className="w-3.5 h-3.5" aria-hidden="true" />
                                </span>
                              )}
                            </div>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">{opt.desc}</p>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="py-5 space-y-3">
                  <div>
                    <h2 className="text-base font-black text-slate-900 dark:text-slate-100">حجم الخط والقراءة</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      يُطبَّق فوراً على الأسئلة، الخيارات، الشروحات، وكافة صفحات المنصة.
                    </p>
                  </div>
                  <div className="grid grid-cols-3 gap-2.5">
                    {(
                      [
                        { key: 'normal' as FontSizeScale, label: 'قياسي', sample: '100%' },
                        { key: 'large' as FontSizeScale, label: 'كبير', sample: '108%' },
                        { key: 'xlarge' as FontSizeScale, label: 'كبير جداً', sample: '115%' },
                      ] as const
                    ).map((item) => {
                      const active = settings.fontSize === item.key;
                      return (
                        <button
                          key={item.key}
                          type="button"
                          onClick={() => onUpdateSettings({ fontSize: item.key })}
                          className={`p-3 rounded-2xl border-2 text-center transition ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                          }`}
                        >
                          <div className="text-sm font-black">{item.label}</div>
                          <div
                            className={`text-[11px] font-bold tabular-nums mt-0.5 ${
                              active ? 'text-emerald-100' : 'text-slate-500 dark:text-slate-400'
                            }`}
                          >
                            {item.sample}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                <ToggleSwitchRow
                  id="setting-reduced-motion"
                  title="تقليل الحركة والأنميشن"
                  description="إيقاف التأثيرات الحركية السريعة في البطاقات ونوافذ الإنجازات للتركيز الكامل."
                  checked={settings.reducedMotion}
                  onChange={(val) => onUpdateSettings({ reducedMotion: val })}
                />
              </div>
            )}

            {activeSection === 'curriculum' && (
              <div className="space-y-5">
                <div className="rounded-2xl border border-slate-200 dark:border-slate-800 bg-slate-50/70 dark:bg-slate-800/40 p-4 sm:p-5 space-y-4">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="space-y-1">
                      <div className="inline-flex items-center gap-1.5 text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                        <School className="w-4 h-4" />
                        <span>المنهج والمدرسة الحالية</span>
                      </div>
                      <h2 className="text-base sm:text-lg font-black text-slate-900 dark:text-white">
                        {selectedCurriculum ? selectedCurriculum.title : 'لم يتم اختيار المنهج بعد'}
                      </h2>
                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 font-semibold">
                        {selectedSchool
                          ? `المدرسة المختارة: ${selectedSchool.name} (${selectedSchool.identitySubtitle})`
                          : 'يمكنك اختيار منهج مدرستك عبر إدخال الكود المخصص لها.'}
                      </p>
                    </div>

                    {!changingCurriculum && (
                      <button
                        type="button"
                        onClick={() => {
                          if (isExamActive) {
                            setExamGuardError(true);
                            return;
                          }
                          setExamGuardError(false);
                          setChangingCurriculum(true);
                        }}
                        className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm shadow-xs transition cursor-pointer whitespace-nowrap"
                      >
                        تغيير المنهج
                      </button>
                    )}
                  </div>

                  {examGuardError && (
                    <div
                      role="alert"
                      className="rounded-xl bg-amber-50 dark:bg-amber-950/60 border border-amber-200 dark:border-amber-800 px-3.5 py-3 text-xs font-extrabold text-amber-900 dark:text-amber-200 flex items-start gap-2"
                    >
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-600 dark:text-amber-400" />
                      <span>
                        لديك اختبار نشط حالياً. يرجى العودة لإكمال الاختبار أو إنهائه أولاً قبل تغيير المنهج؛ لن يتم فقدان إجاباتك الحالية.
                      </span>
                    </div>
                  )}

                  <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 border-t border-slate-200/70 dark:border-slate-700/60 pt-3">
                    تغيير المنهج أو المدرسة يحافظ بالكامل على نتائجك وأوسمتك وأسئلتك المحفوظة، بينما تُعاد إعدادات المرحلة الافتراضية عند التبديل.
                  </div>
                </div>

                {changingCurriculum && (
                  <CurriculumSelector
                    compact
                    selectedSchool={selectedSchool}
                    selectedCurriculum={selectedCurriculum}
                    actionLabel="تأكيد وحفظ المنهج"
                    heading="تغيير المنهج"
                    subHeading="اختر المنهج الجديد أو أدخل كود المدرسة المطلوبة؛ عند الإلغاء سيبقى اختيارك السابق كما هو."
                    onCancel={() => setChangingCurriculum(false)}
                    onSelectGeneral={() => {
                      setChangingCurriculum(false);
                      onSelectGeneralCurriculum();
                    }}
                    onConfirmSelection={(selection) => {
                      setChangingCurriculum(false);
                      onChangeCurriculum(selection);
                    }}
                  />
                )}
              </div>
            )}

            {scope === 'stage' && activeSection === 'exams' && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                <div className="pb-4">
                  <div className="rounded-2xl bg-emerald-50/70 dark:bg-emerald-950/40 border border-emerald-200/80 dark:border-emerald-800/60 px-4 py-3 text-xs font-bold text-emerald-900 dark:text-emerald-200 mb-4">
                    هذه الإعدادات خاصة بالمرحلة الدراسية الحالية، وتُعاد تلقائياً إلى قيمها الافتراضية عند مغادرة المرحلة أو تغيير المنهج.
                  </div>
                </div>
                <div className="pb-5 space-y-3 pt-4">
                  <div>
                    <h2 className="text-base font-black text-slate-900 dark:text-slate-100">عدد الأسئلة الافتراضي</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      العدد المبدئي المختار عند دخول أي مادة (يتكيّف تلقائياً مع عدد أسئلة الدروس المحددة).
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[5, 10, 15, 20].map((cnt) => {
                      const active = settings.defaultQuestionCount === cnt;
                      return (
                        <button
                          key={cnt}
                          type="button"
                          onClick={() => onUpdateSettings({ defaultQuestionCount: cnt })}
                          className={`py-2.5 px-3 rounded-2xl border-2 text-xs sm:text-sm font-black tabular-nums transition ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                          }`}
                        >
                          {cnt} أسئلة
                        </button>
                      );
                    })}
                  </div>
                </div>

                <div className="py-5 space-y-3">
                  <div>
                    <h2 className="text-base font-black text-slate-900 dark:text-slate-100">المدة الافتراضية للاختبار</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      الوقت المبدئي المخصص عند تفعيل المؤقت في صفحة إعداد الاختبار.
                    </p>
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                    {[15, 30, 45, 60].map((mins) => {
                      const active = settings.defaultDurationMinutes === mins;
                      return (
                        <button
                          key={mins}
                          type="button"
                          onClick={() => onUpdateSettings({ defaultDurationMinutes: mins })}
                          className={`py-2.5 px-3 rounded-2xl border-2 text-xs sm:text-sm font-black tabular-nums transition ${
                            active
                              ? 'bg-emerald-600 text-white border-emerald-600'
                              : 'bg-slate-50 dark:bg-slate-800/70 text-slate-800 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
                          }`}
                        >
                          {mins} دقيقة
                        </button>
                      );
                    })}
                  </div>
                </div>

                <ToggleSwitchRow
                  id="setting-instant-feedback"
                  title="التصحيح الفوري وإظهار الشرح تلقائياً"
                  description="عرض صحة الإجابة وشرح المعلم مباشرة بعد تأكيد كل سؤال في الاختبار."
                  checked={settings.defaultInstantFeedback}
                  onChange={(val) => onUpdateSettings({ defaultInstantFeedback: val })}
                />

                <ToggleSwitchRow
                  id="setting-no-timer"
                  title="تشغيل الاختبارات بدون مؤقت افتراضياً"
                  description="بدء الاختبارات بوقت مفتوح بدون ضغط العد التنازلي مع إمكانية تغييره قبل كل اختبار."
                  checked={settings.defaultNoTimer}
                  onChange={(val) => onUpdateSettings({ defaultNoTimer: val })}
                />

                <ToggleSwitchRow
                  id="setting-show-difficulty"
                  title="إظهار مستوى صعوبة السؤال أثناء الحل"
                  description="عرض تصنيف السؤال (سهل، متوسط، صعب) أثناء الاختبار؛ يمكنك إخفاؤه لمحاكاة الاختبار الفعلي."
                  checked={settings.showDifficultyBadge}
                  onChange={(val) => onUpdateSettings({ showDifficultyBadge: val })}
                />
              </div>
            )}

            {activeSection === 'audio' && (
              <div className="divide-y divide-slate-100 dark:divide-slate-800">
                <div className="pb-5 space-y-3">
                  <div>
                    <h2 className="text-base font-black text-slate-900 dark:text-slate-100">قارئ القرآن الكريم الافتراضي</h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      يُطبَّق مباشرة على مشغل القرآن الكريم أسفل يمين الشاشة.
                    </p>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {QURAN_RECITERS.map((rec) => {
                      const active = quranReciter === rec.id;
                      return (
                        <button
                          key={rec.id}
                          type="button"
                          onClick={() => onChangeQuranReciter(rec.id)}
                          className={`p-4 rounded-2xl border-2 text-right transition ${
                            active
                              ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/50 text-slate-900 dark:text-slate-100'
                              : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-emerald-400'
                          }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="text-sm font-black">{rec.name}</span>
                            {active && (
                              <span className="inline-flex items-center gap-1 text-xs font-black text-emerald-700 dark:text-emerald-400">
                                <span>مختار</span>
                                <Check className="w-3.5 h-3.5" aria-hidden="true" />
                              </span>
                            )}
                          </div>
                          <div className="text-xs text-slate-500 dark:text-slate-400 mt-1">{rec.riwaya}</div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {scope === 'stage' && (
                  <>
                    <div className="py-5 space-y-3">
                      <div>
                        <h2 className="text-base font-black text-slate-900 dark:text-slate-100">
                          السرعة الافتراضية لقراءة أسئلة اللغة الإنجليزية
                        </h2>
                        <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                          تحكم بالسرعة المبدئية لزر «قراءة السؤال» في اختبارات Mega Goal 1.
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        {(
                          [
                            { key: 'normal' as EnglishAudioSpeed, title: 'سرعة طبيعية (1x)', desc: 'نطق قياسي واضح' },
                            { key: 'slow' as EnglishAudioSpeed, title: 'نطق متمهّل (0.85x)', desc: 'أوضح لتمييز المفردات' },
                          ] as const
                        ).map((sp) => {
                          const active = settings.englishAudioSpeed === sp.key;
                          return (
                            <button
                              key={sp.key}
                              type="button"
                              onClick={() => onUpdateSettings({ englishAudioSpeed: sp.key })}
                              className={`p-3.5 rounded-2xl border-2 text-right transition ${
                                active
                                  ? 'border-emerald-600 bg-emerald-50/70 dark:bg-emerald-950/50 text-slate-900 dark:text-slate-100'
                                  : 'border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-200 hover:border-emerald-400'
                              }`}
                            >
                              <div className="text-xs sm:text-sm font-black">{sp.title}</div>
                              <div className="text-[11px] text-slate-500 dark:text-slate-400 mt-0.5">{sp.desc}</div>
                            </button>
                          );
                        })}
                      </div>
                    </div>

                    <ToggleSwitchRow
                      id="setting-autoplay-en"
                      title="قراءة سؤال اللغة الإنجليزية تلقائياً عند عرضه"
                      description="تشغيل النطق الصوتي الواضح تلقائياً عند الانتقال إلى أي سؤال في مادة اللغة الإنجليزية."
                      checked={settings.autoPlayEnglishAudio}
                      onChange={(val) => onUpdateSettings({ autoPlayEnglishAudio: val })}
                    />
                  </>
                )}

                <ToggleSwitchRow
                  id="setting-achievement-sound"
                  title="تشغيل المؤثر الصوتي عند فتح الأوسمة"
                  description="إصدار نغمة احتفالية مميزة عند حصولك على وسام أو إنجاز جديد في المنصة."
                  checked={achievementSoundEnabled}
                  onChange={onToggleAchievementSound}
                />
              </div>
            )}

            {scope === 'stage' && activeSection === 'data' && (
              <div className="space-y-6">
                <div>
                  <h2 className="text-base font-black text-slate-900 dark:text-slate-100">ملخص بياناتك المحفوظة محلياً</h2>
                  <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                    يتم حفظ تقدمك واختباراتك وإعداداتك في متصفحك الحالي؛ يمكنك تصدير نسخة احتياطية للاحتفاظ بها أو نقلها.
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-3 pt-4">
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-bold text-slate-500 dark:text-slate-400">الأسئلة المحفوظة</div>
                      <div className="text-xl font-black text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                        {statsSummary.savedQuestionsCount}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-bold text-slate-500 dark:text-slate-400">الاختبارات المحفوظة</div>
                      <div className="text-xl font-black text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                        {statsSummary.savedExamsCount}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-bold text-slate-500 dark:text-slate-400">الأوسمة المفتوحة</div>
                      <div className="text-xl font-black text-amber-700 dark:text-amber-400 tabular-nums mt-1">
                        {statsSummary.unlockedAchievementsCount} / {statsSummary.totalAchievementsCount}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-bold text-slate-500 dark:text-slate-400">سلسلة سؤال اليوم</div>
                      <div className="text-xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                        {statsSummary.dailyStreak} يوم
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-bold text-slate-500 dark:text-slate-400">المصطلحات المتقنة</div>
                      <div className="text-xl font-black text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                        {statsSummary.masteredTermsCount}
                      </div>
                    </div>
                    <div className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/60 border border-slate-200 dark:border-slate-800">
                      <div className="text-xs font-bold text-slate-500 dark:text-slate-400">رسائل المساعد الذكي</div>
                      <div className="text-xl font-black text-slate-900 dark:text-slate-100 tabular-nums mt-1">
                        {statsSummary.assistantMessagesCount}
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="text-sm font-black text-slate-900 dark:text-slate-100">النسخ الاحتياطي ونقل التقدم</div>
                  {isAuthenticated && (
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      أنت مسجل حالياً في الحساب السحابي؛ عند استيراد ملف JSON يتم استيراد تفضيلات المظهر والصوت فقط حفاظاً على سلامة السجل.
                    </p>
                  )}
                  <div className="flex flex-wrap items-center gap-3">
                    <button
                      type="button"
                      onClick={onExportBackup}
                      className="px-4 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm inline-flex items-center gap-2 transition"
                    >
                      <Download className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>تصدير نسخة احتياطية (JSON)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="px-4 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-black text-xs sm:text-sm inline-flex items-center gap-2 transition"
                    >
                      <Upload className="w-4 h-4 shrink-0" aria-hidden="true" />
                      <span>{isAuthenticated ? 'استيراد تفضيلات المظهر' : 'استيراد نسخة احتياطية'}</span>
                    </button>
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="application/json,.json"
                      onChange={(e) => void handleFileImport(e)}
                      className="hidden"
                    />
                  </div>
                  {importError && (
                    <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3.5 py-2.5 text-xs font-bold text-rose-700 dark:text-rose-300">
                      {importError}
                    </div>
                  )}
                </div>

                <div className="pt-4 border-t border-slate-100 dark:border-slate-800 space-y-3">
                  <div className="text-sm font-black text-slate-900 dark:text-slate-100">إدارة وتصفير السجلات</div>
                  <div className="flex flex-wrap items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setConfirmAction(confirmAction === 'assistant' ? null : 'assistant')}
                      className="px-4 py-2 rounded-2xl border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 hover:bg-slate-50 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-200 font-extrabold text-xs transition"
                    >
                      مسح محادثات المساعد الذكي
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction(confirmAction === 'saved' ? null : 'saved')}
                      className="px-4 py-2 rounded-2xl border border-amber-300 dark:border-amber-700 bg-amber-50 dark:bg-amber-950/40 hover:bg-amber-100 dark:hover:bg-amber-900/50 text-amber-900 dark:text-amber-300 font-extrabold text-xs transition"
                    >
                      مسح الأسئلة والاختبارات المحفوظة
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmAction(confirmAction === 'reset' ? null : 'reset')}
                      className="px-4 py-2 rounded-2xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 hover:bg-rose-100 dark:hover:bg-rose-900/50 text-rose-700 dark:text-rose-300 font-extrabold text-xs transition"
                    >
                      تصفير كامل الإنجازات والإعدادات
                    </button>
                  </div>

                  {confirmAction && (
                    <div className="rounded-2xl border border-rose-200 dark:border-rose-800 bg-rose-50/70 dark:bg-rose-950/40 p-4 flex flex-wrap items-center justify-between gap-3">
                      <div className="text-xs font-bold text-rose-800 dark:text-rose-200">
                        {confirmAction === 'assistant'
                          ? 'سيتم حذف سجل محادثات المساعد الذكي المحفوظة في متصفحك. هل تريد المتابعة؟'
                          : confirmAction === 'saved'
                            ? 'سيتم حذف جميع الأسئلة والاختبارات المحفوظة مع بقاء أوسمتك وإعداداتك. هل تريد المتابعة؟'
                            : 'تحذير: سيتم تصفير الأوسمة وسلسلة سؤال اليوم والمحفوظات وإعادة الإعدادات للوضع الافتراضي.'}
                      </div>
                      <div className="flex items-center gap-2 shrink-0">
                        <button
                          type="button"
                          onClick={() => setConfirmAction(null)}
                          className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold"
                        >
                          إلغاء
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            if (confirmAction === 'assistant') onClearAssistantHistory();
                            else if (confirmAction === 'saved') onClearSavedCollections();
                            else onResetAllData();
                            setConfirmAction(null);
                          }}
                          className="px-3.5 py-1.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-black"
                        >
                          تأكيد التنفيذ
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
