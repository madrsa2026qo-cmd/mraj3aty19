export interface EnglishVoiceSelection {
  voice: SpeechSynthesisVoice | null;
  lang: 'en-US' | 'en-GB';
  hasAnyVoices: boolean;
  hasEnglishVoice: boolean;
}

const OPTION_LABELS = ['A', 'B', 'C', 'D', 'E', 'F'];

export function normalizeVoiceLang(lang: string): string {
  return (lang || '').replace(/_/g, '-').toLowerCase().trim();
}

export function isEnglishVoice(voice: Pick<SpeechSynthesisVoice, 'lang'>): boolean {
  const norm = normalizeVoiceLang(voice.lang);
  return norm === 'en' || norm.startsWith('en-');
}

export function pickEnglishSpeechVoice(
  voices: SpeechSynthesisVoice[],
  preferOffline = true,
): EnglishVoiceSelection {
  const hasAnyVoices = voices.length > 0;
  const englishVoices = voices.filter(isEnglishVoice);

  if (englishVoices.length === 0) {
    return {
      voice: null,
      lang: 'en-US',
      hasAnyVoices,
      hasEnglishVoice: false,
    };
  }

  const scoreVoice = (v: SpeechSynthesisVoice): number => {
    const norm = normalizeVoiceLang(v.lang);
    let score = 0;
    if (norm === 'en-us' || norm.startsWith('en-us-')) score += 100;
    else if (norm === 'en-gb' || norm.startsWith('en-gb-')) score += 90;
    else score += 50;

    if (preferOffline && v.localService) {
      score += 40;
    }
    if (v.default) {
      score += 5;
    }
    return score;
  };

  let best = englishVoices[0];
  let bestScore = scoreVoice(best);
  for (let i = 1; i < englishVoices.length; i++) {
    const candidate = englishVoices[i];
    const candidateScore = scoreVoice(candidate);
    if (candidateScore > bestScore) {
      best = candidate;
      bestScore = candidateScore;
    }
  }

  const bestNorm = normalizeVoiceLang(best.lang);
  const lang: 'en-US' | 'en-GB' = bestNorm.startsWith('en-gb') ? 'en-GB' : 'en-US';

  return {
    voice: best,
    lang,
    hasAnyVoices,
    hasEnglishVoice: true,
  };
}

export function prepareEnglishSpeechSegment(rawText: string): string {
  return (rawText || '')
    .replace(/_{2,}/g, ' blank ')
    .replace(/\bpp\.\s*/gi, 'pages ')
    .replace(/\bp\.\s*/gi, 'page ')
    .replace(/\s*\/\s*/g, ', ')
    .replace(/\s+/g, ' ')
    .trim();
}

export function buildEnglishQuestionSpeechSegments(questionText: string, options?: string[]): string[] {
  const segments: string[] = [];
  const cleanQ = prepareEnglishSpeechSegment(questionText);
  if (cleanQ) {
    segments.push(cleanQ);
  }

  if (Array.isArray(options) && options.length > 0) {
    options.forEach((opt, idx) => {
      const cleanOpt = prepareEnglishSpeechSegment(opt);
      if (!cleanOpt) return;
      const label = OPTION_LABELS[idx] || String(idx + 1);
      segments.push(`Option ${label}: ${cleanOpt}`);
    });
  }

  return segments;
}
