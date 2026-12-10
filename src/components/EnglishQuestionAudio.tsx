import React, { useEffect, useRef, useState } from 'react';
import { getSiteSettings } from '../utils/storage';

interface EnglishQuestionAudioProps {
  text: string;
  accent?: 'emerald' | 'indigo' | 'amber';
}

const audioBlobUrlCache = new Map<string, string>();

export const EnglishQuestionAudio: React.FC<EnglishQuestionAudioProps> = ({ text, accent = 'emerald' }) => {
  const [status, setStatus] = useState<'idle' | 'loading' | 'playing'>('idle');
  const [slowMode, setSlowMode] = useState(() => getSiteSettings().englishAudioSpeed === 'slow');
  const [autoPlayEnabled, setAutoPlayEnabled] = useState(() => getSiteSettings().autoPlayEnglishAudio);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    const onSettingsUpdated = () => {
      const next = getSiteSettings();
      setSlowMode(next.englishAudioSpeed === 'slow');
      setAutoPlayEnabled(next.autoPlayEnglishAudio);
    };
    window.addEventListener('mraj3aty:settings-updated', onSettingsUpdated);
    return () => window.removeEventListener('mraj3aty:settings-updated', onSettingsUpdated);
  }, []);

  const stopAudio = () => {
    if (abortRef.current) {
      abortRef.current.abort();
      abortRef.current = null;
    }
    if (audioRef.current) {
      audioRef.current.pause();
      audioRef.current.currentTime = 0;
    }
    setStatus('idle');
  };

  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.playbackRate = slowMode ? 0.85 : 1.0;
    }
  }, [slowMode]);

  const playUrl = (url: string) => {
    if (!audioRef.current) {
      audioRef.current = new Audio();
    }
    const audio = audioRef.current;
    audio.pause();
    audio.src = url;
    audio.playbackRate = slowMode ? 0.85 : 1.0;
    audio.onended = () => setStatus('idle');
    audio.onerror = () => {
      setStatus('idle');
      setErrorMsg('تعذّر تشغيل الملف الصوتي في المتصفح.');
    };
    const playPromise = audio.play();
    if (playPromise !== undefined) {
      playPromise
        .then(() => {
          setStatus('playing');
          setErrorMsg(null);
        })
        .catch(() => {
          setStatus('idle');
          setErrorMsg('يرجى الضغط مجدداً لتشغيل الصوت.');
        });
    } else {
      setStatus('playing');
    }
  };

  const startFetchAndPlay = async (rawText: string, silentOnAutoplayBlock = false) => {
    const trimmed = rawText.trim();
    if (!trimmed) return;
    setErrorMsg(null);

    const cachedUrl = audioBlobUrlCache.get(trimmed);
    if (cachedUrl) {
      playUrl(cachedUrl);
      return;
    }

    const controller = new AbortController();
    abortRef.current = controller;
    setStatus('loading');

    try {
      const response = await fetch('/api/tts/english', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: controller.signal,
        body: JSON.stringify({ text: trimmed, voice: 'Kore' }),
      });

      if (!response.ok) {
        let errMessage = 'تعذّر توليد الصوت الواضح حالياً.';
        try {
          const errData = await response.json();
          if (errData?.error) errMessage = errData.error;
        } catch {
          // ignore
        }
        throw new Error(errMessage);
      }

      const blob = await response.blob();
      if (controller.signal.aborted) return;

      const objectUrl = URL.createObjectURL(blob);
      if (audioBlobUrlCache.size >= 80) {
        const oldestKey = audioBlobUrlCache.keys().next().value;
        if (oldestKey) {
          const oldUrl = audioBlobUrlCache.get(oldestKey);
          if (oldUrl) URL.revokeObjectURL(oldUrl);
          audioBlobUrlCache.delete(oldestKey);
        }
      }
      audioBlobUrlCache.set(trimmed, objectUrl);
      abortRef.current = null;
      playUrl(objectUrl);
    } catch (err) {
      if (controller.signal.aborted) return;
      setStatus('idle');
      if (!silentOnAutoplayBlock) {
        setErrorMsg(err instanceof Error ? err.message : 'تعذّر قراءة السؤال صوتياً.');
      }
    }
  };

  useEffect(() => {
    stopAudio();
    setErrorMsg(null);
    if (autoPlayEnabled && text.trim()) {
      void startFetchAndPlay(text, true);
    }
    return () => {
      stopAudio();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [text, autoPlayEnabled]);

  const handleTogglePlay = async () => {
    if (status === 'playing' || status === 'loading') {
      stopAudio();
      return;
    }
    await startFetchAndPlay(text, false);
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
          onClick={() => void handleTogglePlay()}
          className={`px-3.5 py-2 rounded-2xl border font-extrabold text-xs sm:text-sm flex items-center gap-1.5 transition ${primaryCls}`}
          title="قراءة السؤال بصوت إنجليزي واضح"
        >
          <span>{status === 'loading' ? '⏳' : status === 'playing' ? '⏹' : '🔊'}</span>
          <span>
            {status === 'loading'
              ? 'جارٍ تجهيز الصوت...'
              : status === 'playing'
                ? 'إيقاف القراءة'
                : 'قراءة السؤال'}
          </span>
        </button>

        <button
          type="button"
          onClick={() => setSlowMode((v) => !v)}
          title="التبديل بين السرعة العادية والبطيئة للوضوح"
          className={`px-2.5 py-2 rounded-2xl border text-xs font-extrabold transition ${
            slowMode
              ? 'bg-slate-900 dark:bg-emerald-600 text-white border-slate-900 dark:border-emerald-600'
              : 'bg-white dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:border-slate-400'
          }`}
        >
          {slowMode ? '🐢 بطيء 0.85x' : '1x عادي'}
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
