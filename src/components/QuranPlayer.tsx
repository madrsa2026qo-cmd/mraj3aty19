import React, { useEffect, useRef, useState } from 'react';
import {
  Headphones,
  MoonStar,
  Pause,
  Play,
  RotateCcw,
  SkipBack,
  SkipForward,
  Volume2,
  X,
} from 'lucide-react';
import { QURAN_SURAHS } from '../data/curriculum';
import {
  formatSecondsTime,
  getPreferredQuranReciter,
  getQuranReciterConfig,
  QURAN_RECITERS,
  QuranReciterId,
  savePreferredQuranReciter,
} from '../utils/storage';

function getQuranAudioUrl(reciterId: QuranReciterId, surahNum: number): string {
  const padded = String(surahNum).padStart(3, '0');
  const reciter = getQuranReciterConfig(reciterId);
  return `${reciter.baseUrl}/${padded}.mp3`;
}

export const QuranPlayer: React.FC = () => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const loadedUrlRef = useRef<string>('');
  const playRequestIdRef = useRef<number>(0);
  const [reciterId, setReciterId] = useState<QuranReciterId>(() => getPreferredQuranReciter());
  const reciterIdRef = useRef<QuranReciterId>(reciterId);
  const [surahNum, setSurahNum] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [viewMode, setViewMode] = useState<'fab' | 'panel' | 'mini'>('fab');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isReciterMenuOpen, setIsReciterMenuOpen] = useState(false);
  const reciterDropdownRef = useRef<HTMLDivElement>(null);

  const activeReciter = getQuranReciterConfig(reciterId);
  const surahName = `سورة ${QURAN_SURAHS[surahNum - 1]}`;

  useEffect(() => {
    if (!isReciterMenuOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (reciterDropdownRef.current && !reciterDropdownRef.current.contains(event.target as Node)) {
        setIsReciterMenuOpen(false);
      }
    };
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsReciterMenuOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleEscape);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isReciterMenuOpen]);

  useEffect(() => {
    if (viewMode !== 'panel' && isReciterMenuOpen) {
      setIsReciterMenuOpen(false);
    }
  }, [viewMode, isReciterMenuOpen]);

  useEffect(() => {
    const audio = audioRef.current;
    if (audio && !loadedUrlRef.current) {
      const initialUrl = getQuranAudioUrl(reciterIdRef.current, surahNum);
      audio.src = initialUrl;
      loadedUrlRef.current = initialUrl;
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const playAudio = (targetReciterId = reciterIdRef.current, targetSurah = surahNum) => {
    const audio = audioRef.current;
    if (!audio) return;
    const expectedUrl = getQuranAudioUrl(targetReciterId, targetSurah);
    if (loadedUrlRef.current !== expectedUrl) {
      audio.src = expectedUrl;
      loadedUrlRef.current = expectedUrl;
      audio.load();
    }
    audio.volume = volume;
    const reqId = ++playRequestIdRef.current;
    const p = audio.play();
    if (p !== undefined) {
      p.then(() => {
        if (reqId !== playRequestIdRef.current) return;
        setIsPlaying(true);
        setErrorMsg(null);
      }).catch((err: unknown) => {
        if (reqId !== playRequestIdRef.current) return;
        if (err instanceof DOMException && err.name === 'AbortError') return;
        setIsPlaying(false);
        const rec = getQuranReciterConfig(targetReciterId);
        const sName = `سورة ${QURAN_SURAHS[targetSurah - 1] || ''}`;
        if (err instanceof DOMException && err.name === 'NotAllowedError') {
          setErrorMsg('تعذّر بدء التشغيل التلقائي. اضغط على زر تشغيل التلاوة مجدداً.');
        } else {
          setErrorMsg(`تعذّر تحميل أو تشغيل تلاوة ${rec.name} لـ${sName}. تحقق من اتصال الإنترنت أو جرّب سورة أو قارئاً آخر.`);
        }
      });
    } else {
      setIsPlaying(true);
      setErrorMsg(null);
    }
  };

  const selectSurah = (numVal: number, autoPlay = true, targetReciterId = reciterIdRef.current) => {
    const clamped = Math.min(114, Math.max(1, numVal || 1));
    setSurahNum(clamped);
    setErrorMsg(null);
    setCurrentTime(0);
    setDuration(0);
    const audio = audioRef.current;
    if (audio) {
      const nextUrl = getQuranAudioUrl(targetReciterId, clamped);
      audio.pause();
      audio.src = nextUrl;
      loadedUrlRef.current = nextUrl;
      audio.load();
      audio.volume = volume;
      if (autoPlay) {
        playAudio(targetReciterId, clamped);
      } else {
        playRequestIdRef.current++;
        setIsPlaying(false);
      }
    }
  };

  useEffect(() => {
    const onReciterUpdated = (e: Event) => {
      const custom = e as CustomEvent<QuranReciterId>;
      const next = custom.detail || getPreferredQuranReciter();
      if (next !== reciterIdRef.current) {
        const wasPlaying = Boolean(audioRef.current && !audioRef.current.paused) || isPlaying;
        reciterIdRef.current = next;
        setReciterId(next);
        selectSurah(surahNum, wasPlaying, next);
      }
    };
    window.addEventListener('mraj3aty:quran-reciter-updated', onReciterUpdated);
    return () => window.removeEventListener('mraj3aty:quran-reciter-updated', onReciterUpdated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [surahNum, isPlaying]);

  const selectReciter = (nextReciterId: QuranReciterId) => {
    if (nextReciterId === reciterIdRef.current) return;
    const wasPlaying = Boolean(audioRef.current && !audioRef.current.paused) || isPlaying;
    reciterIdRef.current = nextReciterId;
    setReciterId(nextReciterId);
    savePreferredQuranReciter(nextReciterId);
    window.dispatchEvent(new CustomEvent('mraj3aty:quran-reciter-updated', { detail: nextReciterId }));
    selectSurah(surahNum, wasPlaying, nextReciterId);
  };

  const togglePlayPause = () => {
    const audio = audioRef.current;
    if (!audio) return;
    if (audio.paused) {
      playAudio();
    } else {
      playRequestIdRef.current++;
      audio.pause();
      setIsPlaying(false);
    }
  };

  const playPrev = () => {
    selectSurah(surahNum > 1 ? surahNum - 1 : 114, true);
  };

  const playNext = () => {
    selectSurah(surahNum < 114 ? surahNum + 1 : 1, true);
  };

  const restartSurah = () => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.currentTime = 0;
    playAudio();
  };

  const handleVolumeChange = (val: number) => {
    setVolume(val);
    if (audioRef.current) audioRef.current.volume = val;
  };

  const handleSeek = (pct: number) => {
    const audio = audioRef.current;
    if (audio && audio.duration && !Number.isNaN(audio.duration)) {
      audio.currentTime = (pct / 100) * audio.duration;
    }
  };

  const progressPct = duration > 0 ? (currentTime / duration) * 100 : 0;

  return (
    <>
      <audio
        ref={audioRef}
        preload="none"
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) {
            setDuration(audioRef.current.duration);
            setErrorMsg(null);
          }
        }}
        onEnded={playNext}
        onError={() => {
          setIsPlaying(false);
          setErrorMsg(
            `تعذّر تحميل ملف التلاوة (${activeReciter.name} - ${surahName}). تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.`,
          );
        }}
      />

      {viewMode !== 'mini' && (
        <button
          type="button"
          onClick={() => setViewMode((prev) => (prev === 'panel' ? 'fab' : 'panel'))}
          className="fixed bottom-5 right-5 z-40 px-4 py-3 rounded-2xl bg-gradient-to-l from-amber-600 via-emerald-700 to-teal-900 hover:opacity-95 text-white shadow-2xl ring-2 ring-amber-300/70 flex items-center gap-2.5 transition no-print"
          title={`القرآن الكريم - ${activeReciter.shortName}`}
        >
          <Headphones className="w-5 h-5 shrink-0" aria-hidden="true" />
          <span className="text-xs sm:text-sm font-black">القرآن الكريم</span>
          {isPlaying && <span className="w-2.5 h-2.5 rounded-full bg-amber-300 animate-pulse"></span>}
        </button>
      )}

      {viewMode === 'mini' && (
        <div className="fixed bottom-5 right-5 z-40 bg-white/95 dark:bg-slate-900/95 backdrop-blur border-2 border-amber-400 dark:border-amber-500 rounded-2xl shadow-2xl px-3.5 py-2.5 flex items-center gap-2.5 max-w-[92vw] sm:max-w-md no-print">
          <button
            type="button"
            onClick={togglePlayPause}
            className="w-9 h-9 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs flex items-center justify-center shrink-0 transition"
            title="تشغيل / إيقاف مؤقت"
          >
            {isPlaying ? <Pause className="w-4 h-4" aria-hidden="true" /> : <Play className="w-4 h-4" aria-hidden="true" />}
          </button>
          <div onClick={() => setViewMode('panel')} className="cursor-pointer min-w-0 flex-1">
            <div className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">{surahName}</div>
            <div className="text-[10px] font-bold text-emerald-700 dark:text-emerald-400 truncate">{activeReciter.name}</div>
          </div>
          <button
            type="button"
            onClick={() => setViewMode('panel')}
            className="px-2.5 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 text-[11px] font-extrabold transition shrink-0"
          >
            توسيع
          </button>
          <button
            type="button"
            onClick={() => setViewMode('fab')}
            className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 flex items-center justify-center shrink-0 transition"
            title="إغلاق"
          >
            <X className="w-3.5 h-3.5" aria-hidden="true" />
          </button>
        </div>
      )}

      {viewMode === 'panel' && (
        <div className="fixed bottom-[74px] right-4 sm:right-5 z-40 w-[86vw] max-w-[330px] max-h-[82vh] overflow-y-auto bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-2xl no-print">
          <div className="bg-gradient-to-l from-emerald-800 via-teal-800 to-slate-900 text-white px-3.5 py-2.5 flex items-center justify-between gap-2 rounded-t-2xl">
            <div className="flex items-center gap-2 min-w-0">
              <div className="w-7 h-7 rounded-lg bg-white/15 flex items-center justify-center shrink-0">
                <MoonStar className="w-4 h-4" aria-hidden="true" />
              </div>
              <div className="min-w-0">
                <div className="font-black text-xs sm:text-sm truncate leading-tight">القرآن الكريم</div>
                <div className="text-[10px] text-emerald-100 font-semibold truncate">
                  {activeReciter.shortName}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('mini')}
                className="px-2 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[10px] font-extrabold transition"
                title="تصغير إلى شريط"
              >
                تصغير
              </button>
              <button
                type="button"
                onClick={() => setViewMode('fab')}
                className="w-7 h-7 rounded-lg bg-white/15 hover:bg-white/25 text-white flex items-center justify-center transition"
                title="إغلاق النافذة"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>

          <div className="p-3 space-y-2.5">
            <div ref={reciterDropdownRef} className="relative">
              <button
                type="button"
                onClick={() => setIsReciterMenuOpen((prev) => !prev)}
                aria-expanded={isReciterMenuOpen}
                aria-haspopup="listbox"
                className="w-full flex items-center justify-between gap-2 rounded-xl border border-slate-200 dark:border-slate-700 bg-slate-50/90 dark:bg-slate-800 hover:border-emerald-500 dark:hover:border-emerald-500 px-3 py-2 text-right transition"
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 shrink-0">القارئ:</span>
                  <span className="text-xs font-black text-slate-900 dark:text-slate-100 truncate">
                    {activeReciter.name}
                  </span>
                </div>
                <span
                  className={`text-[11px] font-black text-emerald-700 dark:text-emerald-400 transition-transform duration-150 shrink-0 ${
                    isReciterMenuOpen ? 'rotate-180' : ''
                  }`}
                >
                  ▾
                </span>
              </button>

              {isReciterMenuOpen && (
                <div
                  role="listbox"
                  aria-label="اختر القارئ"
                  className="absolute inset-x-0 top-full mt-1 z-50 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 shadow-xl p-1 space-y-0.5"
                >
                  {QURAN_RECITERS.map((reciter) => {
                    const isActive = reciter.id === reciterId;
                    return (
                      <button
                        key={reciter.id}
                        type="button"
                        role="option"
                        aria-selected={isActive}
                        onClick={() => {
                          selectReciter(reciter.id);
                          setIsReciterMenuOpen(false);
                        }}
                        className={`w-full flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-lg text-xs font-black text-right transition ${
                          isActive
                            ? 'bg-emerald-600 text-white'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800'
                        }`}
                      >
                        <span className="truncate">{reciter.name}</span>
                        {isActive && <span className="text-[11px] shrink-0">✓</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            <div className="space-y-1">
              <div className="flex items-center justify-between">
                <label htmlFor="quran-surah-select" className="text-[11px] font-extrabold text-slate-700 dark:text-slate-300">
                  اختر السورة:
                </label>
                <span className="text-[10px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-md">
                  {surahNum} / 114
                </span>
              </div>
              <select
                id="quran-surah-select"
                value={surahNum}
                onChange={(e) => selectSurah(parseInt(e.target.value, 10), true)}
                className="w-full rounded-xl border border-slate-300 dark:border-slate-700 focus:border-emerald-600 focus:outline-none px-3 py-2 text-xs font-bold text-slate-800 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800"
              >
                {QURAN_SURAHS.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {idx + 1}. سورة {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-2.5 space-y-1.5">
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs sm:text-sm font-black text-slate-900 dark:text-slate-100 truncate">{surahName}</div>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-extrabold shrink-0 ${
                    isPlaying
                      ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isPlaying ? 'جاري التلاوة' : 'متوقف'}
                </span>
              </div>
              <div className="text-[11px] font-bold text-emerald-800 dark:text-emerald-300 truncate">
                {activeReciter.shortName} · {activeReciter.riwaya}
              </div>

              <div className="space-y-0.5 pt-0.5">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={0.1}
                  value={progressPct}
                  onChange={(e) => handleSeek(parseFloat(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer h-1.5"
                />
                <div className="flex items-center justify-between text-[10px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>{formatSecondsTime(currentTime)}</span>
                  <span>{formatSecondsTime(duration)}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-1.5">
              <button
                type="button"
                onClick={playPrev}
                className="py-2 px-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-extrabold text-[11px] transition flex items-center justify-center gap-1"
                title="السورة السابقة"
              >
                <SkipBack className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>السابقة</span>
              </button>
              <button
                type="button"
                onClick={togglePlayPause}
                className="col-span-2 py-2 px-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs transition flex items-center justify-center gap-1.5 shadow-xs"
              >
                {isPlaying ? <Pause className="w-3.5 h-3.5 shrink-0" aria-hidden="true" /> : <Play className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />}
                <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}</span>
              </button>
              <button
                type="button"
                onClick={playNext}
                className="py-2 px-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-extrabold text-[11px] transition flex items-center justify-center gap-1"
                title="السورة التالية"
              >
                <span>التالية</span>
                <SkipForward className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              </button>
            </div>

            <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={restartSurah}
                className="px-2.5 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-extrabold text-[11px] transition flex items-center gap-1"
              >
                <RotateCcw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>إعادة السورة</span>
              </button>

              <div className="flex items-center gap-1.5 min-w-[105px]">
                <Volume2 className="w-3.5 h-3.5 text-slate-600 dark:text-slate-300 shrink-0" aria-hidden="true" />
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-20 accent-emerald-600 cursor-pointer h-1.5"
                  title="مستوى الصوت"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-2.5 py-1.5 text-[11px] font-bold text-rose-700 dark:text-rose-300 leading-relaxed">
                {errorMsg}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
