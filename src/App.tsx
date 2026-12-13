import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { MotionConfig } from 'motion/react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import {
  ChallengeExamScreen,
  ChallengeResultsScreen,
  ChallengeSetupScreen,
} from './components/ChallengeFlow';
import {
  AchievementsScreen,
  GlossaryScreen,
  SavedExamsScreen,
  SavedQuestionsScreen,
} from './components/CollectionsScreens';
import { ExamScreen } from './components/ExamScreen';
import { Footer } from './components/Footer';
import { Header } from './components/Header';
import {
  AchievementUnlockModal,
  BackConfirmModal,
  DailyQuestionModal,
  FinishExamConfirmModal,
  NoorConfirmModal,
  ReturnHomeConfirmModal,
  SiteAssistantModal,
} from './components/Modals';
import {
  ENABLE_GRADE_PORTAL,
  PortalCurriculumScreen,
  PortalGeneralComingSoonScreen,
  PortalGradesScreen,
  PortalTermsScreen,
  PortalWelcomeScreen,
} from './components/PortalScreens';
import { QuranPlayer } from './components/QuranPlayer';
import { ResultsScreen } from './components/ResultsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { SubjectSetup } from './components/SubjectSetup';
import { SubjectsHub } from './components/SubjectsHub';
import {
  ACHIEVEMENTS_CATALOG,
  GLOSSARY_TERMS,
  LESSONS_DATA,
  SUBJECT_META,
} from './data/curriculum';
import { getCurriculumById, getSchoolById } from './data/curricula';
import {
  AchievementItem,
  AchievementMetrics,
  AssistantContextQuestion,
  ChallengeDifficultyChoice,
  ChallengePeriodKey,
  CurriculumSelectionState,
  DailyState,
  ExamDifficultyChoice,
  NormalizedQuestion,
  PeriodKey,
  SavedExamSummary,
  SavedQuestionItem,
  ScreenId,
  SettingsScope,
  ShuffledQuestion,
  SiteSettings,
  SubjectKey,
} from './types';
import {
  getAchievementSoundEnabled,
  setAchievementSoundEnabled as persistAchievementSoundEnabled,
} from './utils/sound';
import { resolveLessonRange } from './utils/lessonRange';
import {
  applySiteSettingsToDom,
  buildSiteBackupPayload,
  clearAssistantHistory,
  dedupeQuestions,
  DEFAULT_SITE_SETTINGS,
  getAchievementMetrics,
  getCurriculumSelection,
  getDailyStorageState,
  getMasteredGlossaryTerms,
  getPreferredQuranReciter,
  getQuranReciterConfig,
  getSavedAssistantMessages,
  getSavedExams,
  getSavedQuestions,
  getSiteSettings,
  getTodayKey,
  getUnlockedAchievements,
  isQuranReciterId,
  prepareBalancedExamQuestions,
  QuranReciterId,
  resetStageSettings,
  saveAchievementMetrics,
  saveCurriculumSelection,
  saveDailyStorageState,
  saveGlossaryTerms,
  saveMasteredGlossaryTerms,
  savePreferredQuranReciter,
  saveSiteSettings,
  saveUnlockedAchievements,
  selectBalancedExamQuestions,
  setSavedExams,
  setSavedQuestions,
  shuffleArray,
  SiteBackupPayload,
} from './utils/storage';

const ALL_QUESTIONS: NormalizedQuestion[] = LESSONS_DATA.flatMap((l) => l.questions);

function getYesterdayKey(): string {
  const d = new Date(Date.now() - 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function hashString(str: string): number {
  let h = 2166136261;
  for (let i = 0; i < str.length; i++) {
    h ^= str.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return Math.abs(h);
}

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenId>(
    ENABLE_GRADE_PORTAL ? 'portal-welcome-screen' : 'subjects-screen',
  );
  const [curriculumSelection, setCurriculumSelection] = useState<CurriculumSelectionState | null>(() =>
    getCurriculumSelection(),
  );
  const selectedSchool = useMemo(
    () => getSchoolById(curriculumSelection?.schoolId),
    [curriculumSelection],
  );
  const selectedCurriculum = useMemo(
    () => getCurriculumById(curriculumSelection?.curriculumId),
    [curriculumSelection],
  );
  const [settingsReturnScreen, setSettingsReturnScreen] = useState<ScreenId>(
    ENABLE_GRADE_PORTAL ? 'portal-welcome-screen' : 'subjects-screen',
  );
  const [settingsScope, setSettingsScope] = useState<SettingsScope>(
    ENABLE_GRADE_PORTAL ? 'global' : 'stage',
  );
  const [generalSoonReturnScreen, setGeneralSoonReturnScreen] = useState<ScreenId>('portal-curriculum-screen');
  const [menuOpen, setMenuOpen] = useState(false);
  const [backConfirmOpen, setBackConfirmOpen] = useState(false);
  const [finishConfirmOpen, setFinishConfirmOpen] = useState(false);
  const [homeConfirmOpen, setHomeConfirmOpen] = useState(false);
  const [noorConfirmOpen, setNoorConfirmOpen] = useState(false);
  const [pendingLeaveTarget, setPendingLeaveTarget] = useState<ScreenId>('setup-screen');
  const [assistantOpen, setAssistantOpen] = useState(false);
  const [assistantContextQuestion, setAssistantContextQuestion] = useState<AssistantContextQuestion | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const toastTimerRef = useRef<number | null>(null);

  // Persistent states
  const [savedQuestions, setSavedQuestionsState] = useState<SavedQuestionItem[]>(() => getSavedQuestions());
  const [savedExams, setSavedExamsState] = useState<SavedExamSummary[]>(() => getSavedExams());
  const [dailyState, setDailyState] = useState<DailyState>(() => getDailyStorageState());
  const [unlockedAchievements, setUnlockedAchievements] = useState<Record<string, { unlockedAt: string }>>(() =>
    getUnlockedAchievements(),
  );
  const unlockedRef = useRef(unlockedAchievements);
  unlockedRef.current = unlockedAchievements;

  const [achievementMetrics, setAchievementMetrics] = useState<AchievementMetrics>(() => getAchievementMetrics());
  const metricsRef = useRef(achievementMetrics);
  metricsRef.current = achievementMetrics;

  // Achievement unlock modal queue
  const [unlockQueue, setUnlockQueue] = useState<AchievementItem[]>([]);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => getSiteSettings());
  const [quranReciter, setQuranReciter] = useState<QuranReciterId>(() => getPreferredQuranReciter());
  const [achievementSoundEnabled, setAchievementSoundEnabled] = useState<boolean>(() =>
    getAchievementSoundEnabled(),
  );

  useEffect(() => {
    applySiteSettingsToDom(siteSettings);
  }, [siteSettings]);

  useEffect(() => {
    const onReciterEvent = (e: Event) => {
      const custom = e as CustomEvent<QuranReciterId>;
      if (custom.detail) setQuranReciter(custom.detail);
    };
    window.addEventListener('mraj3aty:quran-reciter-updated', onReciterEvent);
    return () => window.removeEventListener('mraj3aty:quran-reciter-updated', onReciterEvent);
  }, []);

  // Subject Setup state
  const [currentSubject, setCurrentSubject] = useState<SubjectKey>('biology');
  const [currentPeriodTab, setCurrentPeriodTab] = useState<PeriodKey>('period1');
  const [selectedLessonIds, setSelectedLessonIds] = useState<Set<string>>(
    () => new Set(LESSONS_DATA.filter((l) => l.subject === 'biology' && l.period === 'period1').map((l) => l.id)),
  );
  const [customRangeStartId, setCustomRangeStartId] = useState<string | null>(null);
  const [customRangeEndId, setCustomRangeEndId] = useState<string | null>(null);
  const [examDifficulty, setExamDifficulty] = useState<ExamDifficultyChoice>('random');
  const [questionCount, setQuestionCount] = useState<number>(() => getSiteSettings().defaultQuestionCount);
  const [durationMinutes, setDurationMinutes] = useState<number>(() => getSiteSettings().defaultDurationMinutes);
  const [noTimer, setNoTimer] = useState<boolean>(() => getSiteSettings().defaultNoTimer);
  const [instantFeedback, setInstantFeedback] = useState<boolean>(() => getSiteSettings().defaultInstantFeedback);

  // Active Exam state
  const [examQuestions, setExamQuestions] = useState<ShuffledQuestion[]>([]);
  const [currentQuestionIndex, setCurrentQuestionIndex] = useState<number>(0);
  const [userAnswers, setUserAnswers] = useState<(number | null)[]>([]);
  const [pendingSelection, setPendingSelection] = useState<number | null>(null);
  const [fiftyFiftyUsed, setFiftyFiftyUsed] = useState<boolean>(false);
  const [eliminatedOptionsMap, setEliminatedOptionsMap] = useState<Record<number, number[]>>({});
  const [timerSecondsRemaining, setTimerSecondsRemaining] = useState<number>(1800);
  const [currentExamResultSaved, setCurrentExamResultSaved] = useState<boolean>(false);

  // Daily question modal state
  const [dailyModalOpen, setDailyModalOpen] = useState<boolean>(false);
  const [dailyPeriod, setDailyPeriod] = useState<'period1' | 'period2' | 'custom'>(() => {
    const saved = getDailyStorageState();
    const today = getTodayKey();
    return saved.lastAnsweredDate === today && saved.todayPeriod ? saved.todayPeriod : 'period1';
  });
  const [dailyDifficulty, setDailyDifficulty] = useState<ExamDifficultyChoice>('random');
  const [dailySelectedOption, setDailySelectedOption] = useState<number | null>(() => {
    const saved = getDailyStorageState();
    const today = getTodayKey();
    return saved.lastAnsweredDate === today ? saved.todayAnswer : null;
  });

  // Challenge state
  const [challengeSubject, setChallengeSubject] = useState<SubjectKey>('biology');
  const [challengePeriod, setChallengePeriod] = useState<ChallengePeriodKey>('full');
  const [challengeDifficulty, setChallengeDifficulty] = useState<ChallengeDifficultyChoice>('mixed');
  const [challengeCount, setChallengeCount] = useState<number>(10);
  const [challengeTimerEnabled, setChallengeTimerEnabled] = useState<boolean>(true);
  const [challengeTimerMinutes, setChallengeTimerMinutes] = useState<number>(15);
  const [challengeQuestions, setChallengeQuestions] = useState<ShuffledQuestion[]>([]);
  const [challengeIndex, setChallengeIndex] = useState<number>(0);
  const [challengeAnswers, setChallengeAnswers] = useState<(number | null)[]>([]);
  const [challengeLocked, setChallengeLocked] = useState<boolean[]>([]);
  const [challengePendingOption, setChallengePendingOption] = useState<number | null>(null);
  const [challengeSecondsLeft, setChallengeSecondsLeft] = useState<number>(900);
  const [challengeSecondsElapsed, setChallengeSecondsElapsed] = useState<number>(0);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
    if (toastTimerRef.current !== null) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3400);
  }, []);

  const navigateTo = useCallback((screen: ScreenId) => {
    setCurrentScreen(screen);
    setMenuOpen(false);
    setFinishConfirmOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const unlockAchievementsBatch = useCallback((badgeIds: string[]) => {
    if (badgeIds.length === 0) return;
    const current = unlockedRef.current;
    const next = { ...current };
    const newlyUnlocked: AchievementItem[] = [];
    const todayStr = getTodayKey();

    badgeIds.forEach((id) => {
      if (!next[id]) {
        const item = ACHIEVEMENTS_CATALOG.find((a) => a.id === id);
        if (item) {
          next[id] = { unlockedAt: todayStr };
          newlyUnlocked.push(item);
        }
      }
    });

    if (newlyUnlocked.length > 0) {
      unlockedRef.current = next;
      setUnlockedAchievements(next);
      saveUnlockedAchievements(next);
      setUnlockQueue((q) => [...q, ...newlyUnlocked]);
    }
  }, []);

  // Subject Setup derived values
  const visibleLessons = useMemo(() => {
    const subjLessons = LESSONS_DATA.filter((l) => l.subject === currentSubject);
    if (currentPeriodTab === 'final' || currentPeriodTab === 'comprehensive') {
      return subjLessons;
    }
    if (currentPeriodTab === 'custom') {
      if (currentSubject === 'biology') {
        return subjLessons.filter(
          (l) => l.period !== 'final' || l.id === 'bio_final_22' || l.id === 'bio_final_23',
        );
      }
      return subjLessons;
    }
    return subjLessons.filter((l) => l.period === currentPeriodTab);
  }, [currentSubject, currentPeriodTab]);

  const selectedPool = useMemo(() => {
    const rawPool = LESSONS_DATA.filter(
      (l) => l.subject === currentSubject && selectedLessonIds.has(l.id),
    ).flatMap((l) => l.questions);
    return dedupeQuestions(rawPool);
  }, [currentSubject, selectedLessonIds]);

  const easyCount = useMemo(() => selectedPool.filter((q) => q.difficulty === 'easy').length, [selectedPool]);
  const mediumCount = useMemo(() => selectedPool.filter((q) => q.difficulty === 'medium').length, [selectedPool]);
  const hardCount = useMemo(() => selectedPool.filter((q) => q.difficulty === 'hard').length, [selectedPool]);

  const filteredExamPool = useMemo(() => {
    if (examDifficulty === 'random') return selectedPool;
    return selectedPool.filter((q) => q.difficulty === examDifficulty);
  }, [examDifficulty, selectedPool]);

  const matchingDifficultyCount = filteredExamPool.length;
  const maxAvailable = matchingDifficultyCount;

  const showDifficultyNotice =
    examDifficulty !== 'random' && selectedLessonIds.size > 0 && matchingDifficultyCount === 0;

  // Clamp questionCount when maxAvailable changes
  useEffect(() => {
    if (maxAvailable === 0) {
      setQuestionCount(0);
      return;
    }
    const minVal = Math.min(5, maxAvailable);
    setQuestionCount((prev) => {
      if (prev === 0) return Math.min(getSiteSettings().defaultQuestionCount, maxAvailable);
      if (prev > maxAvailable) return maxAvailable;
      if (prev < minVal) return minVal;
      return prev;
    });
  }, [maxAvailable]);

  const openSubject = (subject: SubjectKey) => {
    setCurrentSubject(subject);
    const isWholeSyllabus = Boolean(
      SUBJECT_META[subject]?.twoModeOnly || SUBJECT_META[subject]?.continuousAssessment,
    );
    const initialTab: PeriodKey = isWholeSyllabus ? 'comprehensive' : 'period1';
    setCurrentPeriodTab(initialTab);
    const initialLessons = isWholeSyllabus
      ? LESSONS_DATA.filter((l) => l.subject === subject)
      : LESSONS_DATA.filter((l) => l.subject === subject && l.period === 'period1');
    setSelectedLessonIds(new Set(initialLessons.map((l) => l.id)));
    setCustomRangeStartId(null);
    setCustomRangeEndId(null);
    setExamDifficulty('random');
    const totalInitial = initialLessons.reduce((acc, l) => acc + l.questions.length, 0);
    setQuestionCount(Math.min(siteSettings.defaultQuestionCount, totalInitial));
    setDurationMinutes(siteSettings.defaultDurationMinutes);
    setNoTimer(siteSettings.defaultNoTimer);
    setInstantFeedback(siteSettings.defaultInstantFeedback);
    navigateTo('setup-screen');
  };

  const handleSelectPeriodTab = (period: PeriodKey) => {
    setCurrentPeriodTab(period);
    const subjLessons = LESSONS_DATA.filter((l) => l.subject === currentSubject);
    if (period === 'custom' && SUBJECT_META[currentSubject]?.customRangeMode === 'lesson_range') {
      const range = resolveLessonRange(subjLessons, null, null);
      setCustomRangeStartId(range.startLesson?.id ?? null);
      setCustomRangeEndId(range.endLesson?.id ?? null);
      setSelectedLessonIds(new Set(range.inRange.map((l) => l.id)));
      return;
    }
    const matchingLessons =
      period === 'final' || period === 'comprehensive'
        ? subjLessons
        : period === 'custom'
          ? currentSubject === 'biology'
            ? subjLessons.filter((l) => l.period !== 'final' || l.id === 'bio_final_22' || l.id === 'bio_final_23')
            : subjLessons
          : subjLessons.filter((l) => l.period === period);
    setSelectedLessonIds(new Set(matchingLessons.map((l) => l.id)));
  };

  const handleChangeCustomRange = (startId: string, endId: string) => {
    setCustomRangeStartId(startId);
    setCustomRangeEndId(endId);
    const range = resolveLessonRange(visibleLessons, startId, endId);
    setSelectedLessonIds(range.valid ? new Set(range.inRange.map((l) => l.id)) : new Set());
  };

  const handleToggleLesson = (lessonId: string) => {
    setSelectedLessonIds((prev) => {
      const next = new Set(prev);
      if (next.has(lessonId)) next.delete(lessonId);
      else next.add(lessonId);
      return next;
    });
  };

  const handleSelectAllVisible = (selectAll: boolean) => {
    setSelectedLessonIds((prev) => {
      const next = new Set(prev);
      visibleLessons.forEach((l) => {
        if (selectAll) next.add(l.id);
        else next.delete(l.id);
      });
      return next;
    });
  };

  const handleStartExam = () => {
    if (
      currentPeriodTab === 'custom' &&
      SUBJECT_META[currentSubject]?.customRangeMode === 'lesson_range'
    ) {
      const range = resolveLessonRange(visibleLessons, customRangeStartId, customRangeEndId);
      if (!range.valid || range.inRange.length === 0) {
        showToast(range.error || 'يرجى تحديد نطاق دروس صحيح قبل بدء الاختبار.');
        return;
      }
    }
    if (selectedLessonIds.size === 0 || selectedPool.length === 0) {
      showToast('يرجى تحديد درس واحد على الأقل قبل بدء الاختبار.');
      return;
    }
    if (matchingDifficultyCount === 0) {
      showToast('لا توجد أسئلة مطابقة لمستوى الصعوبة المختار في هذا النطاق حالياً.');
      return;
    }
    const targetCount = Math.max(1, Math.min(questionCount || 10, maxAvailable));
    const chosen = selectBalancedExamQuestions(filteredExamPool, targetCount, examDifficulty);
    const prepared = prepareBalancedExamQuestions(chosen);
    setExamQuestions(prepared);
    setCurrentQuestionIndex(0);
    setUserAnswers(new Array(prepared.length).fill(null));
    setPendingSelection(null);
    setFiftyFiftyUsed(false);
    setEliminatedOptionsMap({});
    setTimerSecondsRemaining(noTimer ? 0 : durationMinutes * 60);
    setCurrentExamResultSaved(false);
    navigateTo('exam-screen');
  };

  const finishExam = useCallback(() => {
    if (examQuestions.length === 0) return;
    let correct = 0;
    examQuestions.forEach((q, idx) => {
      if (userAnswers[idx] !== null && userAnswers[idx] === q.shuffledAnswerIndex) correct++;
    });
    const total = examQuestions.length;
    const pct = total > 0 ? Math.round((correct / total) * 100) : 0;

    const passedSubjectExam = total >= 5 && pct >= 50;
    const passedHardExam = examDifficulty === 'hard' && total >= 8 && pct >= 80;

    const prevM = metricsRef.current;
    const nextMetrics: AchievementMetrics = {
      ...prevM,
      examsCompleted: {
        ...prevM.examsCompleted,
        [currentSubject]: (prevM.examsCompleted[currentSubject] || 0) + (passedSubjectExam ? 1 : 0),
      },
      totalCorrectAnswers: prevM.totalCorrectAnswers + correct,
      totalQuestionsAnswered: prevM.totalQuestionsAnswered + total,
      hardExamsPassedCount: prevM.hardExamsPassedCount + (passedHardExam ? 1 : 0),
    };
    metricsRef.current = nextMetrics;
    setAchievementMetrics(nextMetrics);
    saveAchievementMetrics(nextMetrics);

    const toUnlock: string[] = [];
    if (currentSubject === 'biology') {
      if (passedSubjectExam) toUnlock.push('bio_first_step');
      if (pct >= 80 && total >= 8) toUnlock.push('bio_high_score');
      if (pct === 100 && total >= 10) toUnlock.push('bio_king');
    } else if (currentSubject === 'kifayat') {
      if (passedSubjectExam) toUnlock.push('kif_first_step');
      if (pct >= 80 && total >= 8) toUnlock.push('kif_high_score');
      if (pct === 100 && total >= 10) toUnlock.push('kif_master');
    } else if (currentSubject === 'chemistry') {
      if (passedSubjectExam) toUnlock.push('chem_first_step');
      if (pct >= 80 && total >= 8) toUnlock.push('chem_high_score');
      if (pct === 100 && total >= 10) toUnlock.push('chem_master');
    } else if (currentSubject === 'english') {
      if (passedSubjectExam) toUnlock.push('eng_first_step');
      if (pct >= 80 && total >= 8) toUnlock.push('eng_high_score');
      if (pct === 100 && total >= 10) toUnlock.push('eng_master');
    } else if (currentSubject === 'critical_thinking') {
      if (passedSubjectExam) toUnlock.push('ct_first_step');
      if (pct >= 80 && total >= 8) toUnlock.push('ct_high_score');
      if (pct === 100 && total >= 10) toUnlock.push('ct_master');
    } else if (currentSubject === 'quran') {
      if (passedSubjectExam) toUnlock.push('quran_first_step');
      if (pct >= 80 && total >= 8) toUnlock.push('quran_high_score');
      if (pct === 100 && total >= 10) toUnlock.push('quran_master');
    } else if (currentSubject === 'digital_tech') {
      if (passedSubjectExam) toUnlock.push('dt_first_step');
      if (pct >= 80 && total >= 8) toUnlock.push('dt_high_score');
      if (pct === 100 && total >= 10) toUnlock.push('dt_master');
    }

    if (passedHardExam) toUnlock.push('gen_hard_conqueror');
    if (nextMetrics.totalCorrectAnswers >= 50) toUnlock.push('gen_answers_50');
    if (nextMetrics.totalCorrectAnswers >= 150) toUnlock.push('gen_answers_150');
    const populatedSubjects = (
      ['biology', 'kifayat', 'chemistry', 'english', 'critical_thinking', 'quran', 'digital_tech'] as SubjectKey[]
    ).filter((s) => LESSONS_DATA.some((l) => l.subject === s && l.questions.length > 0));
    if (
      populatedSubjects.length > 0 &&
      populatedSubjects.every((s) => (nextMetrics.examsCompleted[s] || 0) > 0)
    ) {
      toUnlock.push('gen_polymath');
    }
    unlockAchievementsBatch(toUnlock);

    navigateTo('results-screen');
  }, [currentSubject, examDifficulty, examQuestions, navigateTo, unlockAchievementsBatch, userAnswers]);

  // Exam timer effect
  useEffect(() => {
    if (currentScreen !== 'exam-screen' || noTimer) return;
    const id = window.setInterval(() => {
      setTimerSecondsRemaining((prev) => {
        if (prev <= 1) {
          window.clearInterval(id);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(id);
  }, [currentScreen, noTimer]);

  // Auto finish exam when timer hits 0
  useEffect(() => {
    if (currentScreen === 'exam-screen' && !noTimer && timerSecondsRemaining === 0 && examQuestions.length > 0) {
      showToast('انتهى وقت الاختبار! تم عرض نتيجتك.');
      finishExam();
    }
  }, [currentScreen, noTimer, timerSecondsRemaining, examQuestions.length, finishExam, showToast]);

  const handleConfirmExamAnswer = () => {
    if (pendingSelection === null) return;
    setUserAnswers((prev) => {
      const next = [...prev];
      next[currentQuestionIndex] = pendingSelection;
      return next;
    });
    setPendingSelection(null);
  };

  const handleUseFiftyFifty = () => {
    if (fiftyFiftyUsed) return;
    const q = examQuestions[currentQuestionIndex];
    if (!q || userAnswers[currentQuestionIndex] !== null) return;
    const wrongIndices = q.shuffledOptions
      .map((_, idx) => idx)
      .filter((idx) => idx !== q.shuffledAnswerIndex);
    const toEliminate = shuffleArray(wrongIndices).slice(0, 2);
    setEliminatedOptionsMap((prev) => ({ ...prev, [currentQuestionIndex]: toEliminate }));
    if (pendingSelection !== null && toEliminate.includes(pendingSelection)) {
      setPendingSelection(null);
    }
    setFiftyFiftyUsed(true);
  };

  const isCurrentQuestionSaved = useMemo(() => {
    const q = examQuestions[currentQuestionIndex];
    if (!q) return false;
    return savedQuestions.some((item) => item.id === q.id);
  }, [examQuestions, currentQuestionIndex, savedQuestions]);

  const handleToggleBookmark = () => {
    const q = examQuestions[currentQuestionIndex];
    if (!q) return;
    const exists = savedQuestions.some((item) => item.id === q.id);
    if (exists) {
      const next = savedQuestions.filter((item) => item.id !== q.id);
      setSavedQuestionsState(next);
      setSavedQuestions(next);
      showToast('تمت إزالة السؤال من المحفوظات.');
    } else {
      const subjName = (SUBJECT_META[q.subject] || SUBJECT_META.biology).name;
      const newItem: SavedQuestionItem = {
        id: q.id,
        subject: q.subject,
        subjectName: subjName,
        lessonTitle: q.lessonTitle,
        q: q.q,
        correctOption: q.shuffledOptions[q.shuffledAnswerIndex],
        explanation: q.explanation,
      };
      const next = [newItem, ...savedQuestions];
      setSavedQuestionsState(next);
      setSavedQuestions(next);
      showToast('تم حفظ السؤال في «الأسئلة المحفوظة».');
    }
  };

  const handleSaveExamResult = () => {
    if (currentExamResultSaved || examQuestions.length === 0) return;
    const total = examQuestions.length;
    let correct = 0;
    examQuestions.forEach((q, idx) => {
      if (userAnswers[idx] !== null && userAnswers[idx] === q.shuffledAnswerIndex) correct++;
    });
    const percentage = total > 0 ? Math.round((correct / total) * 100) : 0;
    const summary: SavedExamSummary = {
      id: `exam_${Date.now()}`,
      date: new Date().toLocaleDateString('ar-SA', { year: 'numeric', month: 'short', day: 'numeric' }),
      subject: currentSubject,
      subjectName: SUBJECT_META[currentSubject].name,
      correct,
      total,
      percentage,
    };
    const next = [summary, ...savedExams];
    setSavedExamsState(next);
    setSavedExams(next);
    setCurrentExamResultSaved(true);
    showToast('تم حفظ نتيجة الاختبار بنجاح!');
  };

  // Daily Question calculation
  const todayKey = getTodayKey();
  const dailySolvedToday = dailyState.lastAnsweredDate === todayKey;

  const dailyQuestion = useMemo(() => {
    if (dailySolvedToday && dailyState.todayQuestionId) {
      const found = ALL_QUESTIONS.find((q) => q.id === dailyState.todayQuestionId);
      if (found) return found;
    }
    let pool = ALL_QUESTIONS;
    if (dailyPeriod === 'period1') pool = ALL_QUESTIONS.filter((q) => q.period === 'period1');
    else if (dailyPeriod === 'period2') pool = ALL_QUESTIONS.filter((q) => q.period === 'period2');
    if (pool.length === 0) pool = ALL_QUESTIONS;

    if (dailyDifficulty !== 'random') {
      const diffPool = pool.filter((q) => q.difficulty === dailyDifficulty);
      if (diffPool.length > 0) pool = diffPool;
    }

    const idx = hashString(`${todayKey}_${dailyPeriod}_${dailyDifficulty}`) % pool.length;
    return pool[idx] || ALL_QUESTIONS[0] || null;
  }, [dailyDifficulty, dailyPeriod, dailySolvedToday, dailyState.todayQuestionId, todayKey]);

  const handleSubmitDailyAnswer = () => {
    if (dailySolvedToday || !dailyQuestion) return;
    if (dailySelectedOption === null) {
      showToast('اختر إجابة أولاً قبل الإرسال.');
      return;
    }
    const isCorrect = dailySelectedOption === dailyQuestion.answer;
    const yesterday = getYesterdayKey();
    const newStreak = isCorrect
      ? dailyState.lastAnsweredDate === yesterday
        ? (dailyState.streak || 0) + 1
        : 1
      : 0;

    const updated: DailyState = {
      streak: newStreak,
      lastAnsweredDate: todayKey,
      todayAnswer: dailySelectedOption,
      todayQuestionId: dailyQuestion.id,
      todayPeriod: dailyPeriod,
    };
    setDailyState(updated);
    saveDailyStorageState(updated);

    const prevM = metricsRef.current;
    const nextMetrics: AchievementMetrics = {
      ...prevM,
      totalCorrectAnswers: prevM.totalCorrectAnswers + (isCorrect ? 1 : 0),
      totalQuestionsAnswered: prevM.totalQuestionsAnswered + 1,
    };
    metricsRef.current = nextMetrics;
    setAchievementMetrics(nextMetrics);
    saveAchievementMetrics(nextMetrics);

    if (isCorrect) {
      const toUnlock: string[] = ['gen_daily_1'];
      if (newStreak >= 3) toUnlock.push('gen_daily_3');
      if (newStreak >= 7) toUnlock.push('gen_daily_7');
      if (nextMetrics.totalCorrectAnswers >= 50) toUnlock.push('gen_answers_50');
      if (nextMetrics.totalCorrectAnswers >= 150) toUnlock.push('gen_answers_150');
      unlockAchievementsBatch(toUnlock);
    }
  };

  // Challenge flow handlers
  const challengePool = useMemo(() => {
    const subjLessons = LESSONS_DATA.filter((l) => l.subject === challengeSubject);
    const scopedLessons =
      challengePeriod === 'full' || challengePeriod === 'final'
        ? subjLessons
        : subjLessons.filter((l) => l.period === challengePeriod);
    const rawPool = dedupeQuestions(scopedLessons.flatMap((l) => l.questions));
    if (challengeDifficulty === 'mixed') return rawPool;
    return rawPool.filter((q) => q.difficulty === challengeDifficulty);
  }, [challengeSubject, challengePeriod, challengeDifficulty]);

  const handleSelectChallengeSubject = (subj: SubjectKey) => {
    setChallengeSubject(subj);
    if (SUBJECT_META[subj].twoModeOnly || SUBJECT_META[subj].continuousAssessment) {
      setChallengePeriod('full');
    } else if (!SUBJECT_META[subj].hasFinalPeriod && challengePeriod === 'final') {
      setChallengePeriod('full');
    }
  };

  const handleStartChallenge = () => {
    if (challengePool.length === 0) {
      showToast('لا توجد أسئلة مطابقة لمستوى الصعوبة المختار في هذا النطاق حالياً.');
      return;
    }

    const target = Math.min(challengeCount, challengePool.length);
    const chosen = selectBalancedExamQuestions(challengePool, target, challengeDifficulty);
    const prepared = prepareBalancedExamQuestions(chosen);
    setChallengeQuestions(prepared);
    setChallengeIndex(0);
    setChallengeAnswers(new Array(prepared.length).fill(null));
    setChallengeLocked(new Array(prepared.length).fill(false));
    setChallengePendingOption(null);
    setChallengeSecondsLeft(challengeTimerEnabled ? challengeTimerMinutes * 60 : 0);
    setChallengeSecondsElapsed(0);
    navigateTo('challenge-exam-screen');
  };

  const submitChallenge = useCallback(() => {
    if (challengeQuestions.length === 0) return;
    let correct = 0;
    challengeQuestions.forEach((q, idx) => {
      if (challengeAnswers[idx] === q.shuffledAnswerIndex) correct++;
    });
    const total = challengeQuestions.length;
    const score100 = Math.round((correct / total) * 100);

    const prevM = metricsRef.current;
    const nextMetrics: AchievementMetrics = {
      ...prevM,
      challengesCompleted: {
        ...prevM.challengesCompleted,
        [challengeSubject]: (prevM.challengesCompleted[challengeSubject] || 0) + 1,
      },
      totalCorrectAnswers: prevM.totalCorrectAnswers + correct,
      totalQuestionsAnswered: prevM.totalQuestionsAnswered + total,
    };
    metricsRef.current = nextMetrics;
    setAchievementMetrics(nextMetrics);
    saveAchievementMetrics(nextMetrics);

    const toUnlock: string[] = [];
    if (total >= 10 && score100 >= 90) {
      const challengeLegendMap: Partial<Record<SubjectKey, string>> = {
        biology: 'bio_challenge_legend',
        kifayat: 'kif_challenge_legend',
        chemistry: 'chem_challenge_legend',
        english: 'eng_challenge_legend',
        critical_thinking: 'ct_challenge_legend',
        quran: 'quran_challenge_legend',
        digital_tech: 'dt_challenge_legend',
      };
      const legendId = challengeLegendMap[challengeSubject];
      if (legendId) toUnlock.push(legendId);
    }
    if (nextMetrics.totalCorrectAnswers >= 50) toUnlock.push('gen_answers_50');
    if (nextMetrics.totalCorrectAnswers >= 150) toUnlock.push('gen_answers_150');
    unlockAchievementsBatch(toUnlock);

    navigateTo('challenge-results-screen');
  }, [challengeAnswers, challengeQuestions, challengeSubject, navigateTo, unlockAchievementsBatch]);

  // Challenge timer effect
  useEffect(() => {
    if (currentScreen !== 'challenge-exam-screen') return;
    const id = window.setInterval(() => {
      setChallengeSecondsElapsed((prev) => prev + 1);
      if (challengeTimerEnabled) {
        setChallengeSecondsLeft((prev) => {
          if (prev <= 1) {
            window.clearInterval(id);
            return 0;
          }
          return prev - 1;
        });
      }
    }, 1000);
    return () => window.clearInterval(id);
  }, [currentScreen, challengeTimerEnabled]);

  useEffect(() => {
    if (
      currentScreen === 'challenge-exam-screen' &&
      challengeTimerEnabled &&
      challengeSecondsLeft === 0 &&
      challengeQuestions.length > 0
    ) {
      showToast('انتهى وقت اختبار التحدي! تم تسليم إجاباتك.');
      submitChallenge();
    }
  }, [
    currentScreen,
    challengeTimerEnabled,
    challengeSecondsLeft,
    challengeQuestions.length,
    submitChallenge,
    showToast,
  ]);

  const handleConfirmChallengeAnswer = () => {
    if (challengePendingOption === null) {
      showToast('يرجى اختيار أحد الخيارات أولاً.');
      return;
    }
    setChallengeAnswers((prev) => {
      const next = [...prev];
      next[challengeIndex] = challengePendingOption;
      return next;
    });
    setChallengeLocked((prev) => {
      const next = [...prev];
      next[challengeIndex] = true;
      return next;
    });
    setChallengePendingOption(null);
  };

  const resetStageWorkspace = useCallback(() => {
    const nextSiteSettings = resetStageSettings();
    setSiteSettings(nextSiteSettings);
    setCurrentSubject('biology');
    setCurrentPeriodTab('period1');
    setSelectedLessonIds(
      new Set(LESSONS_DATA.filter((l) => l.subject === 'biology' && l.period === 'period1').map((l) => l.id)),
    );
    setCustomRangeStartId(null);
    setCustomRangeEndId(null);
    setExamDifficulty('random');
    setQuestionCount(nextSiteSettings.defaultQuestionCount);
    setDurationMinutes(nextSiteSettings.defaultDurationMinutes);
    setNoTimer(nextSiteSettings.defaultNoTimer);
    setInstantFeedback(nextSiteSettings.defaultInstantFeedback);
  }, []);

  const handleOpenSettings = useCallback(() => {
    if (currentScreen !== 'settings-screen') {
      setSettingsReturnScreen(currentScreen);
      setSettingsScope(currentScreen.startsWith('portal-') ? 'global' : 'stage');
    }
    navigateTo('settings-screen');
  }, [currentScreen, navigateTo]);

  const handleSelectCurriculumFromPortal = useCallback(
    (selection: CurriculumSelectionState) => {
      const changed =
        curriculumSelection?.schoolId !== selection.schoolId ||
        curriculumSelection?.curriculumId !== selection.curriculumId;
      saveCurriculumSelection(selection);
      setCurriculumSelection(selection);
      if (changed) {
        resetStageWorkspace();
      }
      navigateTo('subjects-screen');
    },
    [curriculumSelection, navigateTo, resetStageWorkspace],
  );

  const handleSelectTermOne = useCallback(() => {
    if (selectedSchool && selectedCurriculum) {
      navigateTo('subjects-screen');
      return;
    }
    navigateTo('portal-curriculum-screen');
  }, [navigateTo, selectedCurriculum, selectedSchool]);

  const handleChangeCurriculumFromSettings = useCallback(
    (selection: CurriculumSelectionState) => {
      if (settingsReturnScreen === 'exam-screen' || settingsReturnScreen === 'challenge-exam-screen') {
        showToast('لا يمكن تغيير المنهج أثناء وجود اختبار نشط. أكمل الاختبار أو أنهِهِ أولاً.');
        return;
      }
      saveCurriculumSelection(selection);
      setCurriculumSelection(selection);
      resetStageWorkspace();
      const nextSchool = getSchoolById(selection.schoolId);
      showToast(
        nextSchool
          ? `تم تفعيل منهج ${nextSchool.name} بنجاح، مع الحفاظ على إنجازاتك ومحفوظاتك.`
          : 'تم تحديث المنهج الدراسي بنجاح.',
      );
    },
    [resetStageWorkspace, settingsReturnScreen, showToast],
  );

  const handleOpenGeneralCurriculumSoon = useCallback(() => {
    if (currentScreen !== 'portal-general-soon-screen') {
      setGeneralSoonReturnScreen(currentScreen);
    }
    navigateTo('portal-general-soon-screen');
  }, [currentScreen, navigateTo]);

  const handleGoBack = () => {
    if (currentScreen === 'settings-screen') {
      navigateTo(settingsReturnScreen);
    } else if (currentScreen === 'exam-screen') {
      setPendingLeaveTarget('setup-screen');
      setBackConfirmOpen(true);
    } else if (currentScreen === 'challenge-exam-screen' || currentScreen === 'challenge-results-screen') {
      navigateTo('challenge-setup-screen');
    } else if (currentScreen === 'results-screen') {
      navigateTo('setup-screen');
    } else if (ENABLE_GRADE_PORTAL && currentScreen === 'portal-general-soon-screen') {
      navigateTo(generalSoonReturnScreen);
    } else if (ENABLE_GRADE_PORTAL && currentScreen === 'portal-curriculum-screen') {
      navigateTo('portal-terms-screen');
    } else if (ENABLE_GRADE_PORTAL && currentScreen === 'portal-terms-screen') {
      navigateTo('portal-grades-screen');
    } else if (ENABLE_GRADE_PORTAL && currentScreen === 'portal-grades-screen') {
      navigateTo('portal-welcome-screen');
    } else {
      navigateTo('subjects-screen');
    }
  };

  const handleGoToSubjectsHub = () => {
    if (currentScreen === 'exam-screen') {
      setPendingLeaveTarget('subjects-screen');
      setBackConfirmOpen(true);
      return;
    }
    navigateTo('subjects-screen');
  };

  const handleGoHome = () => {
    if (!ENABLE_GRADE_PORTAL) {
      if (currentScreen === 'exam-screen') {
        setPendingLeaveTarget('subjects-screen');
        setBackConfirmOpen(true);
        return;
      }
      navigateTo('subjects-screen');
      return;
    }

    if (
      !currentScreen.startsWith('portal-') &&
      !(currentScreen === 'settings-screen' && settingsScope === 'global')
    ) {
      setMenuOpen(false);
      setHomeConfirmOpen(true);
      return;
    }

    navigateTo('portal-welcome-screen');
  };

  const handleUpdateSettings = useCallback(
    (patch: Partial<SiteSettings>) => {
      setSiteSettings((prev) => {
        const next: SiteSettings = { ...prev, ...patch };
        saveSiteSettings(next);
        if (patch.defaultInstantFeedback !== undefined) setInstantFeedback(next.defaultInstantFeedback);
        if (patch.defaultDurationMinutes !== undefined) setDurationMinutes(next.defaultDurationMinutes);
        if (patch.defaultNoTimer !== undefined) setNoTimer(next.defaultNoTimer);
        if (patch.defaultQuestionCount !== undefined) setQuestionCount(next.defaultQuestionCount);
        return next;
      });
    },
    [],
  );

  const handleChangeQuranReciter = useCallback(
    (id: QuranReciterId) => {
      setQuranReciter(id);
      savePreferredQuranReciter(id);
      window.dispatchEvent(new CustomEvent('mraj3aty:quran-reciter-updated', { detail: id }));
      showToast(`تم اختيار القارئ ${getQuranReciterConfig(id).name} افتراضياً.`);
    },
    [showToast],
  );

  const handleToggleAchievementSound = useCallback(
    (enabled: boolean) => {
      setAchievementSoundEnabled(enabled);
      persistAchievementSoundEnabled(enabled);
      showToast(enabled ? 'تم تفعيل مؤثرات صوت الأوسمة.' : 'تم كتم صوت الأوسمة.');
    },
    [showToast],
  );

  const handleExportBackup = useCallback(() => {
    const payload = buildSiteBackupPayload(achievementSoundEnabled);
    const blob = new Blob([JSON.stringify(payload, null, 2)], { type: 'application/json;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `mraj3aty-backup-${getTodayKey()}.json`;
    document.body.appendChild(a);
    a.click();
    a.remove();
    URL.revokeObjectURL(url);
    showToast('تم تحميل النسخة الاحتياطية بنجاح.');
  }, [achievementSoundEnabled, showToast]);

  const handleImportBackup = useCallback(
    (payload: SiteBackupPayload) => {
      const mergedSettings: SiteSettings = { ...DEFAULT_SITE_SETTINGS, ...(payload.settings || {}) };
      setSiteSettings(mergedSettings);
      saveSiteSettings(mergedSettings);

      const nextReciter: QuranReciterId = isQuranReciterId(payload.quranReciter) ? payload.quranReciter : 'luhaidan';
      setQuranReciter(nextReciter);
      savePreferredQuranReciter(nextReciter);
      window.dispatchEvent(new CustomEvent('mraj3aty:quran-reciter-updated', { detail: nextReciter }));

      const nextSound = payload.achievementSoundEnabled !== false;
      setAchievementSoundEnabled(nextSound);
      persistAchievementSoundEnabled(nextSound);

      if (Array.isArray(payload.savedQuestions)) {
        setSavedQuestionsState(payload.savedQuestions);
        setSavedQuestions(payload.savedQuestions);
      }
      if (Array.isArray(payload.savedExams)) {
        setSavedExamsState(payload.savedExams);
        setSavedExams(payload.savedExams);
      }
      if (payload.dailyState && typeof payload.dailyState === 'object') {
        setDailyState(payload.dailyState);
        saveDailyStorageState(payload.dailyState);
      }
      if (payload.unlockedAchievements && typeof payload.unlockedAchievements === 'object') {
        unlockedRef.current = payload.unlockedAchievements;
        setUnlockedAchievements(payload.unlockedAchievements);
        saveUnlockedAchievements(payload.unlockedAchievements);
      }
      if (Array.isArray(payload.glossarySaved)) {
        saveGlossaryTerms(payload.glossarySaved);
      }
      if (Array.isArray(payload.glossaryMastered)) {
        saveMasteredGlossaryTerms(payload.glossaryMastered);
      }
      if (payload.achievementMetrics && typeof payload.achievementMetrics === 'object') {
        const reconciledMetrics: AchievementMetrics = {
          ...payload.achievementMetrics,
          examsCompleted: {
            biology: Number(payload.achievementMetrics.examsCompleted?.biology) || 0,
            kifayat: Number(payload.achievementMetrics.examsCompleted?.kifayat) || 0,
            chemistry: Number(payload.achievementMetrics.examsCompleted?.chemistry) || 0,
            english: Number(payload.achievementMetrics.examsCompleted?.english) || 0,
            critical_thinking: Number(payload.achievementMetrics.examsCompleted?.critical_thinking) || 0,
            quran: Number(payload.achievementMetrics.examsCompleted?.quran) || 0,
            digital_tech: Number(payload.achievementMetrics.examsCompleted?.digital_tech) || 0,
          },
          challengesCompleted: {
            biology: Number(payload.achievementMetrics.challengesCompleted?.biology) || 0,
            kifayat: Number(payload.achievementMetrics.challengesCompleted?.kifayat) || 0,
            chemistry: Number(payload.achievementMetrics.challengesCompleted?.chemistry) || 0,
            english: Number(payload.achievementMetrics.challengesCompleted?.english) || 0,
            critical_thinking: Number(payload.achievementMetrics.challengesCompleted?.critical_thinking) || 0,
            quran: Number(payload.achievementMetrics.challengesCompleted?.quran) || 0,
            digital_tech: Number(payload.achievementMetrics.challengesCompleted?.digital_tech) || 0,
          },
          glossaryMasteredCount: Math.max(
            Number(payload.achievementMetrics.glossaryMasteredCount) || 0,
            Array.isArray(payload.glossaryMastered) ? payload.glossaryMastered.length : 0,
          ),
        };
        metricsRef.current = reconciledMetrics;
        setAchievementMetrics(reconciledMetrics);
        saveAchievementMetrics(reconciledMetrics);
      }
      showToast('تم استيراد النسخة الاحتياطية واستعادة بياناتك بنجاح!');
    },
    [showToast],
  );

  const handleClearAssistantHistory = useCallback(() => {
    clearAssistantHistory();
    setAssistantContextQuestion(null);
    showToast('تم مسح سجل محادثات المساعد الذكي.');
  }, [showToast]);

  const handleClearSavedCollections = useCallback(() => {
    setSavedQuestionsState([]);
    setSavedQuestions([]);
    setSavedExamsState([]);
    setSavedExams([]);
    showToast('تم مسح الأسئلة والاختبارات المحفوظة.');
  }, [showToast]);

  const handleResetAllData = useCallback(() => {
    const emptyMetrics: AchievementMetrics = {
      examsCompleted: {
        biology: 0,
        kifayat: 0,
        chemistry: 0,
        english: 0,
        critical_thinking: 0,
        quran: 0,
        digital_tech: 0,
      },
      challengesCompleted: {
        biology: 0,
        kifayat: 0,
        chemistry: 0,
        english: 0,
        critical_thinking: 0,
        quran: 0,
        digital_tech: 0,
      },
      totalCorrectAnswers: 0,
      totalQuestionsAnswered: 0,
      hardExamsPassedCount: 0,
      glossaryMasteredCount: 0,
    };
    const emptyDaily: DailyState = {
      streak: 0,
      lastAnsweredDate: null,
      todayAnswer: null,
      todayQuestionId: null,
      todayPeriod: 'period1',
    };
    setSavedQuestionsState([]);
    setSavedQuestions([]);
    setSavedExamsState([]);
    setSavedExams([]);
    setDailyState(emptyDaily);
    saveDailyStorageState(emptyDaily);
    setDailySelectedOption(null);
    unlockedRef.current = {};
    setUnlockedAchievements({});
    saveUnlockedAchievements({});
    metricsRef.current = emptyMetrics;
    setAchievementMetrics(emptyMetrics);
    saveAchievementMetrics(emptyMetrics);
    setUnlockQueue([]);
    saveGlossaryTerms([]);
    saveMasteredGlossaryTerms([]);
    clearAssistantHistory();
    setAssistantContextQuestion(null);
    setSiteSettings(DEFAULT_SITE_SETTINGS);
    saveSiteSettings(DEFAULT_SITE_SETTINGS);
    setQuranReciter('luhaidan');
    savePreferredQuranReciter('luhaidan');
    window.dispatchEvent(new CustomEvent('mraj3aty:quran-reciter-updated', { detail: 'luhaidan' }));
    setAchievementSoundEnabled(true);
    persistAchievementSoundEnabled(true);
    showToast('تم تصفير كافة السجلات وإعادة ضبط الإعدادات للوضع الافتراضي.');
  }, [showToast]);

  const activeUnlockBadge = unlockQueue.length > 0 ? unlockQueue[0] : null;
  const isGlobalPortalView =
    currentScreen.startsWith('portal-') ||
    (currentScreen === 'settings-screen' && settingsScope === 'global');

  return (
    <MotionConfig reducedMotion={siteSettings.reducedMotion ? 'always' : 'never'}>
      <div className="min-h-screen flex flex-col">
        <Header
          currentScreen={currentScreen}
          menuOpen={menuOpen}
          setMenuOpen={setMenuOpen}
          achievementsUnlockedCount={Object.keys(unlockedAchievements).length}
          achievementsTotalCount={ACHIEVEMENTS_CATALOG.length}
          savedQuestionsCount={savedQuestions.length}
          savedExamsCount={savedExams.length}
          glossaryCount={GLOSSARY_TERMS.length}
          selectedCurriculum={selectedCurriculum}
          onGoToSubjectsHub={handleGoToSubjectsHub}
          onGoHome={handleGoHome}
          onGoBack={handleGoBack}
          showBackButton={
            currentScreen !== 'subjects-screen' &&
            currentScreen !== (ENABLE_GRADE_PORTAL ? 'portal-welcome-screen' : 'subjects-screen')
          }
          showHomeButton={ENABLE_GRADE_PORTAL && !isGlobalPortalView}
          showWorkspaceControls={!isGlobalPortalView}
          onOpenAchievements={() => navigateTo('achievements-screen')}
          onOpenSavedQuestions={() => navigateTo('saved-screen')}
          onOpenSavedExams={() => navigateTo('saved-exams-screen')}
          onOpenGlossary={() => navigateTo('glossary-screen')}
          onOpenAssistant={() => {
            setAssistantContextQuestion(null);
            setAssistantOpen(true);
          }}
          onOpenSettings={handleOpenSettings}
        />

        <main className="max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-6 flex-1">
          {toastMessage && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm font-bold text-amber-900 dark:text-amber-200 shadow-xs no-print">
              {toastMessage}
            </div>
          )}

        {ENABLE_GRADE_PORTAL && currentScreen === 'portal-welcome-screen' && (
          <PortalWelcomeScreen
            selectedSchool={selectedSchool}
            onStart={() => navigateTo('portal-grades-screen')}
          />
        )}

        {ENABLE_GRADE_PORTAL && currentScreen === 'portal-grades-screen' && (
          <PortalGradesScreen
            selectedSchool={selectedSchool}
            selectedCurriculum={selectedCurriculum}
            onSelectFirstSecondary={() => navigateTo('portal-terms-screen')}
            onBackToWelcome={() => navigateTo('portal-welcome-screen')}
          />
        )}

        {ENABLE_GRADE_PORTAL && currentScreen === 'portal-terms-screen' && (
          <PortalTermsScreen
            selectedSchool={selectedSchool}
            onSelectTermOne={handleSelectTermOne}
            onOpenCurriculumScreen={() => navigateTo('portal-curriculum-screen')}
            onBackToGrades={() => navigateTo('portal-grades-screen')}
          />
        )}

        {ENABLE_GRADE_PORTAL && currentScreen === 'portal-curriculum-screen' && (
          <PortalCurriculumScreen
            selectedSchool={selectedSchool}
            selectedCurriculum={selectedCurriculum}
            onSelectCurriculum={handleSelectCurriculumFromPortal}
            onSelectGeneralCurriculum={handleOpenGeneralCurriculumSoon}
            onBackToTerms={() => navigateTo('portal-terms-screen')}
          />
        )}

        {ENABLE_GRADE_PORTAL && currentScreen === 'portal-general-soon-screen' && (
          <PortalGeneralComingSoonScreen onBack={() => navigateTo(generalSoonReturnScreen)} />
        )}

        {currentScreen === 'subjects-screen' && (
          <SubjectsHub
            dailyStreak={dailyState.streak || 0}
            dailySolvedToday={dailySolvedToday}
            achievementsUnlockedCount={Object.keys(unlockedAchievements).length}
            achievementsTotalCount={ACHIEVEMENTS_CATALOG.length}
            selectedSchool={selectedSchool}
            selectedCurriculum={selectedCurriculum}
            onOpenAssistant={() => {
              setAssistantContextQuestion(null);
              setAssistantOpen(true);
            }}
            onOpenDailyModal={() => setDailyModalOpen(true)}
            onOpenChallengeHub={() => navigateTo('challenge-setup-screen')}
            onOpenAchievements={() => navigateTo('achievements-screen')}
            onOpenSubject={openSubject}
          />
        )}

        {currentScreen === 'setup-screen' && (
          <SubjectSetup
            currentSubject={currentSubject}
            currentPeriodTab={currentPeriodTab}
            visibleLessons={visibleLessons}
            selectedLessonIds={selectedLessonIds}
            examDifficulty={examDifficulty}
            easyCount={easyCount}
            mediumCount={mediumCount}
            hardCount={hardCount}
            maxAvailable={maxAvailable}
            questionCount={questionCount}
            durationMinutes={durationMinutes}
            noTimer={noTimer}
            instantFeedback={instantFeedback}
            showDifficultyNotice={showDifficultyNotice}
            customRangeStartId={customRangeStartId}
            customRangeEndId={customRangeEndId}
            onSelectPeriodTab={handleSelectPeriodTab}
            onToggleLesson={handleToggleLesson}
            onSelectAllVisible={handleSelectAllVisible}
            onChangeCustomRange={handleChangeCustomRange}
            onSelectDifficulty={setExamDifficulty}
            onChangeQuestionCount={setQuestionCount}
            onChangeDuration={setDurationMinutes}
            onToggleNoTimer={setNoTimer}
            onToggleInstantFeedback={setInstantFeedback}
            onStartExam={handleStartExam}
          />
        )}

        {currentScreen === 'exam-screen' && (
          <ExamScreen
            examQuestions={examQuestions}
            currentIndex={currentQuestionIndex}
            userAnswers={userAnswers}
            pendingSelection={pendingSelection}
            instantFeedback={instantFeedback}
            noTimer={noTimer}
            timerSecondsRemaining={timerSecondsRemaining}
            fiftyFiftyUsed={fiftyFiftyUsed}
            eliminatedOptionsMap={eliminatedOptionsMap}
            isCurrentQuestionSaved={isCurrentQuestionSaved}
            showDifficultyBadge={siteSettings.showDifficultyBadge}
            onSelectOption={(idx) => setPendingSelection(idx)}
            onConfirmAnswer={handleConfirmExamAnswer}
            onUseFiftyFifty={handleUseFiftyFifty}
            onToggleBookmark={handleToggleBookmark}
            onNavigateQuestion={(delta) => {
              if (delta > 0 && userAnswers[currentQuestionIndex] === null) {
                showToast('يرجى حل وتأكيد إجابة السؤال الحالي أولاً قبل الانتقال للسؤال التالي.');
                return;
              }
              if (delta > 0 && currentQuestionIndex === examQuestions.length - 1) {
                finishExam();
                return;
              }
              const nextIdx = Math.max(0, Math.min(examQuestions.length - 1, currentQuestionIndex + delta));
              setCurrentQuestionIndex(nextIdx);
              setPendingSelection(null);
            }}
            onJumpToQuestion={(idx) => {
              const firstUnanswered = userAnswers.findIndex((a) => a === null);
              if (firstUnanswered !== -1 && idx > firstUnanswered) {
                showToast('يرجى حل وتأكيد إجابة السؤال الحالي أولاً قبل الانتقال لأسئلة تالية.');
                return;
              }
              setCurrentQuestionIndex(idx);
              setPendingSelection(null);
            }}
            onFinishExam={() => setFinishConfirmOpen(true)}
            onAskAssistant={(q) => {
              const subjName = (SUBJECT_META[q.subject] || SUBJECT_META.biology).name;
              setAssistantContextQuestion({
                q: q.q,
                options: q.shuffledOptions,
                correctOption: q.shuffledOptions[q.shuffledAnswerIndex],
                lessonTitle: q.lessonTitle,
                subjectName: subjName,
                explanation: q.explanation,
                hint: q.hint,
                trap: q.trap,
                lessonId: q.lessonId,
                questionId: q.id,
                subject: q.subject,
              });
              setAssistantOpen(true);
            }}
          />
        )}

        {currentScreen === 'results-screen' && (
          <ResultsScreen
            examQuestions={examQuestions}
            userAnswers={userAnswers}
            isExamSaved={currentExamResultSaved}
            selectedSchool={selectedSchool}
            onSaveExam={handleSaveExamResult}
            onNewExam={() => navigateTo('setup-screen')}
            onGoToSubjectsHub={() => navigateTo('subjects-screen')}
          />
        )}

        {currentScreen === 'saved-screen' && (
          <SavedQuestionsScreen
            savedQuestions={savedQuestions}
            onRemoveQuestion={(idx) => {
              const next = savedQuestions.filter((_, i) => i !== idx);
              setSavedQuestionsState(next);
              setSavedQuestions(next);
            }}
            onClearAll={() => {
              setSavedQuestionsState([]);
              setSavedQuestions([]);
            }}
          />
        )}

        {currentScreen === 'saved-exams-screen' && (
          <SavedExamsScreen
            savedExams={savedExams}
            onRemoveExam={(idx) => {
              const next = savedExams.filter((_, i) => i !== idx);
              setSavedExamsState(next);
              setSavedExams(next);
            }}
            onClearAll={() => {
              setSavedExamsState([]);
              setSavedExams([]);
            }}
          />
        )}

        {currentScreen === 'glossary-screen' && (
          <GlossaryScreen
            onMasteredCountChange={(count) => {
              const nextMetrics: AchievementMetrics = {
                ...metricsRef.current,
                glossaryMasteredCount: count,
              };
              metricsRef.current = nextMetrics;
              setAchievementMetrics(nextMetrics);
              saveAchievementMetrics(nextMetrics);
              if (count >= 10) {
                unlockAchievementsBatch(['gen_glossary_10']);
              }
            }}
          />
        )}

        {currentScreen === 'challenge-setup-screen' && (
          <ChallengeSetupScreen
            challengeSubject={challengeSubject}
            challengePeriod={challengePeriod}
            challengeDifficulty={challengeDifficulty}
            challengeCount={challengeCount}
            availableCount={challengePool.length}
            challengeTimerEnabled={challengeTimerEnabled}
            challengeTimerMinutes={challengeTimerMinutes}
            onSelectSubject={handleSelectChallengeSubject}
            onSelectPeriod={setChallengePeriod}
            onSelectDifficulty={setChallengeDifficulty}
            onChangeCount={setChallengeCount}
            onToggleTimerEnabled={setChallengeTimerEnabled}
            onChangeTimerMinutes={setChallengeTimerMinutes}
            onStartChallenge={handleStartChallenge}
          />
        )}

        {currentScreen === 'challenge-exam-screen' && (
          <ChallengeExamScreen
            challengeSubject={challengeSubject}
            challengeQuestions={challengeQuestions}
            challengeIndex={challengeIndex}
            challengeAnswers={challengeAnswers}
            challengeLocked={challengeLocked}
            challengePendingOption={challengePendingOption}
            challengeTimerEnabled={challengeTimerEnabled}
            challengeSecondsLeft={challengeSecondsLeft}
            showDifficultyBadge={siteSettings.showDifficultyBadge}
            onSelectPendingOption={setChallengePendingOption}
            onConfirmAnswer={handleConfirmChallengeAnswer}
            onNavigate={(delta) => {
              if (delta > 0 && !challengeLocked[challengeIndex]) {
                showToast('يرجى حل واعتماد إجابة السؤال الحالي أولاً قبل الانتقال للسؤال التالي.');
                return;
              }
              const nextIdx = Math.max(0, Math.min(challengeQuestions.length - 1, challengeIndex + delta));
              setChallengeIndex(nextIdx);
              setChallengePendingOption(null);
            }}
            onJumpTo={(idx) => {
              const firstUnanswered = challengeLocked.findIndex((locked) => !locked);
              if (firstUnanswered !== -1 && idx > firstUnanswered) {
                showToast('يرجى حل واعتماد إجابة السؤال الحالي أولاً قبل الانتقال لأسئلة تالية.');
                return;
              }
              setChallengeIndex(idx);
              setChallengePendingOption(null);
            }}
            onSubmitChallenge={submitChallenge}
          />
        )}

        {currentScreen === 'challenge-results-screen' && (
          <ChallengeResultsScreen
            challengeQuestions={challengeQuestions}
            challengeAnswers={challengeAnswers}
            challengeSecondsElapsed={challengeSecondsElapsed}
            onRestart={() => navigateTo('challenge-setup-screen')}
            onGoToSubjectsHub={() => navigateTo('subjects-screen')}
          />
        )}

        {currentScreen === 'achievements-screen' && (
          <AchievementsScreen
            unlockedAchievements={unlockedAchievements}
            metrics={achievementMetrics}
            dailyStreak={dailyState.streak || 0}
          />
        )}

        {currentScreen === 'settings-screen' && (
          <SettingsScreen
            scope={settingsScope}
            settings={siteSettings}
            selectedSchool={selectedSchool}
            selectedCurriculum={selectedCurriculum}
            isExamActive={
              settingsReturnScreen === 'exam-screen' || settingsReturnScreen === 'challenge-exam-screen'
            }
            quranReciter={quranReciter}
            achievementSoundEnabled={achievementSoundEnabled}
            statsSummary={{
              savedQuestionsCount: savedQuestions.length,
              savedExamsCount: savedExams.length,
              unlockedAchievementsCount: Object.keys(unlockedAchievements).length,
              totalAchievementsCount: ACHIEVEMENTS_CATALOG.length,
              dailyStreak: dailyState.streak || 0,
              masteredTermsCount: getMasteredGlossaryTerms().length,
              assistantMessagesCount: getSavedAssistantMessages().length,
            }}
            onUpdateSettings={handleUpdateSettings}
            onChangeCurriculum={handleChangeCurriculumFromSettings}
            onSelectGeneralCurriculum={handleOpenGeneralCurriculumSoon}
            onChangeQuranReciter={handleChangeQuranReciter}
            onToggleAchievementSound={handleToggleAchievementSound}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onClearAssistantHistory={handleClearAssistantHistory}
            onClearSavedCollections={handleClearSavedCollections}
            onResetAllData={handleResetAllData}
          />
        )}
      </main>

      <Footer selectedSchool={selectedSchool} />
      <button
        type="button"
        onClick={() => setNoorConfirmOpen(true)}
        aria-label="نظام نور"
        title="نظام نور"
        className="fixed bottom-5 left-5 z-30 w-12 h-12 sm:w-14 sm:h-14 rounded-full bg-white p-1.5 shadow-2xl ring-2 ring-amber-300/80 hover:opacity-95 hover:scale-105 flex items-center justify-center overflow-hidden transition no-print cursor-pointer"
      >
        <img
          src="/assets/aistudio/__________2026-12-13_153226_0b26d2f0.png"
          alt="نظام نور"
          className="w-full h-full object-contain"
        />
      </button>
      <QuranPlayer />

      <SiteAssistantModal
        open={assistantOpen}
        onClose={() => setAssistantOpen(false)}
        contextQuestion={assistantContextQuestion}
        onClearContextQuestion={() => setAssistantContextQuestion(null)}
      />

      <DailyQuestionModal
        open={dailyModalOpen}
        dailyState={dailyState}
        solvedToday={dailySolvedToday}
        dailyPeriod={dailyPeriod}
        dailyDifficulty={dailyDifficulty}
        question={dailyQuestion}
        selectedOption={dailySelectedOption}
        onSelectPeriod={(p) => {
          if (dailySolvedToday) return;
          setDailyPeriod(p);
          setDailySelectedOption(null);
        }}
        onSelectDifficulty={(d) => {
          if (dailySolvedToday) return;
          setDailyDifficulty(d);
          setDailySelectedOption(null);
        }}
        onSelectOption={(idx) => {
          if (dailySolvedToday) return;
          setDailySelectedOption(idx);
        }}
        onSubmitAnswer={handleSubmitDailyAnswer}
        onClose={() => setDailyModalOpen(false)}
      />

      <BackConfirmModal
        open={backConfirmOpen}
        onCancel={() => setBackConfirmOpen(false)}
        onConfirm={() => {
          setBackConfirmOpen(false);
          navigateTo(pendingLeaveTarget);
        }}
      />

      <FinishExamConfirmModal
        open={finishConfirmOpen && currentScreen === 'exam-screen'}
        answeredCount={userAnswers.filter((a) => a !== null).length}
        totalCount={examQuestions.length}
        onCancel={() => setFinishConfirmOpen(false)}
        onConfirm={() => {
          setFinishConfirmOpen(false);
          finishExam();
        }}
      />

      <ReturnHomeConfirmModal
        open={homeConfirmOpen}
        isExamActive={currentScreen === 'exam-screen' || currentScreen === 'challenge-exam-screen'}
        onCancel={() => setHomeConfirmOpen(false)}
        onConfirm={() => {
          setHomeConfirmOpen(false);
          resetStageWorkspace();
          navigateTo('portal-welcome-screen');
        }}
      />

      <NoorConfirmModal
        open={noorConfirmOpen}
        onCancel={() => setNoorConfirmOpen(false)}
        onConfirm={() => setNoorConfirmOpen(false)}
      />

      <AchievementUnlockModal
        badge={activeUnlockBadge}
        remainingCount={Math.max(0, unlockQueue.length - 1)}
        onClose={() => setUnlockQueue((q) => q.slice(1))}
        onViewAchievements={() => {
          setUnlockQueue([]);
          navigateTo('achievements-screen');
        }}
      />
      </div>
      <Analytics />
      <SpeedInsights />
    </MotionConfig>
  );
}
