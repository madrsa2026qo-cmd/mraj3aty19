import React, { useEffect, useRef, useState } from 'react';
import { QURAN_SURAHS } from '../data/curriculum';
import {
  formatSecondsTime,
  getPreferredQuranReciter,
  QuranReciterId,
  savePreferredQuranReciter,
} from '../utils/storage';

interface QuranReciterConfig {
  id: QuranReciterId;
  name: string;
  shortName: string;
  riwaya: string;
  baseUrl: string;
}

const QURAN_RECITERS: QuranReciterConfig[] = [
  {
    id: 'luhaidan',
    name: 'الشيخ محمد اللحيدان',
    shortName: 'محمد اللحيدان',
    riwaya: 'حفص عن عاصم',
    baseUrl: 'https://cdn.mp3quran.net/audio/muhammad-luhaidan/r1',
  },
  {
    id: 'dosari',
    name: 'الشيخ ياسر الدوسري',
    shortName: 'ياسر الدوسري',
    riwaya: 'حفص عن عاصم',
    baseUrl: 'https://cdn.mp3quran.net/audio/yasser-dosari/r1',
  },
];

function getReciterConfig(id: QuranReciterId): QuranReciterConfig {
  return QURAN_RECITERS.find((r) => r.id === id) || QURAN_RECITERS[0];
}

function getQuranAudioUrl(reciterId: QuranReciterId, surahNum: number): string {
  const padded = String(surahNum).padStart(3, '0');
  const reciter = getReciterConfig(reciterId);
  return `${reciter.baseUrl}/${padded}.mp3`;
}

export const QuranPlayer: React.FC = () => {
  const audioRef = useRef<HTMLAudioElement>(null);
  const [reciterId, setReciterId] = useState<QuranReciterId>(() => getPreferredQuranReciter());
  const [surahNum, setSurahNum] = useState(1);
  const [isPlaying, setIsPlaying] = useState(false);
  const [viewMode, setViewMode] = useState<'fab' | 'panel' | 'mini'>('fab');
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(0.85);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const activeReciter = getReciterConfig(reciterId);
  const surahName = `سورة ${QURAN_SURAHS[surahNum - 1]}`;

  const playAudio = (targetReciterId = reciterId, targetSurah = surahNum) => {
    const audio = audioRef.current;
    if (!audio) return;
    const expectedUrl = getQuranAudioUrl(targetReciterId, targetSurah);
    if (audio.src !== expectedUrl) {
      audio.src = expectedUrl;
    }
    audio.volume = volume;
    const p = audio.play();
    if (p !== undefined) {
      p.then(() => {
        setIsPlaying(true);
        setErrorMsg(null);
      }).catch(() => {
        setIsPlaying(false);
        setErrorMsg('تعذّر بدء التشغيل التلقائي. اضغط على زر تشغيل التلاوة مجدداً.');
      });
    }
  };

  const selectSurah = (numVal: number, autoPlay = true, targetReciterId = reciterId) => {
    const clamped = Math.min(114, Math.max(1, numVal || 1));
    setSurahNum(clamped);
    setErrorMsg(null);
    setCurrentTime(0);
    setDuration(0);
    const audio = audioRef.current;
    if (audio) {
      audio.src = getQuranAudioUrl(targetReciterId, clamped);
      audio.volume = volume;
      if (autoPlay) {
        playAudio(targetReciterId, clamped);
      } else {
        setIsPlaying(false);
      }
    }
  };

  useEffect(() => {
    const onReciterUpdated = (e: Event) => {
      const custom = e as CustomEvent<QuranReciterId>;
      const next = custom.detail || getPreferredQuranReciter();
      if (next !== reciterId) {
        const wasPlaying = isPlaying;
        setReciterId(next);
        selectSurah(surahNum, wasPlaying, next);
      }
    };
    window.addEventListener('mraj3aty:quran-reciter-updated', onReciterUpdated);
    return () => window.removeEventListener('mraj3aty:quran-reciter-updated', onReciterUpdated);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [reciterId, surahNum, isPlaying]);

  const selectReciter = (nextReciterId: QuranReciterId) => {
    if (nextReciterId === reciterId) return;
    const wasPlaying = isPlaying;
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
        src={getQuranAudioUrl(reciterId, surahNum)}
        onTimeUpdate={() => {
          if (audioRef.current) setCurrentTime(audioRef.current.currentTime);
        }}
        onLoadedMetadata={() => {
          if (audioRef.current) setDuration(audioRef.current.duration);
        }}
        onEnded={playNext}
        onError={() => {
          setIsPlaying(false);
          setErrorMsg('تعذّر تحميل ملف الصوت حالياً. تأكد من اتصالك بالإنترنت ثم حاول مرة أخرى.');
        }}
      />

      {viewMode !== 'mini' && (
        <button
          type="button"
          onClick={() => setViewMode((prev) => (prev === 'panel' ? 'fab' : 'panel'))}
          className="fixed bottom-5 right-5 z-40 px-4 py-3 rounded-2xl bg-gradient-to-l from-amber-600 via-emerald-700 to-teal-900 hover:opacity-95 text-white shadow-2xl ring-2 ring-amber-300/70 flex items-center gap-2.5 transition no-print"
          title={`القرآن الكريم - ${activeReciter.shortName}`}
        >
          <span className="text-xl leading-none">🎧</span>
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
            <span>{isPlaying ? '⏸' : '▶'}</span>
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
            className="w-7 h-7 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-black text-xs flex items-center justify-center shrink-0 transition"
            title="إغلاق"
          >
            ✕
          </button>
        </div>
      )}

      {viewMode === 'panel' && (
        <div className="fixed bottom-20 right-5 z-40 w-[92vw] max-w-md bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 shadow-2xl overflow-hidden no-print">
          <div className="bg-gradient-to-l from-emerald-800 via-teal-800 to-slate-900 text-white px-4 py-3.5 flex items-center justify-between gap-2">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-9 h-9 rounded-xl bg-white/15 flex items-center justify-center text-lg shrink-0">🕌</div>
              <div className="min-w-0">
                <div className="font-black text-xs sm:text-sm truncate">القرآن الكريم</div>
                <div className="text-[11px] text-emerald-100 font-semibold truncate">
                  القارئ: {activeReciter.name}
                </div>
              </div>
            </div>
            <div className="flex items-center gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => setViewMode('mini')}
                className="px-2.5 py-1 rounded-lg bg-white/15 hover:bg-white/25 text-white text-[11px] font-extrabold transition"
                title="تصغير إلى شريط"
              >
                تصغير
              </button>
              <button
                type="button"
                onClick={() => setViewMode('fab')}
                className="w-8 h-8 rounded-lg bg-white/15 hover:bg-white/25 text-white font-black text-xs flex items-center justify-center transition"
                title="إغلاق النافذة"
              >
                ✕
              </button>
            </div>
          </div>

          <div className="p-4 space-y-4">
            <div className="space-y-1.5">
              <div className="text-xs font-extrabold text-slate-700 dark:text-slate-300">اختر القارئ:</div>
              <div className="grid grid-cols-2 gap-1.5 p-1 rounded-2xl bg-slate-100 dark:bg-slate-800">
                {QURAN_RECITERS.map((reciter) => {
                  const isActive = reciter.id === reciterId;
                  return (
                    <button
                      key={reciter.id}
                      type="button"
                      onClick={() => selectReciter(reciter.id)}
                      className={`px-2.5 py-2 rounded-xl text-xs font-black transition truncate ${
                        isActive
                          ? 'bg-emerald-600 text-white shadow-xs'
                          : 'text-slate-700 dark:text-slate-300 hover:bg-white/70 dark:hover:bg-slate-700 hover:text-slate-900 dark:hover:text-white'
                      }`}
                    >
                      {reciter.shortName}
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label htmlFor="quran-surah-select" className="text-xs font-extrabold text-slate-700 dark:text-slate-300">
                  اختر السورة (114 سورة):
                </label>
                <span className="text-[11px] font-black text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/60 px-2 py-0.5 rounded-lg">
                  سورة رقم {surahNum}
                </span>
              </div>
              <select
                id="quran-surah-select"
                value={surahNum}
                onChange={(e) => selectSurah(parseInt(e.target.value, 10), true)}
                className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 focus:border-emerald-600 focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 bg-slate-50/70 dark:bg-slate-800"
              >
                {QURAN_SURAHS.map((name, idx) => (
                  <option key={name} value={idx + 1}>
                    {idx + 1}. سورة {name}
                  </option>
                ))}
              </select>
            </div>

            <div className="rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200/80 dark:border-slate-700 p-3.5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <div className="text-sm sm:text-base font-black text-slate-900 dark:text-slate-100">{surahName}</div>
                <span
                  className={`px-2.5 py-0.5 rounded-full text-[11px] font-extrabold ${
                    isPlaying
                      ? 'bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-300'
                      : 'bg-slate-200 dark:bg-slate-700 text-slate-700 dark:text-slate-300'
                  }`}
                >
                  {isPlaying ? 'جاري التلاوة' : 'متوقف'}
                </span>
              </div>
              <div className="text-xs font-bold text-emerald-800 dark:text-emerald-300">
                القارئ: {activeReciter.shortName} · {activeReciter.riwaya}
              </div>

              <div className="space-y-1 pt-1">
                <input
                  type="range"
                  min={0}
                  max={100}
                  step={0.1}
                  value={progressPct}
                  onChange={(e) => handleSeek(parseFloat(e.target.value))}
                  className="w-full accent-emerald-600 cursor-pointer"
                />
                <div className="flex items-center justify-between text-[11px] font-bold text-slate-500 dark:text-slate-400 tabular-nums">
                  <span>{formatSecondsTime(currentTime)}</span>
                  <span>{formatSecondsTime(duration)}</span>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-4 gap-2">
              <button
                type="button"
                onClick={playPrev}
                className="py-2.5 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-extrabold text-xs transition flex items-center justify-center gap-1"
                title="السورة السابقة"
              >
                <span>⏮</span>
                <span>السابقة</span>
              </button>
              <button
                type="button"
                onClick={togglePlayPause}
                className="col-span-2 py-2.5 px-3 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white font-black text-xs sm:text-sm transition flex items-center justify-center gap-1.5 shadow-xs"
              >
                <span>{isPlaying ? '⏸' : '▶'}</span>
                <span>{isPlaying ? 'إيقاف مؤقت' : 'تشغيل التلاوة'}</span>
              </button>
              <button
                type="button"
                onClick={playNext}
                className="py-2.5 px-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-100 font-extrabold text-xs transition flex items-center justify-center gap-1"
                title="السورة التالية"
              >
                <span>التالية</span>
                <span>⏭</span>
              </button>
            </div>

            <div className="flex items-center justify-between gap-3 pt-1 border-t border-slate-100 dark:border-slate-800">
              <button
                type="button"
                onClick={restartSurah}
                className="px-3 py-1.5 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 font-extrabold text-xs transition flex items-center gap-1"
              >
                <span>↺</span>
                <span>إعادة تشغيل السورة</span>
              </button>

              <div className="flex items-center gap-2 min-w-[130px]">
                <span className="text-xs font-extrabold text-slate-600 dark:text-slate-300">🔊</span>
                <input
                  type="range"
                  min={0}
                  max={1}
                  step={0.05}
                  value={volume}
                  onChange={(e) => handleVolumeChange(parseFloat(e.target.value))}
                  className="w-24 accent-emerald-600 cursor-pointer"
                  title="مستوى الصوت"
                />
              </div>
            </div>

            {errorMsg && (
              <div className="rounded-xl bg-rose-50 dark:bg-rose-950/60 border border-rose-200 dark:border-rose-800 px-3 py-2 text-xs font-bold text-rose-700 dark:text-rose-300 leading-relaxed">
                {errorMsg}
              </div>
            )}
          </div>
        </div>
      )}
    </>
  );
};
