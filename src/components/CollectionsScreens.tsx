import React, { useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  Award,
  Bookmark,
  BookOpen,
  Check,
  CheckCircle2,
  Copy,
  FolderOpen,
  Layers,
  Library,
  Lock,
  RefreshCw,
  Search,
  Shuffle,
  Star,
  Volume2,
  X,
} from 'lucide-react';
import { ACHIEVEMENTS_CATALOG, GLOSSARY_TERMS, LESSONS_DATA, SUBJECT_META } from '../data/curriculum';
import {
  AchievementMetrics,
  AchievementTier,
  GlossaryTerm,
  SavedExamSummary,
  SavedQuestionItem,
  SubjectKey,
} from '../types';
import {
  getMasteredGlossaryTerms,
  getSavedGlossaryTerms,
  saveGlossaryTerms,
  saveMasteredGlossaryTerms,
  shuffleArray,
} from '../utils/storage';
import { SubjectIcon } from './SubjectIcon';
import { QuestionMediaFigure } from './QuestionMediaFigure';

interface SavedQuestionsScreenProps {
  savedQuestions: SavedQuestionItem[];
  onRemoveQuestion: (index: number) => void;
  onClearAll: () => void;
}

export const SavedQuestionsScreen: React.FC<SavedQuestionsScreenProps> = ({
  savedQuestions,
  onRemoveQuestion,
  onClearAll,
}) => {
  const mediaByQuestionId = useMemo(() => {
    const map = new Map<string, NonNullable<(typeof LESSONS_DATA)[number]['questions'][number]['media']>>();
    for (const lesson of LESSONS_DATA) {
      for (const q of lesson.questions) {
        if (q.media) map.set(q.id, q.media);
      }
    }
    return map;
  }, []);

  return (
    <section className="space-y-5">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <Bookmark className="w-6 h-6 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
            <span>الأسئلة المحفوظة</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            الأسئلة التي قمت بحفظها للمراجعة السريعة وتثبيت الفهم.
          </p>
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="px-4 py-2 rounded-2xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/70 text-rose-700 dark:text-rose-300 font-bold text-xs sm:text-sm transition"
        >
          مسح الكل
        </button>
      </div>

      <div className="space-y-4">
        {savedQuestions.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2.5">
            <div className="w-14 h-14 rounded-2xl bg-emerald-50 dark:bg-emerald-950/60 text-emerald-600 dark:text-emerald-400 flex items-center justify-center mx-auto">
              <Bookmark className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="font-black text-slate-800 dark:text-slate-100">لا توجد أسئلة محفوظة حتى الآن</div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              يمكنك حفظ أي سؤال أثناء الاختبار بالضغط على زر «حفظ» أعلى السؤال.
            </p>
          </div>
        ) : (
          savedQuestions.map((item, idx) => {
            const media = item.media || mediaByQuestionId.get(item.id) || null;
            return (
            <div
              key={item.id + idx}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
                  {item.subjectName} • {item.lessonTitle}
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveQuestion(idx)}
                  className="px-3 py-1 rounded-xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/70 text-rose-700 dark:text-rose-300 text-xs font-extrabold transition"
                >
                  حذف
                </button>
              </div>
              <div className="font-black text-base text-slate-900 dark:text-white">{item.q}</div>
              <QuestionMediaFigure question={{ id: item.id, media }} compact />
              <div className="text-xs font-extrabold text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200/70 dark:border-emerald-800/70 px-3.5 py-2 rounded-xl flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" aria-hidden="true" />
                <span>الإجابة الصحيحة: {item.correctOption}</span>
              </div>
              <div className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{item.explanation}</div>
            </div>
            );
          })
        )}
      </div>
    </section>
  );
};

interface SavedExamsScreenProps {
  savedExams: SavedExamSummary[];
  onRemoveExam: (index: number) => void;
  onClearAll: () => void;
}

export const SavedExamsScreen: React.FC<SavedExamsScreenProps> = ({ savedExams, onRemoveExam, onClearAll }) => {
  return (
    <section className="space-y-5">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 shadow-sm flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
            <FolderOpen className="w-6 h-6 text-teal-600 dark:text-teal-400 shrink-0" aria-hidden="true" />
            <span>الاختبارات المحفوظة</span>
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400 mt-1">
            الاختبارات التي قمت بحفظها بعد إنهائها لاستعراض نتائجها ومراجعتها في أي وقت.
          </p>
        </div>
        <button
          type="button"
          onClick={onClearAll}
          className="px-4 py-2 rounded-2xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/70 text-rose-700 dark:text-rose-300 font-bold text-xs sm:text-sm transition"
        >
          مسح الكل
        </button>
      </div>

      <div className="space-y-4">
        {savedExams.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2.5">
            <div className="w-14 h-14 rounded-2xl bg-teal-50 dark:bg-teal-950/60 text-teal-600 dark:text-teal-400 flex items-center justify-center mx-auto">
              <FolderOpen className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="font-black text-slate-800 dark:text-slate-100">لا توجد اختبارات محفوظة</div>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              بعد إنهاء أي اختبار يمكنك الضغط على «حفظ الاختبار» للاحتفاظ بنتيجتك هنا.
            </p>
          </div>
        ) : (
          savedExams.map((ex, idx) => (
            <div
              key={ex.id + idx}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 shadow-sm flex flex-wrap items-center justify-between gap-4"
            >
              <div className="space-y-1">
                <div className="text-xs font-extrabold text-teal-700 dark:text-teal-400">
                  {ex.subjectName} • {ex.date}
                </div>
                <div className="font-black text-base text-slate-900 dark:text-white">
                  النتيجة: {Number(ex.correct) || 0} من {Number(ex.total) || 0} ({Number(ex.percentage) || 0}%)
                </div>
              </div>
              <div className="flex items-center gap-2">
                <span
                  className={`px-3.5 py-1.5 rounded-xl font-black text-sm ${
                    ex.percentage >= 80
                      ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                      : 'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300'
                  }`}
                >
                  {Number(ex.percentage) || 0}%
                </span>
                <button
                  type="button"
                  onClick={() => onRemoveExam(idx)}
                  className="px-3 py-1.5 rounded-xl bg-rose-50 dark:bg-rose-950/60 hover:bg-rose-100 dark:hover:bg-rose-900/70 text-rose-700 dark:text-rose-300 text-xs font-extrabold transition"
                >
                  حذف
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </section>
  );
};

function getGlossaryTermKey(t: GlossaryTerm): string {
  return `${t.subject}::${t.en}::${t.ar}`;
}

function normalizeArabicInitial(text: string): string {
  const first = text.trim().charAt(0);
  if (first === 'أ' || first === 'إ' || first === 'آ') return 'ا';
  return first;
}

function renderHighlightedText(text: string, query: string): React.ReactNode {
  const q = query.trim();
  if (!q) return text;
  const lowerText = text.toLowerCase();
  const lowerQ = q.toLowerCase();
  const idx = lowerText.indexOf(lowerQ);
  if (idx === -1) return text;
  const before = text.slice(0, idx);
  const match = text.slice(idx, idx + q.length);
  const after = text.slice(idx + q.length);
  return (
    <>
      {before}
      <mark className="bg-amber-200/80 dark:bg-amber-500/40 text-slate-900 dark:text-amber-100 rounded px-0.5">{match}</mark>
      {after}
    </>
  );
}

interface GlossaryScreenProps {
  onMasteredCountChange?: (count: number) => void;
  externalSavedKeys?: string[];
  externalMasteredKeys?: string[];
  onGlossaryChange?: (savedKeys: string[], masteredKeys: string[]) => void;
}

export const GlossaryScreen: React.FC<GlossaryScreenProps> = ({
  onMasteredCountChange,
  externalSavedKeys,
  externalMasteredKeys,
  onGlossaryChange,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectKey>('all');
  const [unitFilter, setUnitFilter] = useState('all');
  const [letterFilter, setLetterFilter] = useState<string>('all');
  const [sortMode, setSortMode] = useState<'ar' | 'en' | 'lesson'>('ar');
  const [onlyFavorites, setOnlyFavorites] = useState(false);
  const [studyMode, setStudyMode] = useState<'browse' | 'flashcards'>('browse');

  const [savedKeys, setSavedKeys] = useState<string[]>(() => externalSavedKeys ?? getSavedGlossaryTerms());
  const [masteredKeys, setMasteredKeys] = useState<string[]>(
    () => externalMasteredKeys ?? getMasteredGlossaryTerms(),
  );
  const [copiedKey, setCopiedKey] = useState<string | null>(null);
  const [speakingKey, setSpeakingKey] = useState<string | null>(null);

  React.useEffect(() => {
    if (externalSavedKeys) setSavedKeys(externalSavedKeys);
  }, [externalSavedKeys]);

  React.useEffect(() => {
    if (externalMasteredKeys) setMasteredKeys(externalMasteredKeys);
  }, [externalMasteredKeys]);

  // Flashcards state
  const [cardIndex, setCardIndex] = useState(0);
  const [cardFlipped, setCardFlipped] = useState(false);
  const [shuffledOrder, setShuffledOrder] = useState<string[] | null>(null);

  const savedSet = useMemo(() => new Set(savedKeys), [savedKeys]);
  const masteredSet = useMemo(() => new Set(masteredKeys), [masteredKeys]);

  const subjectCounts = useMemo(() => {
    const counts: Record<'all' | SubjectKey, number> = {
      all: GLOSSARY_TERMS.length,
      biology: 0,
      kifayat: 0,
      chemistry: 0,
      english: 0,
      critical_thinking: 0,
      quran: 0,
      digital_tech: 0,
      math: 0,
    };
    GLOSSARY_TERMS.forEach((t) => {
      counts[t.subject] = (counts[t.subject] || 0) + 1;
    });
    return counts;
  }, []);

  const availableUnits = useMemo(
    () =>
      Array.from(
        new Set(
          (subjectFilter === 'all' ? GLOSSARY_TERMS : GLOSSARY_TERMS.filter((t) => t.subject === subjectFilter)).map(
            (t) => t.unit,
          ),
        ),
      ),
    [subjectFilter],
  );

  const baseScopedTerms = useMemo(() => {
    return GLOSSARY_TERMS.filter((item) => {
      if (subjectFilter !== 'all' && item.subject !== subjectFilter) return false;
      if (unitFilter !== 'all' && item.unit !== unitFilter) return false;
      if (onlyFavorites && !savedSet.has(getGlossaryTermKey(item))) return false;
      const q = searchQuery.trim().toLowerCase();
      if (q) {
        const hay = `${item.ar} ${item.en} ${item.def} ${item.lesson}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [onlyFavorites, savedSet, searchQuery, subjectFilter, unitFilter]);

  const availableLetters = useMemo(() => {
    const set = new Set<string>();
    baseScopedTerms.forEach((t) => {
      const ch = normalizeArabicInitial(t.ar);
      if (ch) set.add(ch);
    });
    return Array.from(set).sort((a, b) => a.localeCompare(b, 'ar'));
  }, [baseScopedTerms]);

  const filtered = useMemo(() => {
    const list =
      letterFilter === 'all'
        ? baseScopedTerms
        : baseScopedTerms.filter((t) => normalizeArabicInitial(t.ar) === letterFilter);

    return [...list].sort((a, b) => {
      if (sortMode === 'en') return a.en.localeCompare(b.en, 'en');
      if (sortMode === 'lesson') return a.lesson.localeCompare(b.lesson, 'ar');
      return a.ar.localeCompare(b.ar, 'ar');
    });
  }, [baseScopedTerms, letterFilter, sortMode]);

  const grouped = useMemo(() => {
    const map: Record<string, GlossaryTerm[]> = {};
    filtered.forEach((term) => {
      const subjName = (SUBJECT_META[term.subject] || SUBJECT_META.biology).name;
      const key = `${subjName} — ${term.unit}`;
      if (!map[key]) map[key] = [];
      map[key].push(term);
    });
    return map;
  }, [filtered]);

  // Flashcards deck derived cleanly from filtered terms
  const flashcardDeck = useMemo(() => {
    if (!shuffledOrder) return filtered;
    const byKey = new Map(filtered.map((t) => [getGlossaryTermKey(t), t]));
    const ordered = shuffledOrder.map((k) => byKey.get(k)).filter(Boolean) as GlossaryTerm[];
    // Append any newly included terms not in shuffledOrder
    const included = new Set(ordered.map(getGlossaryTermKey));
    filtered.forEach((t) => {
      if (!included.has(getGlossaryTermKey(t))) ordered.push(t);
    });
    return ordered;
  }, [filtered, shuffledOrder]);

  const safeCardIndex = flashcardDeck.length > 0 ? Math.min(cardIndex, flashcardDeck.length - 1) : 0;
  const activeCard = flashcardDeck[safeCardIndex] || null;
  const masteredInDeckCount = useMemo(
    () => flashcardDeck.filter((t) => masteredSet.has(getGlossaryTermKey(t))).length,
    [flashcardDeck, masteredSet],
  );

  const toggleFavorite = (term: GlossaryTerm) => {
    const k = getGlossaryTermKey(term);
    setSavedKeys((prev) => {
      const next = prev.includes(k) ? prev.filter((x) => x !== k) : [...prev, k];
      saveGlossaryTerms(next);
      onGlossaryChange?.(next, masteredKeys);
      return next;
    });
  };

  const toggleMastered = (term: GlossaryTerm) => {
    const k = getGlossaryTermKey(term);
    const next = masteredKeys.includes(k) ? masteredKeys.filter((x) => x !== k) : [...masteredKeys, k];
    setMasteredKeys(next);
    saveMasteredGlossaryTerms(next);
    onGlossaryChange?.(savedKeys, next);
    onMasteredCountChange?.(next.length);
  };

  const handleCopyTerm = (term: GlossaryTerm) => {
    const k = getGlossaryTermKey(term);
    const text = `${term.ar} (${term.en}): ${term.def}`;
    if (typeof navigator !== 'undefined' && navigator.clipboard) {
      navigator.clipboard.writeText(text).catch(() => {});
    }
    setCopiedKey(k);
    window.setTimeout(() => {
      setCopiedKey((curr) => (curr === k ? null : curr));
    }, 1600);
  };

  const handleSpeakTerm = (term: GlossaryTerm) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    const k = getGlossaryTermKey(term);
    try {
      window.speechSynthesis.cancel();
      const cleanEnglish = term.en.replace(/\([^)]*\)/g, '').replace(/[\/&]/g, ' ').trim();
      const utter = new SpeechSynthesisUtterance(cleanEnglish || term.en);
      utter.lang = 'en-US';
      utter.rate = 0.92;
      setSpeakingKey(k);
      utter.onend = () => setSpeakingKey((curr) => (curr === k ? null : curr));
      utter.onerror = () => setSpeakingKey((curr) => (curr === k ? null : curr));
      window.speechSynthesis.speak(utter);
    } catch {
      setSpeakingKey(null);
    }
  };

  const resetAllFilters = () => {
    setSearchQuery('');
    setSubjectFilter('all');
    setUnitFilter('all');
    setLetterFilter('all');
    setOnlyFavorites(false);
    setSortMode('ar');
    setCardIndex(0);
    setCardFlipped(false);
    setShuffledOrder(null);
  };

  const subjectTabs: { key: 'all' | SubjectKey; label: string }[] = [
    { key: 'all', label: 'جميع المواد' },
    { key: 'biology', label: 'الأحياء 1' },
    { key: 'kifayat', label: 'الكفايات 1-1' },
    { key: 'chemistry', label: 'الكيمياء 1' },
    { key: 'english', label: 'الإنجليزية' },
    { key: 'critical_thinking', label: 'التفكير الناقد' },
    { key: 'quran', label: 'القرآن وتفسيره' },
    { key: 'digital_tech', label: 'التقنية الرقمية 1' },
    { key: 'math', label: 'الرياضيات 1-1' },
  ];

  const subjectAccentText: Record<SubjectKey, string> = {
    biology: 'text-emerald-700 dark:text-emerald-400',
    kifayat: 'text-sky-700 dark:text-sky-400',
    chemistry: 'text-violet-700 dark:text-violet-400',
    english: 'text-rose-700 dark:text-rose-400',
    critical_thinking: 'text-teal-700 dark:text-teal-400',
    quran: 'text-amber-700 dark:text-amber-400',
    digital_tech: 'text-cyan-700 dark:text-cyan-400',
    math: 'text-indigo-700 dark:text-indigo-400',
  };

  return (
    <section className="space-y-5">
      {/* لوحة التحكم والبحث */}
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-4">
          <div className="space-y-1">
            <div className="text-xs font-extrabold text-emerald-700 dark:text-emerald-400">
              المرجع التفاعلي الشامل · منصة مراجعاتي | Mraj3aty
            </div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
              <BookOpen className="w-6 h-6 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>قاموس المصطلحات والمفاهيم</span>
            </h1>
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400 font-semibold tabular-nums pt-0.5">
              <span>الظاهر: {filtered.length} من {GLOSSARY_TERMS.length} مصطلح</span>
              <span aria-hidden="true">·</span>
              <span>المحفوظة للمراجعة: {savedKeys.length}</span>
              <span aria-hidden="true">·</span>
              <span>المُتقنة بالبطاقات: {masteredKeys.length}</span>
            </div>
          </div>

          {/* مبدّل الوضع: القاموس / بطاقات الاستذكار */}
          <div className="flex items-center gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-2xl shrink-0">
            <button
              type="button"
              onClick={() => setStudyMode('browse')}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition whitespace-nowrap inline-flex items-center gap-1.5 ${
                studyMode === 'browse'
                  ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Library className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>استعراض القاموس</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setStudyMode('flashcards');
                setCardIndex(0);
                setCardFlipped(false);
              }}
              className={`px-3.5 py-2 rounded-xl text-xs font-black transition whitespace-nowrap inline-flex items-center gap-1.5 ${
                studyMode === 'flashcards'
                  ? 'bg-white dark:bg-slate-900 text-emerald-800 dark:text-emerald-300 shadow-xs'
                  : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <Layers className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>بطاقات الاستذكار</span>
            </button>
          </div>
        </div>

        {/* تبويبات المواد السريعة */}
        <div className="flex flex-wrap items-center gap-2">
          {subjectTabs.map((tab) => {
            const active = subjectFilter === tab.key;
            return (
              <button
                key={tab.key}
                type="button"
                onClick={() => {
                  setSubjectFilter(tab.key);
                  setUnitFilter('all');
                  setLetterFilter('all');
                  setCardIndex(0);
                  setCardFlipped(false);
                }}
                className={`px-3.5 py-2 rounded-xl border text-xs font-extrabold transition flex items-center gap-1.5 whitespace-nowrap ${
                  active
                    ? 'bg-emerald-600 text-white border-emerald-600 shadow-xs'
                    : 'bg-slate-50/70 dark:bg-slate-800/80 text-slate-700 dark:text-slate-200 border-slate-200 dark:border-slate-700 hover:border-emerald-400 hover:bg-white dark:hover:bg-slate-800'
                }`}
              >
                {tab.key !== 'all' && (
                  <SubjectIcon subject={tab.key} className="w-4 h-4 shrink-0" englishClassName="w-4 h-4 shrink-0" />
                )}
                <span>{tab.label}</span>
                <span className={`tabular-nums text-[11px] ${active ? 'text-emerald-100' : 'text-slate-400 dark:text-slate-500'}`}>
                  ({subjectCounts[tab.key]})
                </span>
              </button>
            );
          })}
        </div>

        {/* صف البحث والتصفية */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-5">
            <label htmlFor="glossary-search-input" className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5">
              بحث فوري في المصطلحات والتعريفات
            </label>
            <div className="relative">
              <input
                id="glossary-search-input"
                type="text"
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setCardIndex(0);
                }}
                placeholder="ابحث بالعربية أو الإنجليزية أو اسم الدرس..."
                className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 focus:border-emerald-600 dark:focus:border-emerald-500 focus:outline-none px-4 py-2.5 text-sm font-semibold text-slate-800 dark:text-slate-100 bg-slate-50/60 dark:bg-slate-800/80 placeholder:text-slate-400 dark:placeholder:text-slate-500"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => setSearchQuery('')}
                  aria-label="مسح البحث"
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 dark:hover:text-slate-200 px-1.5 py-0.5 rounded-lg flex items-center justify-center"
                >
                  <X className="w-3.5 h-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          </div>

          <div className="md:col-span-3">
            <label htmlFor="glossary-unit-filter" className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5">
              الوحدة / الفترة
            </label>
            <select
              id="glossary-unit-filter"
              value={unitFilter}
              onChange={(e) => {
                setUnitFilter(e.target.value);
                setCardIndex(0);
              }}
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 focus:border-emerald-600 focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800"
            >
              <option value="all">جميع الوحدات</option>
              {availableUnits.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <label htmlFor="glossary-sort-select" className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5">
              الترتيب
            </label>
            <select
              id="glossary-sort-select"
              value={sortMode}
              onChange={(e) => setSortMode(e.target.value as 'ar' | 'en' | 'lesson')}
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 focus:border-emerald-600 focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800"
            >
              <option value="ar">أبجدي (أ - ي)</option>
              <option value="en">أبجدي (A - Z)</option>
              <option value="lesson">حسب الدرس</option>
            </select>
          </div>

          <div className="md:col-span-2 flex items-end">
            <button
              type="button"
              onClick={() => {
                setOnlyFavorites((v) => !v);
                setCardIndex(0);
                setCardFlipped(false);
              }}
              className={`w-full rounded-2xl border px-3 py-2.5 text-xs font-black transition whitespace-nowrap inline-flex items-center justify-center gap-1.5 ${
                onlyFavorites
                  ? 'bg-amber-500 text-white border-amber-500 shadow-xs'
                  : 'bg-white dark:bg-slate-800 text-slate-700 dark:text-slate-200 border-slate-300 dark:border-slate-700 hover:border-amber-400'
              }`}
            >
              <Star className={`w-3.5 h-3.5 shrink-0 ${onlyFavorites ? 'fill-current' : 'text-amber-500'}`} aria-hidden="true" />
              <span>المفضلة ({savedKeys.length})</span>
            </button>
          </div>
        </div>

        {/* شريط الحروف الأبجدية السريع (في وضع الاستعراض) */}
        {studyMode === 'browse' && availableLetters.length > 1 && (
          <div className="flex flex-wrap items-center gap-1.5 pt-1 border-t border-slate-100 dark:border-slate-800">
            <span className="text-[11px] font-extrabold text-slate-500 dark:text-slate-400 ml-1">فهرس سريع:</span>
            <button
              type="button"
              onClick={() => setLetterFilter('all')}
              className={`px-2.5 py-1 rounded-lg text-xs font-extrabold transition ${
                letterFilter === 'all'
                  ? 'bg-slate-900 dark:bg-emerald-600 text-white'
                  : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700'
              }`}
            >
              الكل
            </button>
            {availableLetters.map((letter) => (
              <button
                key={letter}
                type="button"
                onClick={() => setLetterFilter((curr) => (curr === letter ? 'all' : letter))}
                className={`w-7 h-7 rounded-lg text-xs font-black transition flex items-center justify-center ${
                  letterFilter === letter
                    ? 'bg-emerald-600 text-white'
                    : 'bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-200 hover:bg-emerald-50 dark:hover:bg-emerald-950/50 hover:text-emerald-800 dark:hover:text-emerald-300'
                }`}
              >
                {letter}
              </button>
            ))}
            {(searchQuery || subjectFilter !== 'all' || unitFilter !== 'all' || letterFilter !== 'all' || onlyFavorites) && (
              <button
                type="button"
                onClick={resetAllFilters}
                className="mr-auto px-3 py-1 rounded-lg bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 text-xs font-extrabold transition"
              >
                إعادة ضبط الكل
              </button>
            )}
          </div>
        )}
      </div>

      {/* حالة عدم وجود نتائج */}
      {filtered.length === 0 ? (
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-3">
          <div className="w-14 h-14 rounded-2xl bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 flex items-center justify-center mx-auto">
            <Search className="w-7 h-7" aria-hidden="true" />
          </div>
          <div className="font-black text-slate-800 dark:text-slate-100">
            {onlyFavorites
              ? 'قائمة المصطلحات المحفوظة فارغة حالياً'
              : subjectFilter !== 'all' && subjectCounts[subjectFilter] === 0 && !searchQuery
                ? `لم تُضف مصطلحات معتمدة لمادة ${SUBJECT_META[subjectFilter].name} بعد`
                : 'لا توجد مصطلحات مطابقة لبحثك'}
          </div>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            {onlyFavorites
              ? 'اضغط على نجمة الحفظ (☆) بجانب أي مصطلح لإضافته إلى قائمة مراجعتك السريعة.'
              : subjectFilter !== 'all' && subjectCounts[subjectFilter] === 0 && !searchQuery
                ? 'ستُضاف مصطلحات المادة ومفاهيمها تلقائياً عند اعتماد ملفات المنهج الرسمية.'
                : 'جرّب تعديل كلمات البحث أو إعادة ضبط التصفية لعرض جميع المصطلحات.'}
          </p>
          <button
            type="button"
            onClick={resetAllFilters}
            className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-black transition"
          >
            عرض جميع المصطلحات
          </button>
        </div>
      ) : studyMode === 'flashcards' && activeCard ? (
        /* ================= وضع بطاقات الاستذكار التفاعلية ================= */
        <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-8 shadow-sm space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="space-y-1">
              <div className="text-xs font-black text-emerald-700 dark:text-emerald-400">تدريب البطاقات التفاعلية</div>
              <div className="text-xs text-slate-500 dark:text-slate-400 font-bold tabular-nums">
                بطاقة {safeCardIndex + 1} من {flashcardDeck.length} · تم إتقان {masteredInDeckCount} من {flashcardDeck.length}
              </div>
            </div>
            <button
              type="button"
              onClick={() => {
                const keys = shuffleArray(filtered.map(getGlossaryTermKey));
                setShuffledOrder(keys);
                setCardIndex(0);
                setCardFlipped(false);
              }}
              className="px-3.5 py-2 rounded-xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-800 dark:text-slate-200 text-xs font-extrabold transition inline-flex items-center gap-1.5"
            >
              <Shuffle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
              <span>خلط البطاقات</span>
            </button>
          </div>

          <div className="w-full h-2 rounded-full bg-slate-100 dark:bg-slate-800 overflow-hidden">
            <div
              className="h-full bg-emerald-600 transition-all duration-300"
              style={{
                width: `${flashcardDeck.length > 0 ? Math.round(((safeCardIndex + 1) / flashcardDeck.length) * 100) : 0}%`,
              }}
            />
          </div>

          {/* البطاقة القابلة للقلب */}
          <div
            onClick={() => setCardFlipped((f) => !f)}
            className={`cursor-pointer rounded-3xl border-2 p-6 sm:p-10 min-h-[260px] flex flex-col justify-between transition select-none ${
              cardFlipped
                ? 'bg-emerald-50/50 dark:bg-emerald-950/30 border-emerald-400 dark:border-emerald-600'
                : 'bg-slate-50/70 dark:bg-slate-800/60 border-slate-200 dark:border-slate-700 hover:border-emerald-400'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400 font-bold">
              <div className="flex items-center gap-2">
                <span className={subjectAccentText[activeCard.subject]}>
                  {(SUBJECT_META[activeCard.subject] || SUBJECT_META.biology).name}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeCard.unit}</span>
                <span aria-hidden="true">·</span>
                <span>{activeCard.lesson}</span>
              </div>
              <span className="text-xs font-black text-emerald-700 dark:text-emerald-400">
                {cardFlipped ? 'التعريف العلمي' : 'الوجه الأمامي — اضغط لإظهار التعريف'}
              </span>
            </div>

            {!cardFlipped ? (
              <div className="text-center py-6 space-y-3">
                <h2 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white">{activeCard.ar}</h2>
                <div className="text-base sm:text-lg font-extrabold text-emerald-700 dark:text-emerald-400" dir="ltr">
                  {activeCard.en}
                </div>
              </div>
            ) : (
              <div className="text-center py-6 space-y-3 max-w-2xl mx-auto">
                <div className="text-sm font-extrabold text-slate-500 dark:text-slate-400">
                  {activeCard.ar} — <span dir="ltr">{activeCard.en}</span>
                </div>
                <p className="text-base sm:text-xl font-bold text-slate-900 dark:text-white leading-relaxed">{activeCard.def}</p>
              </div>
            )}

            <div
              className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-slate-200/70 dark:border-slate-700/80"
              onClick={(e) => e.stopPropagation()}
            >
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleSpeakTerm(activeCard)}
                  className="px-3 py-1.5 rounded-xl bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-slate-700 dark:text-slate-200 text-xs font-extrabold transition inline-flex items-center gap-1.5"
                >
                  <Volume2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                  <span>{speakingKey === getGlossaryTermKey(activeCard) ? 'جارٍ النطق...' : 'استمع للنطق'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => toggleFavorite(activeCard)}
                  className={`px-3 py-1.5 rounded-xl border text-xs font-extrabold transition inline-flex items-center gap-1.5 ${
                    savedSet.has(getGlossaryTermKey(activeCard))
                      ? 'bg-amber-50 dark:bg-amber-950/60 border-amber-300 dark:border-amber-700 text-amber-800 dark:text-amber-200'
                      : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-amber-300'
                  }`}
                >
                  <Star
                    className={`w-3.5 h-3.5 shrink-0 ${savedSet.has(getGlossaryTermKey(activeCard)) ? 'fill-amber-500 text-amber-500' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{savedSet.has(getGlossaryTermKey(activeCard)) ? 'محفوظ' : 'حفظ'}</span>
                </button>
              </div>

              <button
                type="button"
                onClick={() => toggleMastered(activeCard)}
                className={`px-3.5 py-1.5 rounded-xl border text-xs font-black transition inline-flex items-center gap-1.5 ${
                  masteredSet.has(getGlossaryTermKey(activeCard))
                    ? 'bg-emerald-600 border-emerald-600 text-white'
                    : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-700 text-slate-700 dark:text-slate-200 hover:border-emerald-500'
                }`}
              >
                <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>{masteredSet.has(getGlossaryTermKey(activeCard)) ? 'تم إتقانه' : 'تحديد كمُتقن'}</span>
              </button>
            </div>
          </div>

          {/* أزرار التنقل بين البطاقات */}
          <div className="flex items-center justify-between gap-3">
            <button
              type="button"
              disabled={safeCardIndex === 0}
              onClick={() => {
                setCardIndex((i) => Math.max(0, i - 1));
                setCardFlipped(false);
              }}
              className="px-5 py-2.5 rounded-2xl bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 disabled:opacity-40 text-slate-800 dark:text-slate-200 text-xs sm:text-sm font-black transition"
            >
              → البطاقة السابقة
            </button>

            <button
              type="button"
              onClick={() => setCardFlipped((f) => !f)}
              className="px-5 py-2.5 rounded-2xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs sm:text-sm font-black transition inline-flex items-center gap-1.5"
            >
              <span>{cardFlipped ? 'عرض المصطلح' : 'اكشف التعريف'}</span>
              <RefreshCw className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
            </button>

            <button
              type="button"
              disabled={safeCardIndex >= flashcardDeck.length - 1}
              onClick={() => {
                setCardIndex((i) => Math.min(flashcardDeck.length - 1, i + 1));
                setCardFlipped(false);
              }}
              className="px-5 py-2.5 rounded-2xl bg-slate-900 dark:bg-slate-700 hover:bg-slate-800 dark:hover:bg-slate-600 disabled:opacity-40 text-white text-xs sm:text-sm font-black transition"
            >
              البطاقة التالية ←
            </button>
          </div>
        </div>
      ) : (
        /* ================= وضع استعراض القاموس ================= */
        <div className="space-y-6">
          {Object.entries(grouped).map(([groupTitle, terms]) => (
            <div
              key={groupTitle}
              className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 sm:p-6 shadow-sm space-y-4"
            >
              <div className="flex items-center justify-between border-b border-slate-100 dark:border-slate-800 pb-3">
                <h2 className="font-black text-base text-slate-900 dark:text-white">{groupTitle}</h2>
                <span className="text-xs font-extrabold text-slate-500 dark:text-slate-400 tabular-nums">
                  {terms.length} مصطلح
                </span>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {terms.map((t) => {
                  const key = getGlossaryTermKey(t);
                  const isSaved = savedSet.has(key);
                  const isMastered = masteredSet.has(key);
                  const isCopied = copiedKey === key;
                  const isSpeaking = speakingKey === key;

                  return (
                    <div
                      key={key}
                      className={`p-4 rounded-2xl border transition flex flex-col justify-between gap-3 ${
                        isSaved
                          ? 'bg-amber-50/40 dark:bg-amber-950/25 border-amber-300 dark:border-amber-700'
                          : 'bg-slate-50/60 dark:bg-slate-800/60 border-slate-200/90 dark:border-slate-700/80 hover:border-emerald-300 dark:hover:border-emerald-600'
                      }`}
                    >
                      <div className="space-y-1.5">
                        <div className="flex items-start justify-between gap-2">
                          <h3 className="font-black text-sm sm:text-base text-slate-900 dark:text-white leading-snug">
                            {renderHighlightedText(t.ar, searchQuery)}
                          </h3>
                          <span
                            className={`text-xs font-extrabold shrink-0 ${subjectAccentText[t.subject]}`}
                            dir="ltr"
                          >
                            {renderHighlightedText(t.en, searchQuery)}
                          </span>
                        </div>

                        <div className="text-[11px] font-bold text-slate-500 dark:text-slate-400 flex flex-wrap items-center gap-1.5">
                          <span>{renderHighlightedText(t.lesson, searchQuery)}</span>
                          {isMastered && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-400 font-black">
                                <Check className="w-3 h-3 shrink-0" aria-hidden="true" />
                                <span>مُتقن</span>
                              </span>
                            </>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed pt-1">
                          {renderHighlightedText(t.def, searchQuery)}
                        </p>
                      </div>

                      <div className="flex items-center justify-between gap-2 pt-2.5 border-t border-slate-200/70 dark:border-slate-700/80">
                        <div className="flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => handleSpeakTerm(t)}
                            title="استماع لنطق المصطلح بالإنجليزية"
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-emerald-400 text-slate-700 dark:text-slate-200 text-[11px] font-extrabold transition inline-flex items-center gap-1"
                          >
                            <Volume2 className="w-3 h-3 shrink-0" aria-hidden="true" />
                            <span>{isSpeaking ? '...' : 'نطق'}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => handleCopyTerm(t)}
                            title="نسخ المصطلح والتعريف"
                            className="px-2.5 py-1 rounded-lg bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 hover:border-slate-400 text-slate-700 dark:text-slate-200 text-[11px] font-extrabold transition inline-flex items-center gap-1"
                          >
                            {isCopied ? <Check className="w-3 h-3 text-emerald-600 shrink-0" aria-hidden="true" /> : <Copy className="w-3 h-3 shrink-0" aria-hidden="true" />}
                            <span>{isCopied ? 'نُسخ' : 'نسخ'}</span>
                          </button>
                        </div>

                        <button
                          type="button"
                          onClick={() => toggleFavorite(t)}
                          className={`px-2.5 py-1 rounded-lg border text-[11px] font-black transition inline-flex items-center gap-1 ${
                            isSaved
                              ? 'bg-amber-100 dark:bg-amber-950/70 border-amber-300 dark:border-amber-700 text-amber-900 dark:text-amber-200'
                              : 'bg-white dark:bg-slate-900 border-slate-200 dark:border-slate-700 text-slate-600 dark:text-slate-300 hover:border-amber-300'
                          }`}
                        >
                          <Star className={`w-3 h-3 shrink-0 ${isSaved ? 'fill-amber-500 text-amber-500' : ''}`} aria-hidden="true" />
                          <span>{isSaved ? 'محفوظ' : 'حفظ'}</span>
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>
          ))}
        </div>
      )}
    </section>
  );
};

interface AchievementsScreenProps {
  unlockedAchievements: Record<string, { unlockedAt: string }>;
  metrics: AchievementMetrics;
  dailyStreak: number;
}

function getAchievementProgressInfo(
  id: string,
  metrics: AchievementMetrics,
  dailyStreak: number,
  isOpen: boolean,
): { current: number; target: number; unit: string } | null {
  if (isOpen) return null;
  switch (id) {
    case 'gen_daily_1':
      return { current: Math.min(1, dailyStreak), target: 1, unit: 'يوم' };
    case 'gen_daily_3':
      return { current: Math.min(3, dailyStreak), target: 3, unit: 'أيام' };
    case 'gen_daily_7':
      return { current: Math.min(7, dailyStreak), target: 7, unit: 'أيام' };
    case 'gen_answers_50':
      return { current: Math.min(50, metrics.totalCorrectAnswers), target: 50, unit: 'إجابة صحيحة' };
    case 'gen_answers_150':
      return { current: Math.min(150, metrics.totalCorrectAnswers), target: 150, unit: 'إجابة صحيحة' };
    case 'gen_glossary_10':
      return { current: Math.min(10, metrics.glossaryMasteredCount), target: 10, unit: 'مصطلح' };
    case 'gen_hard_conqueror':
      return { current: Math.min(1, metrics.hardExamsPassedCount), target: 1, unit: 'اختبار صعب' };
    case 'gen_polymath': {
      const populatedSubjects = (
        ['biology', 'kifayat', 'chemistry', 'english', 'critical_thinking', 'quran', 'digital_tech', 'math'] as SubjectKey[]
      ).filter((s) => LESSONS_DATA.some((l) => l.subject === s && l.questions.length > 0));
      const done = populatedSubjects.filter((s) => (metrics.examsCompleted[s] || 0) > 0).length;
      return { current: done, target: populatedSubjects.length, unit: 'مواد' };
    }
    default:
      return null;
  }
}

export const AchievementsScreen: React.FC<AchievementsScreenProps> = ({
  unlockedAchievements,
  metrics,
  dailyStreak,
}) => {
  const [subjectFilter, setSubjectFilter] = useState<'all' | SubjectKey | 'general'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'unlocked' | 'locked'>('all');
  const [tierFilter, setTierFilter] = useState<'all' | AchievementTier>('all');

  const totalBadges = ACHIEVEMENTS_CATALOG.length;
  const unlockedCount = Object.keys(unlockedAchievements).length;
  const totalPossiblePoints = ACHIEVEMENTS_CATALOG.reduce((sum, a) => sum + a.points, 0);
  const earnedPoints = ACHIEVEMENTS_CATALOG.reduce(
    (sum, a) => (unlockedAchievements[a.id] ? sum + a.points : sum),
    0,
  );

  const rankTitle =
    earnedPoints >= 1400
      ? 'أسطورة مراجعاتي'
      : earnedPoints >= 800
        ? 'بطل المنصة'
        : earnedPoints >= 400
          ? 'طالب متفوق'
          : earnedPoints >= 150
            ? 'مجتهد مثابر'
            : 'انطلاقة طموحة';

  const groups: { key: SubjectKey | 'general'; name: string }[] = [
    { key: 'biology', name: 'الأحياء 1' },
    { key: 'kifayat', name: 'الكفايات اللغوية 1-1' },
    { key: 'chemistry', name: 'الكيمياء 1' },
    { key: 'english', name: 'اللغة الإنجليزية' },
    { key: 'critical_thinking', name: 'التفكير الناقد' },
    { key: 'quran', name: 'القرآن الكريم وتفسيره' },
    { key: 'digital_tech', name: 'التقنية الرقمية 1' },
    { key: 'math', name: 'الرياضيات 1-1' },
    { key: 'general', name: 'الإنجازات العامة' },
  ];

  const filtered = ACHIEVEMENTS_CATALOG.filter((b) => {
    const isOpen = Boolean(unlockedAchievements[b.id]);
    if (subjectFilter !== 'all' && b.subject !== subjectFilter) return false;
    if (statusFilter === 'unlocked' && !isOpen) return false;
    if (statusFilter === 'locked' && isOpen) return false;
    if (tierFilter !== 'all' && b.tier !== tierFilter) return false;
    return true;
  });

  const tierBadgeCls: Record<AchievementTier, string> = {
    bronze: 'bg-amber-100 dark:bg-amber-950/70 text-amber-900 dark:text-amber-200',
    silver: 'bg-slate-200 dark:bg-slate-700 text-slate-800 dark:text-slate-100',
    gold: 'bg-yellow-100 dark:bg-yellow-950/70 text-yellow-900 dark:text-yellow-200',
    legendary: 'bg-purple-100 dark:bg-purple-950/70 text-purple-900 dark:text-purple-200',
  };
  const tierNames: Record<AchievementTier, string> = {
    bronze: 'برونزي',
    silver: 'فضي',
    gold: 'ذهبي',
    legendary: 'أسطوري',
  };

  return (
    <section className="space-y-6">
      <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-6 sm:p-7 shadow-sm space-y-6">
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 dark:border-slate-800 pb-5">
          <div className="space-y-1">
            <div className="text-xs font-black text-amber-700 dark:text-amber-400">
              نظام الإنجازات والجوائز · مراجعاتي | Mraj3aty
            </div>
            <h1 className="text-2xl sm:text-3xl font-black text-slate-900 dark:text-white flex items-center gap-2.5">
              <Award className="w-7 h-7 text-amber-600 dark:text-amber-400 shrink-0" aria-hidden="true" />
              <span>إنجازاتي والأوسمة</span>
            </h1>
            <p className="text-xs sm:text-sm text-slate-500 dark:text-slate-400">
              شروط دقيقة ومنطقية تُحتسب تلقائياً في اختبارات المواد، اختبار التحدي، سؤال اليوم، وبطاقات القاموس.
            </p>
          </div>

          <div className="flex flex-wrap items-stretch gap-3">
            <div className="bg-amber-50 dark:bg-amber-950/50 border border-amber-200 dark:border-amber-800 rounded-2xl px-4 py-3 text-center min-w-[130px]">
              <div className="text-[11px] font-extrabold text-amber-800 dark:text-amber-300">الأوسمة المفتوحة</div>
              <div className="text-2xl font-black text-amber-700 dark:text-amber-400 tabular-nums">
                {unlockedCount} / {totalBadges}
              </div>
            </div>
            <div className="bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 rounded-2xl px-4 py-3 text-center min-w-[155px]">
              <div className="text-[11px] font-extrabold text-emerald-800 dark:text-emerald-300">{rankTitle}</div>
              <div className="text-xl font-black text-emerald-700 dark:text-emerald-400 tabular-nums">
                {earnedPoints} / {totalPossiblePoints} نقطة
              </div>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {groups.map((g) => {
            const subList = ACHIEVEMENTS_CATALOG.filter((a) => a.subject === g.key);
            const subUnlocked = subList.filter((a) => unlockedAchievements[a.id]).length;
            const pct = subList.length > 0 ? Math.round((subUnlocked / subList.length) * 100) : 0;
            return (
              <div
                key={g.key}
                className="p-3.5 rounded-2xl bg-slate-50 dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 space-y-2"
              >
                <div className="flex items-center justify-between text-xs font-black gap-1 text-slate-800 dark:text-slate-100">
                  <span className="flex items-center gap-1.5 truncate">
                    <SubjectIcon subject={g.key} className="w-4 h-4 shrink-0" englishClassName="w-4 h-4 shrink-0" />
                    <span className="truncate">{g.name}</span>
                  </span>
                  <span className="text-amber-700 dark:text-amber-400 tabular-nums shrink-0">
                    {subUnlocked} / {subList.length}
                  </span>
                </div>
                <div className="w-full h-2 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div className="h-full bg-amber-500 transition-all duration-300" style={{ width: `${pct}%` }} />
                </div>
              </div>
            );
          })}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
          <div>
            <label htmlFor="ach-subject-filter" className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5">
              المادة الدراسية
            </label>
            <select
              id="ach-subject-filter"
              value={subjectFilter}
              onChange={(e) => setSubjectFilter(e.target.value as 'all' | SubjectKey | 'general')}
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 focus:border-amber-500 focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800"
            >
              <option value="all">جميع المواد والمنصة</option>
              <option value="biology">الأحياء 1</option>
              <option value="kifayat">الكفايات اللغوية 1-1</option>
              <option value="chemistry">الكيمياء 1</option>
              <option value="english">اللغة الإنجليزية (Mega Goal 1)</option>
              <option value="critical_thinking">التفكير الناقد</option>
              <option value="quran">القرآن الكريم وتفسيره</option>
              <option value="digital_tech">التقنية الرقمية 1</option>
              <option value="math">الرياضيات 1-1</option>
              <option value="general">إنجازات المنصة العامة</option>
            </select>
          </div>

          <div>
            <label htmlFor="ach-status-filter" className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5">
              حالة الوسام
            </label>
            <select
              id="ach-status-filter"
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as 'all' | 'unlocked' | 'locked')}
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 focus:border-amber-500 focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800"
            >
              <option value="all">جميع الأوسمة (مفتوحة ومقفلة)</option>
              <option value="unlocked">الأوسمة المفتوحة فقط</option>
              <option value="locked">الأوسمة المقفلة فقط</option>
            </select>
          </div>

          <div>
            <label htmlFor="ach-tier-filter" className="block text-xs font-extrabold text-slate-700 dark:text-slate-300 mb-1.5">
              مستوى / رتبة الوسام
            </label>
            <select
              id="ach-tier-filter"
              value={tierFilter}
              onChange={(e) => setTierFilter(e.target.value as 'all' | AchievementTier)}
              className="w-full rounded-2xl border border-slate-300 dark:border-slate-700 focus:border-amber-500 focus:outline-none px-3.5 py-2.5 text-xs sm:text-sm font-bold text-slate-800 dark:text-slate-100 bg-white dark:bg-slate-800"
            >
              <option value="all">جميع المستويات</option>
              <option value="bronze">برونزي • بداية التفوق</option>
              <option value="silver">فضي • مستوى متقدم</option>
              <option value="gold">ذهبي • مستوى احترافي</option>
              <option value="legendary">أسطوري • إنجاز نادر وصعب</option>
            </select>
          </div>
        </div>
      </div>

      <div className="space-y-6">
        {filtered.length === 0 ? (
          <div className="bg-white dark:bg-slate-900 rounded-3xl border border-slate-200 dark:border-slate-800 p-10 text-center space-y-2.5">
            <div className="w-14 h-14 rounded-2xl bg-amber-50 dark:bg-amber-950/60 text-amber-600 dark:text-amber-400 flex items-center justify-center mx-auto">
              <Award className="w-7 h-7" aria-hidden="true" />
            </div>
            <div className="font-black text-slate-800 dark:text-slate-100">
              لا توجد أوسمة مطابقة للتصفية الحالية
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {filtered.map((b, idx) => {
              const isOpen = Boolean(unlockedAchievements[b.id]);
              const progress = getAchievementProgressInfo(b.id, metrics, dailyStreak, isOpen);
              const progressPct = progress
                ? Math.min(100, Math.round((progress.current / progress.target) * 100))
                : 0;

              return (
                <motion.div
                  key={b.id}
                  initial={{ opacity: 0, y: 12 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.25, delay: Math.min(idx * 0.02, 0.25) }}
                  className={
                    isOpen
                      ? 'bg-white dark:bg-slate-900 rounded-3xl border-2 border-amber-400 dark:border-amber-500 p-5 shadow-sm flex flex-col justify-between gap-3'
                      : 'bg-slate-100/80 dark:bg-slate-900/60 rounded-3xl border border-slate-200 dark:border-slate-800 p-5 opacity-85 flex flex-col justify-between gap-3'
                  }
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`w-12 h-12 rounded-2xl ${
                          isOpen ? 'bg-amber-100 dark:bg-amber-950/60' : 'bg-slate-200 dark:bg-slate-800 grayscale'
                        } flex items-center justify-center text-2xl shrink-0`}
                      >
                        {b.icon}
                      </span>
                      <div className="flex flex-col items-end gap-1">
                        <span className={`px-2.5 py-0.5 rounded-full text-[11px] font-black ${tierBadgeCls[b.tier]}`}>
                          {tierNames[b.tier]}
                        </span>
                        <span className="text-[11px] font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums">
                          +{b.points} نقطة
                        </span>
                      </div>
                    </div>
                    <div className="font-black text-base text-slate-900 dark:text-white">{b.title}</div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">{b.desc}</p>

                    {progress && (
                      <div className="space-y-1 pt-1">
                        <div className="flex items-center justify-between text-[11px] font-bold text-slate-600 dark:text-slate-400 tabular-nums">
                          <span>التقدم الحالي</span>
                          <span>
                            {progress.current} / {progress.target} {progress.unit}
                          </span>
                        </div>
                        <div className="w-full h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                          <div
                            className="h-full bg-amber-500 transition-all duration-300"
                            style={{ width: `${progressPct}%` }}
                          />
                        </div>
                      </div>
                    )}
                  </div>

                  <div
                    className={`pt-2 border-t border-slate-200/70 dark:border-slate-700/80 text-[11px] font-extrabold flex items-center gap-1.5 ${
                      isOpen ? 'text-emerald-700 dark:text-emerald-400' : 'text-slate-500 dark:text-slate-400'
                    }`}
                  >
                    {isOpen ? (
                      <>
                        <Check className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>مفتوح ({unlockedAchievements[b.id].unlockedAt})</span>
                      </>
                    ) : (
                      <>
                        <Lock className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                        <span>مقفل — حقق الشرط لفتحه</span>
                      </>
                    )}
                  </div>
                </motion.div>
              );
            })}
          </div>
        )}
      </div>
    </section>
  );
};
