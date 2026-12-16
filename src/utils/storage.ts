import { createGeneralCurriculumSelection } from '../data/curricula';
import {
  AchievementMetrics,
  AssistantMessage,
  AuthSyncMeta,
  ChallengeDifficultyChoice,
  CurriculumSelectionState,
  DailyState,
  ExamDifficultyChoice,
  GlobalSettings,
  NormalizedQuestion,
  QuranReciterConfig,
  QuranReciterId,
  SavedExamSummary,
  SavedQuestionItem,
  ShuffledQuestion,
  SiteSettings,
  StageSettings,
  SubjectKey,
} from '../types';
import {
  DEFAULT_GLOBAL_SETTINGS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_STAGE_SETTINGS,
  getQuranReciterConfig,
  isQuranReciterId,
  QURAN_RECITERS,
  sanitizeGlobalSettings,
  sanitizeStageSettings,
  SiteBackupPayload,
} from './storageValidation';

export type { QuranReciterConfig, QuranReciterId, SiteBackupPayload };
export {
  DEFAULT_GLOBAL_SETTINGS,
  DEFAULT_SITE_SETTINGS,
  DEFAULT_STAGE_SETTINGS,
  getQuranReciterConfig,
  isQuranReciterId,
  QURAN_RECITERS,
  sanitizeGlobalSettings,
  sanitizeStageSettings,
};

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
  ACHIEVEMENT_SOUND: 'mraj3aty_achievement_sound_v1',
  SITE_SETTINGS: 'mraj3aty_site_settings_v1',
  GLOBAL_SETTINGS: 'mraj3aty_global_settings_v1',
  STAGE_SETTINGS: 'mraj3aty_stage_settings_v1',
  CURRICULUM_SELECTION: 'mraj3aty_curriculum_selection_v1',
  AUTH_SYNC_META: 'mraj3aty_auth_sync_meta_v1',
  PERF_ATTEMPTS: 'mraj3aty_perf_attempts_v1',
  PERF_GOALS: 'mraj3aty_perf_goals_v1',
  PERF_OUTBOX_PREFIX: 'mraj3aty_perf_outbox_v1_',
  PERF_CACHE_PREFIX: 'mraj3aty_perf_cache_v1_',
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
      quran: Number(parsed?.quran) || 0,
      digital_tech: Number(parsed?.digital_tech) || 0,
      math: Number(parsed?.math) || 0,
    };
  } catch {
    return { biology: 0, kifayat: 0, chemistry: 0, english: 0, critical_thinking: 0, quran: 0, digital_tech: 0, math: 0 };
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
          quran: Math.max(Number(parsed.examsCompleted?.quran) || 0, legacyStats.quran),
          digital_tech: Math.max(Number(parsed.examsCompleted?.digital_tech) || 0, legacyStats.digital_tech),
          math: Math.max(Number(parsed.examsCompleted?.math) || 0, legacyStats.math),
        },
        challengesCompleted: {
          biology: Number(parsed.challengesCompleted?.biology) || 0,
          kifayat: Number(parsed.challengesCompleted?.kifayat) || 0,
          chemistry: Number(parsed.challengesCompleted?.chemistry) || 0,
          english: Number(parsed.challengesCompleted?.english) || 0,
          critical_thinking: Number(parsed.challengesCompleted?.critical_thinking) || 0,
          quran: Number(parsed.challengesCompleted?.quran) || 0,
          digital_tech: Number(parsed.challengesCompleted?.digital_tech) || 0,
          math: Number(parsed.challengesCompleted?.math) || 0,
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
    challengesCompleted: {
      biology: 0,
      kifayat: 0,
      chemistry: 0,
      english: 0,
      critical_thinking: 0,
      quran: 0,
      digital_tech: 0,
      math: 0,
    },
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

// Quran reciters & validation live in storageValidation.ts and are re-exported above.

export function getPreferredQuranReciter(): QuranReciterId {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.QURAN_RECITER);
    return isQuranReciterId(val) ? val : 'luhaidan';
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

export function getSavedAssistantMessages(): AssistantMessage[] {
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

export function saveAssistantMessages(messages: AssistantMessage[]): void {
  try {
    const clean = messages.filter((m) => m.text.trim()).slice(-24);
    localStorage.setItem(STORAGE_KEYS.ASSISTANT_HISTORY, JSON.stringify(clean));
  } catch {
    // ignore storage errors
  }
}

// Settings defaults & sanitizers live in storageValidation.ts and are re-exported above.

export function getGlobalSettings(): GlobalSettings {
  try {
    const splitRaw = localStorage.getItem(STORAGE_KEYS.GLOBAL_SETTINGS);
    if (splitRaw) {
      return sanitizeGlobalSettings(JSON.parse(splitRaw));
    }
    const legacyRaw = localStorage.getItem(STORAGE_KEYS.SITE_SETTINGS);
    if (legacyRaw) {
      return sanitizeGlobalSettings(JSON.parse(legacyRaw));
    }
    return DEFAULT_GLOBAL_SETTINGS;
  } catch {
    return DEFAULT_GLOBAL_SETTINGS;
  }
}

export function saveGlobalSettings(settings: GlobalSettings): void {
  const clean = sanitizeGlobalSettings(settings);
  try {
    localStorage.setItem(STORAGE_KEYS.GLOBAL_SETTINGS, JSON.stringify(clean));
    const merged: SiteSettings = { ...clean, ...getStageSettings() };
    localStorage.setItem(STORAGE_KEYS.SITE_SETTINGS, JSON.stringify(merged));
    applySiteSettingsToDom(merged);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mraj3aty:settings-updated', { detail: merged }));
    }
  } catch {
    // ignore storage errors
  }
}

export function getStageSettings(): StageSettings {
  try {
    const splitRaw = localStorage.getItem(STORAGE_KEYS.STAGE_SETTINGS);
    if (splitRaw) {
      return sanitizeStageSettings(JSON.parse(splitRaw));
    }
    const legacyRaw = localStorage.getItem(STORAGE_KEYS.SITE_SETTINGS);
    if (legacyRaw) {
      return sanitizeStageSettings(JSON.parse(legacyRaw));
    }
    return DEFAULT_STAGE_SETTINGS;
  } catch {
    return DEFAULT_STAGE_SETTINGS;
  }
}

export function saveStageSettings(settings: StageSettings): void {
  const clean = sanitizeStageSettings(settings);
  try {
    localStorage.setItem(STORAGE_KEYS.STAGE_SETTINGS, JSON.stringify(clean));
    const merged: SiteSettings = { ...getGlobalSettings(), ...clean };
    localStorage.setItem(STORAGE_KEYS.SITE_SETTINGS, JSON.stringify(merged));
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mraj3aty:settings-updated', { detail: merged }));
    }
  } catch {
    // ignore storage errors
  }
}

export function resetStageSettings(): SiteSettings {
  saveStageSettings(DEFAULT_STAGE_SETTINGS);
  return { ...getGlobalSettings(), ...DEFAULT_STAGE_SETTINGS };
}

export function getSiteSettings(): SiteSettings {
  return {
    ...getGlobalSettings(),
    ...getStageSettings(),
  };
}

export function saveSiteSettings(settings: SiteSettings): void {
  const cleanGlobal = sanitizeGlobalSettings(settings);
  const cleanStage = sanitizeStageSettings(settings);
  const merged: SiteSettings = { ...cleanGlobal, ...cleanStage };
  try {
    localStorage.setItem(STORAGE_KEYS.GLOBAL_SETTINGS, JSON.stringify(cleanGlobal));
    localStorage.setItem(STORAGE_KEYS.STAGE_SETTINGS, JSON.stringify(cleanStage));
    localStorage.setItem(STORAGE_KEYS.SITE_SETTINGS, JSON.stringify(merged));
    applySiteSettingsToDom(merged);
    if (typeof window !== 'undefined') {
      window.dispatchEvent(new CustomEvent('mraj3aty:settings-updated', { detail: merged }));
    }
  } catch {
    // ignore storage errors
  }
}

export function getCurriculumSelection(): CurriculumSelectionState {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.CURRICULUM_SELECTION);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown> | null;
      if (parsed && parsed.mode === 'general' && typeof parsed.verifiedAt === 'string') {
        return createGeneralCurriculumSelection(parsed.verifiedAt);
      }
      // ترقية أي اختيار مدرسة قديم مخزّن محلياً إلى المنهج العام الموحّد تلقائياً
      const upgraded = createGeneralCurriculumSelection();
      localStorage.setItem(STORAGE_KEYS.CURRICULUM_SELECTION, JSON.stringify(upgraded));
      return upgraded;
    }
  } catch {
    // ignore storage errors
  }
  return createGeneralCurriculumSelection();
}

export function saveCurriculumSelection(selection: CurriculumSelectionState): void {
  try {
    localStorage.setItem(STORAGE_KEYS.CURRICULUM_SELECTION, JSON.stringify(selection));
  } catch {
    // ignore storage errors
  }
}

export function clearCurriculumSelection(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.CURRICULUM_SELECTION);
  } catch {
    // ignore storage errors
  }
}

export function applySiteSettingsToDom(settings: Pick<GlobalSettings, 'themeMode' | 'fontSize' | 'reducedMotion'>): void {
  if (typeof document === 'undefined') return;
  const root = document.documentElement;
  root.classList.toggle('dark', settings.themeMode === 'dark');
  root.classList.toggle('reduce-motion', settings.reducedMotion);
  root.style.fontSize =
    settings.fontSize === 'xlarge' ? '18.5px' : settings.fontSize === 'large' ? '17.25px' : '16px';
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

export function getAuthSyncMeta(): AuthSyncMeta | null {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.AUTH_SYNC_META);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<AuthSyncMeta>;
    if (!parsed || typeof parsed.lastSyncedUid !== 'string' || !parsed.lastSyncedUid) return null;
    return {
      lastSyncedUid: parsed.lastSyncedUid,
      lastSyncedAt: typeof parsed.lastSyncedAt === 'string' ? parsed.lastSyncedAt : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveAuthSyncMeta(uid: string): void {
  try {
    const meta: AuthSyncMeta = {
      lastSyncedUid: uid,
      lastSyncedAt: new Date().toISOString(),
    };
    localStorage.setItem(STORAGE_KEYS.AUTH_SYNC_META, JSON.stringify(meta));
  } catch {
    // ignore storage errors
  }
}

export function clearAuthSyncMeta(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.AUTH_SYNC_META);
  } catch {
    // ignore
  }
}

export function hasGuestPerformanceAttempts(): boolean {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.PERF_ATTEMPTS) || '[]');
    return Array.isArray(parsed) && parsed.length > 0;
  } catch {
    return false;
  }
}

export function getGuestPerformanceAttemptsCount(): number {
  try {
    const parsed = JSON.parse(localStorage.getItem(STORAGE_KEYS.PERF_ATTEMPTS) || '[]');
    return Array.isArray(parsed) ? parsed.length : 0;
  } catch {
    return 0;
  }
}

export function hasGuestLocalStudyData(): boolean {
  const savedQ = getSavedQuestions().length;
  const savedE = getSavedExams().length;
  const unlocked = Object.keys(getUnlockedAchievements()).length;
  const daily = getDailyStorageState();
  const metrics = getAchievementMetrics();
  const glossarySaved = getSavedGlossaryTerms().length;
  const glossaryMastered = getMasteredGlossaryTerms().length;
  const guestPerfAttempts = hasGuestPerformanceAttempts();

  return (
    savedQ > 0 ||
    savedE > 0 ||
    unlocked > 0 ||
    daily.streak > 0 ||
    Boolean(daily.lastAnsweredDate) ||
    metrics.totalQuestionsAnswered > 0 ||
    metrics.hardExamsPassedCount > 0 ||
    glossarySaved > 0 ||
    glossaryMastered > 0 ||
    guestPerfAttempts
  );
}

export function clearGuestLocalStudyData(): void {
  try {
    localStorage.removeItem(STORAGE_KEYS.SAVED_QUESTIONS);
    localStorage.removeItem(STORAGE_KEYS.SAVED_EXAMS);
    localStorage.removeItem(STORAGE_KEYS.DAILY_STATE);
    localStorage.removeItem(STORAGE_KEYS.ACHIEVEMENTS);
    localStorage.removeItem(STORAGE_KEYS.STATS);
    localStorage.removeItem(STORAGE_KEYS.ACHIEVEMENT_METRICS);
    localStorage.removeItem(STORAGE_KEYS.GLOSSARY_SAVED);
    localStorage.removeItem(STORAGE_KEYS.GLOSSARY_MASTERED);
    localStorage.removeItem(STORAGE_KEYS.PERF_ATTEMPTS);
    localStorage.removeItem(STORAGE_KEYS.PERF_GOALS);
  } catch {
    // ignore
  }
}


