import {
  AchievementMetrics,
  ChallengeDifficultyChoice,
  DailyState,
  ExamDifficultyChoice,
  NormalizedQuestion,
  SavedExamSummary,
  SavedQuestionItem,
  ShuffledQuestion,
  SiteSettings,
  SubjectKey,
} from '../types';

export const STORAGE_KEYS = {
  SAVED_QUESTIONS: 'mraj3aty_saved_questions_v1',
  SAVED_EXAMS: 'mraj3aty_saved_exams_v1',
  DAILY_STATE: 'mraj3aty_daily_state_v1',
  ACHIEVEMENTS: 'mraj3aty_achievements_v1',
  STATS: 'mraj3aty_stats_v1',
  GLOSSARY_SAVED: 'mraj3aty_glossary_saved_v1',
  GLOSSARY_MASTERED: 'mraj3aty_glossary_mastered_v1',
  QURAN_RECITER: 'mraj3aty_quran_reciter_v1',
  ASSISTANT_HISTORY: 'mraj3aty_assistant_history_v1',
  ACHIEVEMENT_METRICS: 'mraj3aty_achievement_metrics_v1',
  SITE_SETTINGS: 'mraj3aty_site_settings_v1',
} as const;

export function shuffleArray<T>(arr: T[]): T[] {
  const copy = [...arr];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

export function prepareShuffledQuestion(rawQ: NormalizedQuestion): ShuffledQuestion {
  const indexedOptions = rawQ.options.map((text, idx) => ({
    text,
    isCorrect: idx === rawQ.answer,
  }));
  const shuffled = shuffleArray(indexedOptions);
  return {
    ...rawQ,
    shuffledOptions: shuffled.map((o) => o.text),
    shuffledAnswerIndex: shuffled.findIndex((o) => o.isCorrect),
  };
}

export function dedupeQuestions(questions: NormalizedQuestion[]): NormalizedQuestion[] {
  const seenIds = new Set<string>();
  const seenStems = new Set<string>();
  const result: NormalizedQuestion[] = [];
  for (const q of questions) {
    const normStem = q.q.trim().replace(/\s+/g, ' ');
    if (seenIds.has(q.id) || seenStems.has(normStem)) continue;
    seenIds.add(q.id);
    seenStems.add(normStem);
    result.push(q);
  }
  return result;
}

/**
 * Selects up to targetCount questions distributed fairly across all active periods
 * (e.g. period1, period2, final in unified Final exams) and across lessons within each period,
 * while strictly respecting the chosen difficulty (or balancing easy/medium/hard evenly).
 */
export function selectBalancedExamQuestions(
  pool: NormalizedQuestion[],
  targetCount: number,
  difficulty: ExamDifficultyChoice | ChallengeDifficultyChoice,
): NormalizedQuestion[] {
  const uniquePool = dedupeQuestions(pool);
  if (uniquePool.length === 0 || targetCount <= 0) return [];

  const isBalancedMixed = difficulty === 'random' || difficulty === 'mixed';
  const filteredPool = isBalancedMixed
    ? uniquePool
    : uniquePool.filter((q) => q.difficulty === difficulty);

  if (filteredPool.length === 0) return [];
  const cap = Math.min(targetCount, filteredPool.length);

  // Organize questions by period -> lessonId so multi-period exams (Final / Full / Comprehensive)
  // always draw from every present section before repeating a section.
  const canonicalPeriodOrder: ('period1' | 'period2' | 'final' | 'comprehensive')[] = [
    'period1',
    'period2',
    'final',
    'comprehensive',
  ];
  const activePeriods = canonicalPeriodOrder.filter((p) => filteredPool.some((q) => q.period === p));
  if (activePeriods.length === 0) return [];

  const diffOrder: ('easy' | 'medium' | 'hard')[] = ['easy', 'medium', 'hard'];

  type LessonQueueEntry = {
    lessonId: string;
    easy: NormalizedQuestion[];
    medium: NormalizedQuestion[];
    hard: NormalizedQuestion[];
    all: NormalizedQuestion[];
  };

  const periodQueues = new Map<string, { lessons: LessonQueueEntry[]; cursor: number }>();

  for (const period of activePeriods) {
    const periodQs = filteredPool.filter((q) => q.period === period);
    const lessonMap = new Map<string, NormalizedQuestion[]>();
    for (const q of periodQs) {
      const arr = lessonMap.get(q.lessonId) || [];
      arr.push(q);
      lessonMap.set(q.lessonId, arr);
    }
    const shuffledLessonIds = shuffleArray(Array.from(lessonMap.keys()));
    const lessons: LessonQueueEntry[] = shuffledLessonIds.map((lid) => {
      const qs = lessonMap.get(lid) || [];
      return {
        lessonId: lid,
        easy: shuffleArray(qs.filter((q) => q.difficulty === 'easy')),
        medium: shuffleArray(qs.filter((q) => q.difficulty === 'medium')),
        hard: shuffleArray(qs.filter((q) => q.difficulty === 'hard')),
        all: shuffleArray(qs),
      };
    });
    periodQueues.set(period, { lessons, cursor: 0 });
  }

  const chosen: NormalizedQuestion[] = [];
  let diffStep = 0;

  while (chosen.length < cap) {
    let pickedAnyInRound = false;
    for (const period of activePeriods) {
      if (chosen.length >= cap) break;
      const pQueue = periodQueues.get(period)!;
      const totalLessons = pQueue.lessons.length;
      if (totalLessons === 0) continue;

      let picked: NormalizedQuestion | undefined;
      for (let attempt = 0; attempt < totalLessons; attempt++) {
        const idx = (pQueue.cursor + attempt) % totalLessons;
        const entry = pQueue.lessons[idx];

        if (isBalancedMixed) {
          const preferred = diffOrder[diffStep % 3];
          const fallbackOrder = [preferred, ...diffOrder.filter((d) => d !== preferred)];
          for (const d of fallbackOrder) {
            if (entry[d].length > 0) {
              picked = entry[d].pop();
              break;
            }
          }
        } else if (entry.all.length > 0) {
          picked = entry.all.pop();
        }

        if (picked) {
          pQueue.cursor = (idx + 1) % totalLessons;
          break;
        }
      }

      if (picked) {
        chosen.push(picked);
        diffStep++;
        pickedAnyInRound = true;
      }
    }
    if (!pickedAnyInRound) break;
  }

  return chosen;
}

/**
 * Shuffles options for every question in an exam while guaranteeing:
 * 1) Equal/balanced distribution of correct answer slots across أ (0), ب (1), ج (2), د (3).
 * 2) Zero back-to-back identical correct answer slots across consecutive questions.
 * 3) Randomized distractor positions per attempt so order is never memorizable.
 */
export function prepareBalancedExamQuestions(questions: NormalizedQuestion[]): ShuffledQuestion[] {
  const n = questions.length;
  if (n === 0) return [];

  const slots: number[] = [];
  while (slots.length < n) {
    const remaining = n - slots.length;
    const block = shuffleArray([0, 1, 2, 3]);
    if (remaining >= 4) {
      if (slots.length > 0 && block[0] === slots[slots.length - 1]) {
        [block[0], block[1]] = [block[1], block[0]];
      }
      slots.push(...block);
    } else {
      const partial = block.slice(0, remaining);
      if (slots.length > 0 && partial[0] === slots[slots.length - 1]) {
        if (partial.length >= 2) {
          [partial[0], partial[1]] = [partial[1], partial[0]];
        } else {
          partial[0] = block[1];
        }
      }
      slots.push(...partial);
    }
  }

  return questions.map((rawQ, idx) => {
    const optCount = rawQ.options.length;
    if (optCount !== 4 || rawQ.answer < 0 || rawQ.answer >= 4) {
      return prepareShuffledQuestion(rawQ);
    }

    const targetSlot = slots[idx];
    const correctText = rawQ.options[rawQ.answer];
    const wrongTexts = shuffleArray(rawQ.options.filter((_, oIdx) => oIdx !== rawQ.answer));

    const shuffledOptions: string[] = [];
    let wrongPtr = 0;
    for (let s = 0; s < 4; s++) {
      if (s === targetSlot) {
        shuffledOptions.push(correctText);
      } else {
        shuffledOptions.push(wrongTexts[wrongPtr++]);
      }
    }

    return {
      ...rawQ,
      shuffledOptions,
      shuffledAnswerIndex: targetSlot,
    };
  });
}

export function getTodayKey(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function formatSecondsTime(sec: number): string {
  if (!sec || Number.isNaN(sec)) return '00:00';
  const m = Math.floor(sec / 60);
  const s = Math.floor(sec % 60);
  return `${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`;
}

export function getSavedQuestions(): SavedQuestionItem[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.SAVED_QUESTIONS) || '[]');
  } catch {
    return [];
  }
}

export function setSavedQuestions(list: SavedQuestionItem[]): void {
  localStorage.setItem(STORAGE_KEYS.SAVED_QUESTIONS, JSON.stringify(list));
}

export function getSavedExams(): SavedExamSummary[] {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.SAVED_EXAMS) || '[]');
  } catch {
    return [];
  }
}

export function setSavedExams(list: SavedExamSummary[]): void {
  localStorage.setItem(STORAGE_KEYS.SAVED_EXAMS, JSON.stringify(list));
}

export function getDailyStorageState(): DailyState {
  try {
    return JSON.parse(
      localStorage.getItem(STORAGE_KEYS.DAILY_STATE) ||
        '{"streak":0,"lastAnsweredDate":null,"todayAnswer":null,"todayQuestionId":null,"todayPeriod":"period1"}',
    );
  } catch {
    return {
      streak: 0,
      lastAnsweredDate: null,
      todayAnswer: null,
      todayQuestionId: null,
      todayPeriod: 'period1',
    };
  }
}

export function saveDailyStorageState(obj: DailyState): void {
  localStorage.setItem(STORAGE_KEYS.DAILY_STATE, JSON.stringify(obj));
}

export function getUnlockedAchievements(): Record<string, { unlockedAt: string }> {
  try {
    return JSON.parse(localStorage.getItem(STORAGE_KEYS.ACHIEVEMENTS) || '{}');
  } catch {
    return {};
  }
}

export function saveUnlockedAchievements(obj: Record<string, { unlockedAt: string }>): void {
  localStorage.setItem(STORAGE_KEYS.ACHIEVEMENTS, JSON.stringify(obj));
}

export function getSubjectStats(): Record<SubjectKey, number> {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.STATS) || '{}');
    return {
      biology: Number(parsed?.biology) || 0,
      kifayat: Number(parsed?.kifayat) || 0,
      chemistry: Number(parsed?.chemistry) || 0,
      english: Number(parsed?.english) || 0,
      critical_thinking: Number(parsed?.critical_thinking) || 0,
    };
  } catch {
    return { biology: 0, kifayat: 0, chemistry: 0, english: 0, critical_thinking: 0 };
  }
}

export function saveSubjectStats(stats: Record<SubjectKey, number>): void {
  localStorage.setItem(STORAGE_KEYS.STATS, JSON.stringify(stats));
}

export function getAchievementMetrics(): AchievementMetrics {
  const legacyStats = getSubjectStats();
  const glossaryCount = getMasteredGlossaryTerms().length;
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.ACHIEVEMENT_METRICS) || 'null');
    if (parsed && typeof parsed === 'object') {
      return {
        examsCompleted: {
          biology: Math.max(Number(parsed.examsCompleted?.biology) || 0, legacyStats.biology),
          kifayat: Math.max(Number(parsed.examsCompleted?.kifayat) || 0, legacyStats.kifayat),
          chemistry: Math.max(Number(parsed.examsCompleted?.chemistry) || 0, legacyStats.chemistry),
          english: Math.max(Number(parsed.examsCompleted?.english) || 0, legacyStats.english),
          critical_thinking: Math.max(
            Number(parsed.examsCompleted?.critical_thinking) || 0,
            legacyStats.critical_thinking,
          ),
        },
        challengesCompleted: {
          biology: Number(parsed.challengesCompleted?.biology) || 0,
          kifayat: Number(parsed.challengesCompleted?.kifayat) || 0,
          chemistry: Number(parsed.challengesCompleted?.chemistry) || 0,
          english: Number(parsed.challengesCompleted?.english) || 0,
          critical_thinking: Number(parsed.challengesCompleted?.critical_thinking) || 0,
        },
        totalCorrectAnswers: Number(parsed.totalCorrectAnswers) || 0,
        totalQuestionsAnswered: Number(parsed.totalQuestionsAnswered) || 0,
        hardExamsPassedCount: Number(parsed.hardExamsPassedCount) || 0,
        glossaryMasteredCount: Math.max(Number(parsed.glossaryMasteredCount) || 0, glossaryCount),
      };
    }
  } catch {
    // fallback below
  }
  return {
    examsCompleted: legacyStats,
    challengesCompleted: { biology: 0, kifayat: 0, chemistry: 0, english: 0, critical_thinking: 0 },
    totalCorrectAnswers: 0,
    totalQuestionsAnswered: 0,
    hardExamsPassedCount: 0,
    glossaryMasteredCount: glossaryCount,
  };
}

export function saveAchievementMetrics(metrics: AchievementMetrics): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ACHIEVEMENT_METRICS, JSON.stringify(metrics));
    saveSubjectStats(metrics.examsCompleted);
  } catch {
    // ignore storage errors
  }
}

export function getSavedGlossaryTerms(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.GLOSSARY_SAVED) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveGlossaryTerms(ids: string[]): void {
  localStorage.setItem(STORAGE_KEYS.GLOSSARY_SAVED, JSON.stringify(ids));
}

export function getMasteredGlossaryTerms(): string[] {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.GLOSSARY_MASTERED) || '[]');
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export function saveMasteredGlossaryTerms(ids: string[]): void {
  localStorage.setItem(STORAGE_KEYS.GLOSSARY_MASTERED, JSON.stringify(ids));
}

export type QuranReciterId = 'luhaidan' | 'dosari';

export function getPreferredQuranReciter(): QuranReciterId {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.QURAN_RECITER);
    return val === 'dosari' ? 'dosari' : 'luhaidan';
  } catch {
    return 'luhaidan';
  }
}

export function savePreferredQuranReciter(id: QuranReciterId): void {
  try {
    localStorage.setItem(STORAGE_KEYS.QURAN_RECITER, id);
  } catch {
    // ignore storage errors
  }
}

export function getSavedAssistantMessages(): { id: string; sender: 'bot' | 'user'; text: string }[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.ASSISTANT_HISTORY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (m) => m && (m.sender === 'bot' || m.sender === 'user') && typeof m.text === 'string' && m.text.trim(),
    );
  } catch {
    return [];
  }
}

export function saveAssistantMessages(messages: { id: string; sender: 'bot' | 'user'; text: string; isError?: boolean }[]): void {
  try {
    const clean = messages.filter((m) => !m.isError && m.text.trim()).slice(-24);
    localStorage.setItem(STORAGE_KEYS.ASSISTANT_HISTORY, JSON.stringify(clean));
  } catch {
    // ignore storage errors
  }
}

export function generateScopedSiteAssistantReply(q: string): string {
  const lower = q.toLowerCase();
  if (lower.includes('أقسام') || lower.includes('كيف يعمل') || lower.includes('المواد')) {
    return 'يضم موقع «مراجعاتي | Mraj3aty» خمس مواد رئيسية: الأحياء 1، الكفايات اللغوية 1، الكيمياء 1، واللغة الإنجليزية Mega Goal 1 (بثلاث فترات لكل منها: الأولى والثانية والنهائية الشاملة)، ومادة التفكير الناقد (بنظامي الفترة الشاملة والتحديد الحر)، بالإضافة إلى سؤال اليوم المتجدد، واختبار التحدي من 100، وقاموس المصطلحات، ونظام الإنجازات والأوسمة.';
  }
  if (lower.includes('حفظ') || lower.includes('محفوظ')) {
    return 'أثناء حل أي اختبار اضغط على زر «حفظ» بجانب السؤال لحفظه في «الأسئلة المحفوظة»، وبعد إنهاء الاختبار اضغط على «حفظ الاختبار» لحفظ النتيجة في «الاختبارات المحفوظة» من القائمة العلوية ☰.';
  }
  if (lower.includes('أعد') || lower.includes('المدرسة') || lower.includes('طلاب') || lower.includes('من')) {
    return 'تم إعداد وتطوير منصة «مراجعاتي | Mraj3aty» بواسطة الطلاب: نبراس قاسم - عبدالغفار نضال - إبراهيم محسن، في ثانوية الشيخ محمد بن إبراهيم - إدارة تعليم الرياض.';
  }
  if (lower.includes('تحدي')) {
    return '«اختبار التحدي» هو اختبار مستقل درجته من 100 يتيح لك اختيار المادة والفترة ومستوى الصعوبة، مع أسئلة متجددة وتصحيح تفصيلي في النهاية.';
  }
  if (lower.includes('قرآن') || lower.includes('اللحيدان') || lower.includes('الدوسري') || lower.includes('قارئ')) {
    return 'يتوفر في أسفل يمين الشاشة مشغل القرآن الكريم كاملاً (114 سورة) بصوت القارئ الشيخ محمد اللحيدان والقارئ الشيخ ياسر الدوسري، ويمكنك التبديل بينهما بسهولة أثناء المراجعة والاختبارات.';
  }
  return 'أنا مخصص للإجابة عن استفسارات استخدام موقع «مراجعاتي | Mraj3aty» وأقسامه ومواده وطريقة حفظ الأسئلة والاختبارات. يمكنك سؤالي عن المواد، سؤال اليوم، اختبار التحدي، القاموس، أو الإنجازات.';
}

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  themeMode: 'light',
  fontSize: 'normal',
  reducedMotion: false,
  defaultInstantFeedback: true,
  defaultQuestionCount: 10,
  defaultDurationMinutes: 30,
  defaultNoTimer: false,
  showDifficultyBadge: true,
  englishAudioSpeed: 'normal',
  autoPlayEnglishAudio: false,
};

export function getSiteSettings(): SiteSettings {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.SITE_SETTINGS);
    if (!raw) return DEFAULT_SITE_SETTINGS;
    const p = JSON.parse(raw);
    if (!p || typeof p !== 'object') return DEFAULT_SITE_SETTINGS;
    return {
      themeMode: p.themeMode === 'dark' ? 'dark' : 'light',
      fontSize: p.fontSize === 'large' || p.fontSize === 'xlarge' ? p.fontSize : 'normal',
      reducedMotion: Boolean(p.reducedMotion),
      defaultInstantFeedback: p.defaultInstantFeedback !== false,
      defaultQuestionCount: [5, 10, 15, 20].includes(Number(p.defaultQuestionCount))
        ? Number(p.defaultQuestionCount)
        : 10,
      defaultDurationMinutes: [15, 30, 45, 60].includes(Number(p.defaultDurationMinutes))
        ? Number(p.defaultDurationMinutes)
        : 30,
      defaultNoTimer: Boolean(p.defaultNoTimer),
      showDifficultyBadge: p.showDifficultyBadge !== false,
      englishAudioSpeed: p.englishAudioSpeed === 'slow' ? 'slow' : 'normal',
      autoPlayEnglishAudio: Boolean(p.autoPlayEnglishAudio),
    };
  } catch {
    return DEFAULT_SITE_SETTINGS;
  }
}

export function saveSiteSettings(settings: SiteSettings): void {
  try {
    localStorage.setItem(STORAGE_KEYS.SITE_SETTINGS, JSON.stringify(settings));
    applySiteSettingsToDom(settings);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mraj3aty:settings-updated', { detail: settings }));
    }
  } catch {
    // ignore storage errors
  }
}

export function applySiteSettingsToDom(settings: SiteSettings): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', settings.themeMode === 'dark');
  root.classList.toggle('reduce-motion', settings.reducedMotion);
  root.style.fontSize =
    settings.fontSize === 'xlarge' ? '18.5px' : settings.fontSize === 'large' ? '17.25px' : '16px';
}

export interface SiteBackupPayload {
  app: 'mraj3aty';
  version: number;
  exportedAt: string;
  settings: SiteSettings;
  quranReciter: QuranReciterId;
  achievementSoundEnabled: boolean;
  savedQuestions: SavedQuestionItem[];
  savedExams: SavedExamSummary[];
  dailyState: DailyState;
  unlockedAchievements: Record<string, { unlockedAt: string }>;
  achievementMetrics: AchievementMetrics;
  glossarySaved: string[];
  glossaryMastered: string[];
}

export function buildSiteBackupPayload(achievementSoundEnabled: boolean): SiteBackupPayload {
  return {
    app: 'mraj3aty',
    version: 1,
    exportedAt: new Date().toISOString(),
    settings: getSiteSettings(),
    quranReciter: getPreferredQuranReciter(),
    achievementSoundEnabled,
    savedQuestions: getSavedQuestions(),
    savedExams: getSavedExams(),
    dailyState: getDailyStorageState(),
    unlockedAchievements: getUnlockedAchievements(),
    achievementMetrics: getAchievementMetrics(),
    glossarySaved: getSavedGlossaryTerms(),
    glossaryMastered: getMasteredGlossaryTerms(),
  };
}

export function clearAssistantHistory(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.ASSISTANT_HISTORY);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mraj3aty:assistant-cleared'));
    }
  } catch {
    // ignore
  }
}

