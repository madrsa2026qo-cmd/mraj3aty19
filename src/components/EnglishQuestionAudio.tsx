import React, { useEffect, useRef, useState } from 'react';
import { Gauge, Square, Volume2 } from 'lucide-react';
import {
  buildEnglishQuestionSpeechSegments,
  pickEnglishSpeechVoice,
} from '../utils/englishSpeech';
import { getSiteSettings } from '../utils/storage';

interface EnglishQuestionAudioProps {
  text: string;
  options?: string[];
  accent?: 'emerald' | 'indigo' | 'amber';
}

function isSpeechSynthesisAvailable(): boolean {
  return (
    typeof window !== 'undefined' &&
    'speechSynthesis' in window &&
    typeof window.speechSynthesis !== 'undefined' &&
    typeof SpeechSynthesisUtterance !== 'undefined'
  );
}

export const EnglishQuestionAudio: React.FC<EnglishQuestionAudioProps> = ({
  text,
  options,
  accent = 'emerald',
}) => {
  const [status, setStatus] = useState<'idle' | 'playing'>('idle');
  const [slowMode, setSlowMode] = useState(() => getSiteSettings().englishAudioSpeed === 'slow');
  const [autoPlayEnabled, setAutoPlayEnabled] = useState(() => getSiteSettings().autoPlayEnglishAudio);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const sessionIdRef = useRef(0);
  const utterancesRef = useRef<SpeechSynthesisUtterance[]>([]);
  const watchdogRef = useRef<number | null>(null);
  const voicesRef = useRef<SpeechSynthesisVoice[]>([]);

  useEffect(() => {
    const onSettingsUpdated = () => {
      const next = getSiteSettings();
      setSlowMode(next.englishAudioSpeed === 'slow');
      setAutoPlayEnabled(next.autoPlayEnglishAudio);
    };
    window.addEventListener('mraj3aty:settings-updated', onSettingsUpdated);
    return () => window.removeEventListener('mraj3aty:settings-updated', onSettingsUpdated);
  }, []);

  useEffect(() => {
    if (!isSpeechSynthesisAvailable()) return;
    const synth = window.speechSynthesis;
    const syncVoices = () => {
      try {
        voicesRef.current = synth.getVoices();
      } catch {
        voicesRef.current = [];
      }
    };
    syncVoices();
    if (typeof synth.addEventListener === 'function') {
      synth.addEventListener('voiceschanged', syncVoices);
      return () => synth.removeEventListener('voiceschanged', syncVoices);
    }
    const prevHandler = synth.onvoiceschanged;
    synth.onvoiceschanged = syncVoices;
    return () => {
      synth.onvoiceschanged = prevHandler || null;
    };
  }, []);

  const clearWatchdog = () => {
    if (watchdogRef.current !== null) {
      window.clearTimeout(watchdogRef.current);
      watchdogRef.current = null;
    }
  };

  const stopAudio = () => {
    sessionIdRef.current += 1;
    clearWatchdog();
    utterancesRef.current = [];
    if (isSpeechSynthesisAvailable()) {
      try {
        window.speechSynthesis.cancel();
      } catch {
        // ignore cancel errors on unsupported browsers
      }
    }
    setStatus('idle');
  };

  const startSpeech = (silentOnAutoplayBlock = false, rateOverride?: number, forceLocalOnly = false) => {
    if (!isSpeechSynthesisAvailable()) {
      setStatus('idle');
      if (!silentOnAutoplayBlock) {
        setErrorMsg('متصفحك الحالي لا يدعم ميزة القراءة الصوتية المدمجة (Web Speech API).');
      }
      return;
    }

    const segments = buildEnglishQuestionSpeechSegments(text, options);
    if (segments.length === 0) return;

    const synth = window.speechSynthesis;
    stopAudio();
    setErrorMsg(null);

    const mySession = sessionIdRef.current;

    let liveVoices: SpeechSynthesisVoice[] = [];
    try {
      liveVoices = synth.getVoices();
    } catch {
      liveVoices = [];
    }
    const availableVoices = liveVoices.length > 0 ? liveVoices : voicesRef.current;
    const poolForSelection = forceLocalOnly
      ? availableVoices.filter((v) => v.localService)
      : availableVoices;

    const selection = pickEnglishSpeechVoice(poolForSelection, true);

    if (selection.hasAnyVoices && !selection.hasEnglishVoice) {
      setStatus('idle');
      setErrorMsg(
        'لا تتوفر أصوات للغة الإنجليزية (en-US أو en-GB) على هذا الجهاز حالياً. يرجى تفعيل أو تثبيت صوت إنجليزي من إعدادات الجهاز.',
      );
      return;
    }

    const speechRate = rateOverride ?? (slowMode ? 0.85 : 1.0);
    let anyStarted = false;

    const builtUtterances = segments.map((seg, idx) => {
      const utter = new SpeechSynthesisUtterance(seg);
      utter.lang = selection.lang;
      if (selection.voice) {
        utter.voice = selection.voice;
      }
      utter.rate = speechRate;
      utter.pitch = 1.0;

      utter.onstart = () => {
        if (sessionIdRef.current !== mySession) return;
        anyStarted = true;
        clearWatchdog();
        setStatus('playing');
        setErrorMsg(null);
      };

      if (idx === segments.length - 1) {
        utter.onend = () => {
          if (sessionIdRef.current !== mySession) return;
          clearWatchdog();
          utterancesRef.current = [];
          setStatus('idle');
        };
      }

      utter.onerror = (evt) => {
        if (sessionIdRef.current !== mySession) return;
        clearWatchdog();
        const errCode = evt?.error || '';
        if (errCode === 'canceled' || errCode === 'interrupted') {
          return;
        }
        utterancesRef.current = [];

        if (
          errCode === 'network' &&
          !forceLocalOnly &&
          availableVoices.some((v) => v.localService)
        ) {
          startSpeech(silentOnAutoplayBlock, speechRate, true);
          return;
        }

        setStatus('idle');
        if (silentOnAutoplayBlock && (errCode === 'not-allowed' || errCode === 'synthesis-unavailable')) {
          return;
        }

        if (errCode === 'language-unavailable' || errCode === 'voice-unavailable') {
          setErrorMsg(
            'لا تتوفر أصوات للغة الإنجليزية (en-US أو en-GB) على هذا الجهاز حالياً. يرجى تفعيل صوت إنجليزي من إعدادات الجهاز.',
          );
        } else if (errCode === 'network') {
          setErrorMsg(
            'الصوت المحدد يتطلب اتصالاً ولا يتوفر صوت إنجليزي محلي (Offline) على هذا الجهاز حالياً.',
          );
        } else {
          setErrorMsg(
            'تعذّر تشغيل القراءة الصوتية للغة الإنجليزية. تأكد من توفر صوت إنجليزي مفعّل على جهازك.',
          );
        }
      };

      return utter;
    });

    utterancesRef.current = builtUtterances;
    setStatus('playing');

    clearWatchdog();
    watchdogRef.current = window.setTimeout(() => {
      if (sessionIdRef.current !== mySession) return;
      if (!anyStarted && !synth.speaking && !synth.pending) {
        stopAudio();
        if (!silentOnAutoplayBlock) {
          setErrorMsg(
            'لا تتوفر أصوات للغة الإنجليزية مفعّلة على هذا الجهاز أو المتصفح حالياً.',
          );
        }
      }
    }, 1800);

    try {
      if (synth.paused) {
        synth.resume();
      }
      for (const utter of builtUtterances) {
        synth.speak(utter);
      }
    } catch {
      stopAudio();
      if (!silentOnAutoplayBlock) {
        setErrorMsg('تعذّر بدء القراءة الصوتية في هذا المتصفح.');
      }
    }
  };

  const optionsSignature = Array.isArray(options) ? options.join('||') : '';

  useEffect(() => {
    stopAudio();
    setErrorMsg(null);
    if (autoPlayEnabled && text.trim()) {
      startSpeech(true);
    }
    return () => {
      stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, optionsSignature, autoPlayEnabled]);

  const handleTogglePlay = () => {
    if (status === 'playing') {
      stopAudio();
      return;
    }
    startSpeech(false);
  };

  const handleToggleSlowMode = () => {
    const nextSlow = !slowMode;
    setSlowMode(nextSlow);
    if (status === 'playing') {
      startSpeech(false, nextSlow ? 0.85 : 1.0);
    }
  };

  const primaryCls =
    accent === 'indigo'
      ? status === 'playing'
        ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600'
        : 'bg-indigo-50 dark:bg-indigo-950/60 hover:bg-indigo-100 dark:hover:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 border-indigo-200 dark:border-indigo-800'
      : accent === 'amber'
        ? status === 'playing'
          ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600'
          : 'bg-amber-50 dark:bg-amber-950/60 hover:bg-amber-100 dark:hover:bg-amber-900/60 text-amber-900 dark:text-amber-200 border-amber-200 dark:border-amber-800'
        : status === 'playing'
          ? 'bg-rose-600 hover:bg-rose-700 text-white border-rose-600'
          : 'bg-sky-50 dark:bg-sky-950/60 hover:bg-sky-100 dark:hover:bg-sky-900/60 text-sky-900 dark:text-sky-200 border-sky-200 dark:border-sky-800';

  return (
    <div className="space-y-1.5">
      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={handleTogglePlay}
          className={`px-3.5 py-2 rounded-2xl border font-extrabold text-xs sm:text-sm flex items-center gap-1.5 transition ${primaryCls}`}
          title="قراءة السؤال والخيارات بصوت إنجليزي محلي"
        >
          {status === 'playing' ? (
            <Square className="w-3.5 h-3.5 fill-current shrink-0" aria-hidden="true" />
          ) : (
            <Volume2 className="w-4 h-4 shrink-0" aria-hidden="true" />
          )}
          <span>{status === 'playing' ? 'إيقاف القراءة' : 'قراءة السؤال'}</span>
        </button>

        <button
          type="button"
          onClick={handleToggleSlowMode}
          title="التبديل بين السرعة العادية والبطيئة للوضوح"
          className={`px-2.5 py-2 rounded-2xl border text-xs font-extrabold transition inline-flex items-center gap-1.5 ${
            slowMode
              ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
          }`}
        >
          {slowMode ? (
            <>
              <Gauge className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>بطيء 0.85x</span>
            </>
          ) : (
            '1x عادي'
          )}
        </button>
      </div>

      {errorMsg && (
        <div className="text-[11px] font-bold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3 py-1.5 rounded-xl">
          {errorMsg}
        </div>
      )}
    </div>
  );
};
