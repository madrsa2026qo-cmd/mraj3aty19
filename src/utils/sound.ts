import { AchievementTier } from '../types';
import { STORAGE_KEYS } from './storage';

let sharedAudioCtx: AudioContext | null = null;

export function getAchievementSoundEnabled(): boolean {
  try {
    const val = localStorage.getItem(STORAGE_KEYS.ACHIEVEMENT_SOUND);
    return val !== 'false';
  } catch {
    return true;
  }
}

export function setAchievementSoundEnabled(enabled: boolean): void {
  try {
    localStorage.setItem(STORAGE_KEYS.ACHIEVEMENT_SOUND, enabled ? 'true' : 'false');
  } catch {
    // ignore storage errors
  }
}

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!Ctx) return null;
  if (!sharedAudioCtx) {
    sharedAudioCtx = new Ctx();
  }
  if (sharedAudioCtx.state === 'suspended') {
    sharedAudioCtx.resume().catch(() => {});
  }
  return sharedAudioCtx;
}

interface NoteStep {
  freq: number;
  start: number;
  duration: number;
  gain: number;
  type?: OscillatorType;
}

const TIER_SEQUENCES: Record<AchievementTier, NoteStep[]> = {
  bronze: [
    { freq: 523.25, start: 0, duration: 0.22, gain: 0.14, type: 'triangle' }, // C5
    { freq: 659.25, start: 0.11, duration: 0.32, gain: 0.16, type: 'sine' }, // E5
    { freq: 783.99, start: 0.22, duration: 0.45, gain: 0.18, type: 'sine' }, // G5
  ],
  silver: [
    { freq: 523.25, start: 0, duration: 0.18, gain: 0.13, type: 'triangle' }, // C5
    { freq: 659.25, start: 0.09, duration: 0.22, gain: 0.15, type: 'triangle' }, // E5
    { freq: 783.99, start: 0.18, duration: 0.28, gain: 0.16, type: 'sine' }, // G5
    { freq: 1046.5, start: 0.28, duration: 0.52, gain: 0.17, type: 'sine' }, // C6
  ],
  gold: [
    { freq: 587.33, start: 0, duration: 0.16, gain: 0.14, type: 'triangle' }, // D5
    { freq: 739.99, start: 0.08, duration: 0.18, gain: 0.15, type: 'triangle' }, // F#5
    { freq: 880.0, start: 0.16, duration: 0.22, gain: 0.16, type: 'sine' }, // A5
    { freq: 1174.66, start: 0.26, duration: 0.6, gain: 0.18, type: 'sine' }, // D6
    { freq: 1760.0, start: 0.34, duration: 0.45, gain: 0.06, type: 'sine' }, // shimmer A6
  ],
  legendary: [
    { freq: 392.0, start: 0, duration: 0.16, gain: 0.12, type: 'triangle' }, // G4
    { freq: 523.25, start: 0.07, duration: 0.18, gain: 0.14, type: 'triangle' }, // C5
    { freq: 659.25, start: 0.14, duration: 0.2, gain: 0.15, type: 'triangle' }, // E5
    { freq: 783.99, start: 0.21, duration: 0.24, gain: 0.16, type: 'sine' }, // G5
    { freq: 1046.5, start: 0.3, duration: 0.7, gain: 0.19, type: 'sine' }, // C6
    { freq: 1318.51, start: 0.34, duration: 0.65, gain: 0.1, type: 'sine' }, // E6 chord overtone
    { freq: 1567.98, start: 0.38, duration: 0.6, gain: 0.08, type: 'sine' }, // G6 chord overtone
  ],
};

export function playAchievementSound(tier: AchievementTier, force = false): void {
  if (!force && !getAchievementSoundEnabled()) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime + 0.02;
    const notes = TIER_SEQUENCES[tier] || TIER_SEQUENCES.gold;

    notes.forEach((step) => {
      const osc = ctx.createOscillator();
      const gainNode = ctx.createGain();

      osc.type = step.type || 'sine';
      osc.frequency.setValueAtTime(step.freq, now + step.start);

      gainNode.gain.setValueAtTime(0.0001, now + step.start);
      gainNode.gain.exponentialRampToValueAtTime(step.gain, now + step.start + 0.025);
      gainNode.gain.exponentialRampToValueAtTime(0.0001, now + step.start + step.duration);

      osc.connect(gainNode);
      gainNode.connect(ctx.destination);

      osc.start(now + step.start);
      osc.stop(now + step.start + step.duration + 0.03);
    });
  } catch {
    // Ignore audio context issues silently
  }
}
