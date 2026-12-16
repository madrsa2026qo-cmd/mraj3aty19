import { ACHIEVEMENTS_CATALOG, LESSONS_DATA } from '../data/curriculum';
import {
  AchievementMetrics,
  DailyState,
  QuestionMedia,
  SavedExamSummary,
  SavedQuestionItem,
  SubjectKey,
} from '../types';
import { sanitizeQuestionMedia } from './questionMedia';
import {
  DEFAULT_SITE_SETTINGS,
  isQuranReciterId,
  sanitizeGlobalSettings,
  sanitizeStageSettings,
  SiteBackupPayload,
} from './storageValidation';

const VALID_SUBJECTS: SubjectKey[] = [
  'biology',
  'kifayat',
  'chemistry',
  'english',
  'critical_thinking',
  'quran',
  'digital_tech',
  'math',
];

const VALID_ACHIEVEMENT_IDS = new Set(ACHIEVEMENTS_CATALOG.map((a) => a.id));

function isValidSubject(val: unknown): val is SubjectKey {
  return typeof val === 'string' && (VALID_SUBJECTS as string[]).includes(val);
}

function clampInt(val: unknown, min: number, max: number): number {
  const num = Number(val);
  if (!Number.isFinite(num)) return min;
  return Math.max(min, Math.min(max, Math.floor(num)));
}

function sanitizeCounterMap(raw: unknown): Record<SubjectKey, number> {
  const obj = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  return {
    biology: clampInt(obj.biology, 0, 100000),
    kifayat: clampInt(obj.kifayat, 0, 100000),
    chemistry: clampInt(obj.chemistry, 0, 100000),
    english: clampInt(obj.english, 0, 100000),
    critical_thinking: clampInt(obj.critical_thinking, 0, 100000),
    quran: clampInt(obj.quran, 0, 100000),
    digital_tech: clampInt(obj.digital_tech, 0, 100000),
    math: clampInt(obj.math, 0, 100000),
  };
}

export function sanitizeSavedQuestions(raw: unknown): SavedQuestionItem[] {
  if (!Array.isArray(raw)) return [];
  const clean: SavedQuestionItem[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (clean.length >= 500) break;
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    if (
      typeof r.id !== 'string' ||
      !r.id.trim() ||
      !isValidSubject(r.subject) ||
      typeof r.q !== 'string' ||
      !r.q.trim() ||
      typeof r.correctOption !== 'string' ||
      !r.correctOption.trim()
    ) {
      continue;
    }
    const id = r.id.trim().slice(0, 80);
    if (seen.has(id)) continue;
    seen.add(id);
    const media = sanitizeQuestionMedia(r.media, id);
    clean.push({
      id,
      subject: r.subject,
      subjectName: typeof r.subjectName === 'string' && r.subjectName.trim() ? r.subjectName.trim().slice(0, 80) : r.subject,
      lessonTitle: typeof r.lessonTitle === 'string' && r.lessonTitle.trim() ? r.lessonTitle.trim().slice(0, 180) : 'درس',
      q: r.q.trim().slice(0, 1000),
      correctOption: r.correctOption.trim().slice(0, 500),
      explanation: typeof r.explanation === 'string' ? r.explanation.trim().slice(0, 1500) : '',
      ...(media ? { media } : {}),
    });
  }
  return clean;
}

/**
 * Re-attaches sanitized `media` to SavedQuestionItem entries (for example when hydrated from
 * Firestore where `firestore.rules` strictly permits 8 text fields without a `media` map).
 * Resolves via stable `question.id` (or normalized `subject::q`) against `LESSONS_DATA` and
 * an optional local cached `SavedQuestionItem[]`.
 */
export function hydrateSavedQuestionsMedia(
  items: SavedQuestionItem[],
  localFallbackItems: SavedQuestionItem[] = [],
  curriculumLessons = LESSONS_DATA,
): SavedQuestionItem[] {
  const byId = new Map<string, QuestionMedia>();
  const byText = new Map<string, QuestionMedia>();

  for (const lesson of curriculumLessons) {
    for (const q of lesson.questions) {
      if (!q.media) continue;
      const cleanMedia = sanitizeQuestionMedia(q.media, q.id);
      if (!cleanMedia) continue;
      byId.set(q.id, cleanMedia);
      const normKey = `${lesson.subject}::${q.q.trim().replace(/\s+/g, ' ')}`;
      byText.set(normKey, cleanMedia);
    }
  }

  for (const local of localFallbackItems) {
    if (!local.media) continue;
    if (!byId.has(local.id)) {
      const cleanMedia = sanitizeQuestionMedia(local.media, local.id);
      if (cleanMedia) byId.set(local.id, cleanMedia);
    }
  }

  return items.map((item) => {
    if (item.media) {
      const validOwn = sanitizeQuestionMedia(item.media, item.id);
      return validOwn ? { ...item, media: validOwn } : { ...item, media: undefined };
    }
    const normKey = `${item.subject}::${item.q.trim().replace(/\s+/g, ' ')}`;
    const matched = byId.get(item.id) || byText.get(normKey);
    if (!matched) return item;
    const bound = sanitizeQuestionMedia({ ...matched, questionId: item.id }, item.id);
    return bound ? { ...item, media: bound } : item;
  });
}

export function sanitizeSavedExams(raw: unknown): SavedExamSummary[] {
  if (!Array.isArray(raw)) return [];
  const clean: SavedExamSummary[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (clean.length >= 200) break;
    if (!item || typeof item !== 'object') continue;
    const r = item as Record<string, unknown>;
    if (typeof r.id !== 'string' || !r.id.trim() || !isValidSubject(r.subject)) continue;
    const total = clampInt(r.total, 1, 200);
    const correct = clampInt(r.correct, 0, total);
    const percentage = Math.round((correct / total) * 100);
    const id = r.id.trim().slice(0, 64);
    if (seen.has(id)) continue;
    seen.add(id);
    clean.push({
      id,
      date: typeof r.date === 'string' && r.date.trim() ? r.date.trim().slice(0, 40) : '',
      subject: r.subject,
      subjectName: typeof r.subjectName === 'string' && r.subjectName.trim() ? r.subjectName.trim().slice(0, 80) : r.subject,
      correct,
      total,
      percentage,
    });
  }
  return clean;
}

export function sanitizeDailyState(raw: unknown): DailyState {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const todayPeriod = r.todayPeriod === 'period2' || r.todayPeriod === 'custom' ? r.todayPeriod : 'period1';
  return {
    streak: clampInt(r.streak, 0, 3650),
    lastAnsweredDate: typeof r.lastAnsweredDate === 'string' ? r.lastAnsweredDate.slice(0, 20) : null,
    todayAnswer: r.todayAnswer === null || r.todayAnswer === undefined ? null : clampInt(r.todayAnswer, 0, 5),
    todayQuestionId: typeof r.todayQuestionId === 'string' ? r.todayQuestionId.slice(0, 80) : null,
    todayPeriod,
  };
}

export function sanitizeUnlockedAchievements(raw: unknown): Record<string, { unlockedAt: string }> {
  if (!raw || typeof raw !== 'object') return {};
  const obj = raw as Record<string, unknown>;
  const clean: Record<string, { unlockedAt: string }> = {};
  for (const [key, val] of Object.entries(obj)) {
    if (!VALID_ACHIEVEMENT_IDS.has(key)) continue;
    if (!val || typeof val !== 'object') continue;
    const unlockedAt = (val as { unlockedAt?: unknown }).unlockedAt;
    clean[key] = {
      unlockedAt: typeof unlockedAt === 'string' && unlockedAt.trim() ? unlockedAt.trim().slice(0, 32) : '',
    };
  }
  return clean;
}

export function sanitizeGlossaryKeys(raw: unknown): string[] {
  if (!Array.isArray(raw)) return [];
  const clean: string[] = [];
  const seen = new Set<string>();
  for (const item of raw) {
    if (clean.length >= 500) break;
    if (typeof item !== 'string') continue;
    const trimmed = item.trim().slice(0, 160);
    if (!trimmed || seen.has(trimmed)) continue;
    seen.add(trimmed);
    clean.push(trimmed);
  }
  return clean;
}

export function sanitizeAchievementMetrics(raw: unknown, masteredCountHint = 0): AchievementMetrics {
  const r = raw && typeof raw === 'object' ? (raw as Record<string, unknown>) : {};
  const totalQuestionsAnswered = clampInt(r.totalQuestionsAnswered, 0, 500000);
  const totalCorrectAnswers = Math.min(clampInt(r.totalCorrectAnswers, 0, 500000), totalQuestionsAnswered);
  return {
    examsCompleted: sanitizeCounterMap(r.examsCompleted),
    challengesCompleted: sanitizeCounterMap(r.challengesCompleted),
    totalCorrectAnswers,
    totalQuestionsAnswered,
    hardExamsPassedCount: clampInt(r.hardExamsPassedCount, 0, 100000),
    glossaryMasteredCount: Math.max(clampInt(r.glossaryMasteredCount, 0, 500), clampInt(masteredCountHint, 0, 500)),
  };
}

export function sanitizeBackupPayload(raw: unknown): SiteBackupPayload | null {
  if (!raw || typeof raw !== 'object') return null;
  const p = raw as Record<string, unknown>;
  if (p.app !== 'mraj3aty' || !p.settings || typeof p.settings !== 'object') {
    return null;
  }

  const glossarySaved = sanitizeGlossaryKeys(p.glossarySaved);
  const glossaryMastered = sanitizeGlossaryKeys(p.glossaryMastered);

  return {
    app: 'mraj3aty',
    version: Number(p.version) || 1,
    exportedAt: typeof p.exportedAt === 'string' ? p.exportedAt : new Date().toISOString(),
    settings: {
      ...DEFAULT_SITE_SETTINGS,
      ...sanitizeGlobalSettings(p.settings),
      ...sanitizeStageSettings(p.settings),
    },
    quranReciter: isQuranReciterId(p.quranReciter) ? p.quranReciter : 'luhaidan',
    achievementSoundEnabled: p.achievementSoundEnabled !== false,
    savedQuestions: sanitizeSavedQuestions(p.savedQuestions),
    savedExams: sanitizeSavedExams(p.savedExams),
    dailyState: sanitizeDailyState(p.dailyState),
    unlockedAchievements: sanitizeUnlockedAchievements(p.unlockedAchievements),
    achievementMetrics: sanitizeAchievementMetrics(p.achievementMetrics, glossaryMastered.length),
    glossarySaved,
    glossaryMastered,
  };
}
