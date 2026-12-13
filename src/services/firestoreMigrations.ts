import { CloudUserProgressDoc, CloudUserSettingsDoc, PublicUserProfile } from '../types';
import {
  DEFAULT_GLOBAL_SETTINGS,
  DEFAULT_STAGE_SETTINGS,
  isQuranReciterId,
  sanitizeGlobalSettings,
  sanitizeStageSettings,
} from '../utils/storageValidation';
import {
  sanitizeAchievementMetrics,
  sanitizeDailyState,
  sanitizeGlossaryKeys,
  sanitizeUnlockedAchievements,
} from '../utils/backupSanitizer';

export const CURRENT_SCHEMA_VERSION = 1;

export function upgradeUserProfile(raw: Record<string, unknown>): PublicUserProfile {
  return {
    uid: String(raw.uid || ''),
    username: String(raw.username || ''),
    normalizedUsername: String(raw.normalizedUsername || '').toLowerCase(),
    displayName: String(raw.displayName || raw.username || 'طالب'),
    curriculumId: String(raw.curriculumId || 'grade1_t1_smb'),
    schoolId: typeof raw.schoolId === 'string' ? raw.schoolId : null,
    avatarPreset: typeof raw.avatarPreset === 'string' ? raw.avatarPreset : null,
    accountStatus: raw.accountStatus === 'suspended' ? 'suspended' : 'active',
    schemaVersion: Number(raw.schemaVersion) || CURRENT_SCHEMA_VERSION,
    createdAt: raw.createdAt,
    updatedAt: raw.updatedAt,
  };
}

export function upgradeUserProgress(raw: Record<string, unknown>, uid: string): CloudUserProgressDoc {
  const glossaryCountHint = Number((raw.metrics as Record<string, unknown> | undefined)?.glossaryMasteredCount) || 0;
  return {
    uid,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    dailyState: sanitizeDailyState(raw.dailyState),
    metrics: sanitizeAchievementMetrics(raw.metrics, glossaryCountHint),
    unlockedAchievements: sanitizeUnlockedAchievements(raw.unlockedAchievements),
    lastDailyServerAt: raw.lastDailyServerAt ?? null,
    source: 'client_spark_unverified',
    updatedAt: raw.updatedAt,
  };
}

export function upgradeGlossaryDoc(
  raw: Record<string, unknown> | undefined,
  uid: string,
): { uid: string; savedKeys: string[]; masteredKeys: string[]; schemaVersion: number } {
  return {
    uid,
    savedKeys: sanitizeGlossaryKeys(raw?.savedKeys),
    masteredKeys: sanitizeGlossaryKeys(raw?.masteredKeys),
    schemaVersion: Number(raw?.schemaVersion) || CURRENT_SCHEMA_VERSION,
  };
}

export function upgradeUserSettings(
  raw: Record<string, unknown> | undefined,
  uid: string,
): CloudUserSettingsDoc {
  return {
    uid,
    globalSettings: raw?.globalSettings
      ? sanitizeGlobalSettings(raw.globalSettings)
      : DEFAULT_GLOBAL_SETTINGS,
    stageSettings: raw?.stageSettings ? sanitizeStageSettings(raw.stageSettings) : DEFAULT_STAGE_SETTINGS,
    quranReciter: isQuranReciterId(raw?.quranReciter) ? raw?.quranReciter : 'luhaidan',
    achievementSoundEnabled: raw?.achievementSoundEnabled !== false,
    schemaVersion: CURRENT_SCHEMA_VERSION,
    updatedAt: raw?.updatedAt,
  };
}
