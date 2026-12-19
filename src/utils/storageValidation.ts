import {
  AchievementMetrics,
  DailyState,
  GlobalSettings,
  QuranReciterConfig,
  QuranReciterId,
  SavedExamSummary,
  SavedQuestionItem,
  SiteSettings,
  StageSettings,
} from '../types';

export const QURAN_RECITERS: QuranReciterConfig[] = [
  {
    id: 'luhaidan',
    name: 'الشيخ محمد اللحيدان',
    shortName: 'محمد اللحيدان',
    riwaya: 'رواية حفص عن عاصم',
    baseUrl: 'https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1',
  },
  {
    id: 'dosari',
    name: 'الشيخ ياسر الدوسري',
    shortName: 'ياسر الدوسري',
    riwaya: 'رواية حفص عن عاصم',
    baseUrl: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1',
  },
  {
    id: 'sudais',
    name: 'الشيخ عبدالرحمن السديس',
    shortName: 'عبدالرحمن السديس',
    riwaya: 'رواية حفص عن عاصم',
    baseUrl: 'https://cdn.mp3quran.net/audio/abdulrahman-sudais/r1',
  },
  {
    id: 'muaiqly',
    name: 'الشيخ ماهر المعيقلي',
    shortName: 'ماهر المعيقلي',
    riwaya: 'رواية حفص عن عاصم',
    baseUrl: 'https://cdn.mp3quran.net/audio/maher-muaiqly/r1',
  },
  {
    id: 'minshawi',
    name: 'الشيخ محمد صديق المنشاوي',
    shortName: 'محمد صديق المنشاوي',
    riwaya: 'رواية حفص عن عاصم',
    baseUrl: 'https://cdn.mp3quran.net/audio/muhammad-minshawi/r1',
  },
];

export const DEFAULT_GLOBAL_SETTINGS: GlobalSettings = {
  themeMode: 'light',
  fontSize: 'normal',
  reducedMotion: false,
};

export const DEFAULT_STAGE_SETTINGS: StageSettings = {
  defaultInstantFeedback: true,
  requireAnswerConfirmation: true,
  defaultQuestionCount: 10,
  defaultDurationMinutes: 30,
  defaultNoTimer: false,
  showDifficultyBadge: true,
  englishAudioSpeed: 'normal',
  autoPlayEnglishAudio: false,
};

export const DEFAULT_SITE_SETTINGS: SiteSettings = {
  ...DEFAULT_GLOBAL_SETTINGS,
  ...DEFAULT_STAGE_SETTINGS,
};

export function isQuranReciterId(val: unknown): val is QuranReciterId {
  return QURAN_RECITERS.some((r) => r.id === val);
}

export function getQuranReciterConfig(id: QuranReciterId): QuranReciterConfig {
  return QURAN_RECITERS.find((r) => r.id === id) || QURAN_RECITERS[0];
}

export function sanitizeGlobalSettings(rawObj: unknown): GlobalSettings {
  if (!rawObj || typeof rawObj !== 'object') return DEFAULT_GLOBAL_SETTINGS;
  const p = rawObj as Record<string, unknown>;
  return {
    themeMode: p.themeMode === 'dark' ? 'dark' : 'light',
    fontSize: p.fontSize === 'large' || p.fontSize === 'xlarge' ? p.fontSize : 'normal',
    reducedMotion: Boolean(p.reducedMotion),
  };
}

export function sanitizeStageSettings(rawObj: unknown): StageSettings {
  if (!rawObj || typeof rawObj !== 'object') return DEFAULT_STAGE_SETTINGS;
  const p = rawObj as Record<string, unknown>;
  return {
    defaultInstantFeedback: p.defaultInstantFeedback !== false,
    requireAnswerConfirmation: p.requireAnswerConfirmation !== false,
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
