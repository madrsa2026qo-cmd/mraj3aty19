import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { AnimatePresence, motion, MotionConfig } from 'motion/react';
import { Analytics } from '@vercel/analytics/react';
import { SpeedInsights } from '@vercel/speed-insights/react';
import { onAuthStateChanged, User } from 'firebase/auth';
import { AccountModal, GuestMigrationModal, OnboardingUsernameModal } from './components/AuthModals';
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
import { CommunityHubScreen } from './components/CommunityHubScreen';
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
  PortalDeviceScreen,
  PortalGradesScreen,
  PortalTermsScreen,
  PortalWelcomeScreen,
} from './components/PortalScreens';
import { QuranPlayer } from './components/QuranPlayer';
import { PerformanceDashboard } from './components/PerformanceDashboard';
import { ResultsScreen } from './components/ResultsScreen';
import { SettingsScreen } from './components/SettingsScreen';
import { StaffPortalScreen } from './components/StaffPortalScreen';
import { SubjectSetup } from './components/SubjectSetup';
import { SubjectsHub } from './components/SubjectsHub';
import {
  ACHIEVEMENTS_CATALOG,
  GLOSSARY_TERMS,
  LESSONS_DATA,
  SUBJECT_META,
} from './data/curriculum';
import { createGeneralCurriculumSelection, getCurriculumById } from './data/curricula';
import { auth } from './services/firebase';
import {
  changeUsernameAtomic,
  createAccountAtomic,
  deleteAccountSafely,
  loadUserSessionData,
  signInWithGoogle,
  signOutAndResetSession,
  updateAccountProfile,
} from './services/authService';
import {
  addSavedExamCloud,
  addSavedQuestionCloud,
  clearSavedExamsCloud,
  clearSavedQuestionsCloud,
  CloudLearningSnapshot,
  createEmptyCloudProgress,
  loadCloudLearningSnapshot,
  mergeGuestDataIntoCloud,
  removeSavedExamCloud,
  removeSavedQuestionCloud,
  saveGlossaryToCloud,
  saveSettingsToCloud,
  syncProgressToCloud,
} from './services/cloudSyncService';
import {
  clearCloudPerformanceData,
  clearGuestPerformanceData,
  clearUserPerformanceCache,
  combineCloudAndPendingPerformance,
  flushPendingPerformanceOutbox,
  getPendingOutboxAttempts,
  loadCloudPerformanceData,
  loadGuestPerformanceState,
  mergeGuestPerformanceIntoCloud,
  persistSyncedAttemptToCache,
  readCachedCloudPerformance,
  recordAttemptWithOfflineFallback,
  saveGuestPerformanceAttempt,
  saveGuestPerformanceGoals,
  savePerformanceGoalsWithOfflineFallback,
} from './services/performanceService';
import { formatFirestoreUserError } from './services/firestoreErrors';
import {
  AchievementItem,
  AchievementMetrics,
  AssistantContextQuestion,
  AuthSessionStatus,
  ChallengeDifficultyChoice,
  ChallengePeriodKey,
  CloudUserProgressDoc,
  CurriculumSelectionState,
  DailyPerformanceRollup,
  DailyState,
  ExamDifficultyChoice,
  MigrationConflictState,
  NormalizedQuestion,
  PerformanceAttemptMode,
  PerformanceAttemptRecord,
  PerformanceGoals,
  PeriodKey,
  PrivateUserIdentity,
  PublicUserProfile,
  SavedExamSummary,
  SavedQuestionItem,
  ScreenId,
  SettingsScope,
  ShuffledQuestion,
  SiteSettings,
  SubjectKey,
  UserRole,
} from './types';
import {
  getAchievementSoundEnabled,
  setAchievementSoundEnabled as persistAchievementSoundEnabled,
} from './utils/sound';
import {
  hydrateSavedQuestionsMedia,
  sanitizeBackupPayload,
} from './utils/backupSanitizer';
import { resolveLessonRange } from './utils/lessonRange';
import { logPerfDiag, registerPerfDiagReaders } from './utils/perfDiagnostics';
import {
  applyAttemptToRollup,
  buildAttemptRecord,
  computePerformanceDashboardSnapshot,
  DEFAULT_PERFORMANCE_GOALS,
  generateAttemptId,
  removeAttemptFromRollup,
} from './utils/performanceEngine';
import {
  applySiteSettingsToDom,
  buildSiteBackupPayload,
  clearAssistantHistory,
  clearGuestLocalStudyData,
  dedupeQuestions,
  DEFAULT_SITE_SETTINGS,
  getAchievementMetrics,
  getAuthSyncMeta,
  getCurriculumSelection,
  getDailyStorageState,
  getGuestPerformanceAttemptsCount,
  getMasteredGlossaryTerms,
  getPreferredQuranReciter,
  getQuranReciterConfig,
  getSavedAssistantMessages,
  getSavedExams,
  getSavedGlossaryTerms,
  getSavedQuestions,
  getSiteSettings,
  getTodayKey,
  getUnlockedAchievements,
  hasGuestLocalStudyData,
  isQuranReciterId,
  prepareBalancedExamQuestions,
  QuranReciterId,
  resetStageSettings,
  saveAchievementMetrics,
  saveAuthSyncMeta,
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
import { ENABLE_EXPERIMENTAL_MOTION, useButtonRippleEffect } from './utils/motionExperiment';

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
  const [curriculumSelection, setCurriculumSelection] = useState<CurriculumSelectionState>(() =>
    getCurriculumSelection(),
  );
  const selectedCurriculum = useMemo(
    () => getCurriculumById(curriculumSelection.curriculumId),
    [curriculumSelection],
  );
  const [settingsReturnScreen, setSettingsReturnScreen] = useState<ScreenId>(
    ENABLE_GRADE_PORTAL ? 'portal-welcome-screen' : 'subjects-screen',
  );
  const [settingsScope, setSettingsScope] = useState<SettingsScope>(
    ENABLE_GRADE_PORTAL ? 'global' : 'stage',
  );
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

  // Firebase Auth & Cloud Sync states
  const [authStatus, setAuthStatus] = useState<AuthSessionStatus>('loading');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [userProfile, setUserProfile] = useState<PublicUserProfile | null>(null);
  const [privateIdentity, setPrivateIdentity] = useState<PrivateUserIdentity | null>(null);
  const [userRole, setUserRole] = useState<UserRole>('student');
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [migrationBusy, setMigrationBusy] = useState(false);
  const [migrationConflict, setMigrationConflict] = useState<MigrationConflictState | null>(null);
  const [communityReturnScreen, setCommunityReturnScreen] = useState<ScreenId>(
    ENABLE_GRADE_PORTAL ? 'portal-welcome-screen' : 'subjects-screen',
  );

  const authStatusRef = useRef<AuthSessionStatus>('loading');
  authStatusRef.current = authStatus;
  const userProfileRef = useRef<PublicUserProfile | null>(null);
  userProfileRef.current = userProfile;
  const authSessionEpochRef = useRef<number>(0);
  const activeAuthUidRef = useRef<string | null>(null);
  const pendingCloudSnapshotRef = useRef<CloudLearningSnapshot | null>(null);
  const cloudProgressRef = useRef<CloudUserProgressDoc | null>(null);
  const hasCloudProgressDocRef = useRef<boolean>(false);

  // Persistent states
  const [savedQuestions, setSavedQuestionsState] = useState<SavedQuestionItem[]>(() => getSavedQuestions());
  const [savedExams, setSavedExamsState] = useState<SavedExamSummary[]>(() => getSavedExams());
  const [dailyState, setDailyState] = useState<DailyState>(() => getDailyStorageState());
  const dailyRef = useRef(dailyState);
  dailyRef.current = dailyState;
  const [unlockedAchievements, setUnlockedAchievements] = useState<Record<string, { unlockedAt: string }>>(() =>
    getUnlockedAchievements(),
  );
  const unlockedRef = useRef(unlockedAchievements);
  unlockedRef.current = unlockedAchievements;

  const [achievementMetrics, setAchievementMetrics] = useState<AchievementMetrics>(() => getAchievementMetrics());
  const metricsRef = useRef(achievementMetrics);
  metricsRef.current = achievementMetrics;

  const [glossarySavedState, setGlossarySavedState] = useState<string[]>(() => getSavedGlossaryTerms());
  const [glossaryMasteredState, setGlossaryMasteredState] = useState<string[]>(() => getMasteredGlossaryTerms());

  // Performance Analytics («أدائي») state — start neutral while auth resolves so guest/previous-user data never flashes
  const [perfGoals, setPerfGoals] = useState<PerformanceGoals>(DEFAULT_PERFORMANCE_GOALS);
  const [perfRollupsByDate, setPerfRollupsByDate] = useState<Record<string, DailyPerformanceRollup>>({});
  const [perfRecentAttempts, setPerfRecentAttempts] = useState<PerformanceAttemptRecord[]>([]);
  const [perfLoading, setPerfLoading] = useState<boolean>(false);
  const [perfPendingOutboxCount, setPerfPendingOutboxCount] = useState<number>(0);
  const [perfClockMs, setPerfClockMs] = useState<number>(() => Date.now());

  const examStartTimeMsRef = useRef<number>(0);
  const activeExamAttemptIdRef = useRef<string | null>(null);
  const challengeStartTimeMsRef = useRef<number>(0);
  const activeChallengeAttemptIdRef = useRef<string | null>(null);
  const recordedAttemptIdsRef = useRef<Set<string>>(new Set());
  const pendingPerfWritesRef = useRef<Set<Promise<unknown>>>(new Set());
  const lastLoggedSnapKeyRef = useRef<string>('');
  const perfGoalsRef = useRef<PerformanceGoals>(perfGoals);
  perfGoalsRef.current = perfGoals;
  const perfRecentAttemptsRef = useRef<PerformanceAttemptRecord[]>(perfRecentAttempts);
  perfRecentAttemptsRef.current = perfRecentAttempts;

  // Achievement unlock modal queue
  const [unlockQueue, setUnlockQueue] = useState<AchievementItem[]>([]);

  const [siteSettings, setSiteSettings] = useState<SiteSettings>(() => getSiteSettings());
  const siteSettingsRef = useRef(siteSettings);
  siteSettingsRef.current = siteSettings;
  const [quranReciter, setQuranReciter] = useState<QuranReciterId>(() => getPreferredQuranReciter());
  const quranReciterRef = useRef(quranReciter);
  quranReciterRef.current = quranReciter;
  const [achievementSoundEnabled, setAchievementSoundEnabled] = useState<boolean>(() =>
    getAchievementSoundEnabled(),
  );
  const achievementSoundRef = useRef(achievementSoundEnabled);
  achievementSoundRef.current = achievementSoundEnabled;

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
    setPerfClockMs(Date.now());
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  const applyCloudSnapshotToState = useCallback((snap: CloudLearningSnapshot, uid: string) => {
    cloudProgressRef.current = snap.progress;
    hasCloudProgressDocRef.current = snap.progressExists;

    const hydratedSavedQuestions = hydrateSavedQuestionsMedia(
      snap.savedQuestions,
      getSavedQuestions(),
    );
    setSavedQuestionsState(hydratedSavedQuestions);
    setSavedQuestions(hydratedSavedQuestions);

    setSavedExamsState(snap.savedExams);
    setSavedExams(snap.savedExams);

    setDailyState(snap.progress.dailyState);
    saveDailyStorageState(snap.progress.dailyState);
    const today = getTodayKey();
    setDailySelectedOption(
      snap.progress.dailyState.lastAnsweredDate === today ? snap.progress.dailyState.todayAnswer : null,
    );

    unlockedRef.current = snap.progress.unlockedAchievements;
    setUnlockedAchievements(snap.progress.unlockedAchievements);
    saveUnlockedAchievements(snap.progress.unlockedAchievements);

    metricsRef.current = snap.progress.metrics;
    setAchievementMetrics(snap.progress.metrics);
    saveAchievementMetrics(snap.progress.metrics);

    setGlossarySavedState(snap.glossarySaved);
    saveGlossaryTerms(snap.glossarySaved);
    setGlossaryMasteredState(snap.glossaryMastered);
    saveMasteredGlossaryTerms(snap.glossaryMastered);

    saveAuthSyncMeta(uid);
  }, []);

  const pushProgressIfAuthenticated = useCallback(
    (nextDaily: DailyState, nextMetrics: AchievementMetrics, nextUnlocked: Record<string, { unlockedAt: string }>) => {
      const profile = userProfileRef.current;
      if (authStatusRef.current !== 'authenticated' || !profile || profile.accountStatus === 'suspended') return;
      void syncProgressToCloud({
        uid: profile.uid,
        dailyState: nextDaily,
        metrics: nextMetrics,
        unlockedAchievements: nextUnlocked,
        prevCloudProgress: cloudProgressRef.current,
        hasExistingProgressDoc: hasCloudProgressDocRef.current,
      })
        .then((saved) => {
          cloudProgressRef.current = saved;
          hasCloudProgressDocRef.current = true;
          saveAuthSyncMeta(profile.uid);
        })
        .catch(() => {
          showToast('تعذّر مزامنة التقدم مع السحابة حالياً؛ تم حفظه محلياً.');
        });
    },
    [showToast],
  );

  useEffect(() => {
    const refreshClock = () => setPerfClockMs(Date.now());
    const onVisibilityChange = () => {
      if (document.visibilityState === 'visible') refreshClock();
    };
    window.addEventListener('focus', refreshClock);
    document.addEventListener('visibilitychange', onVisibilityChange);
    return () => {
      window.removeEventListener('focus', refreshClock);
      document.removeEventListener('visibilitychange', onVisibilityChange);
    };
  }, []);

  const performanceSnapshot = useMemo(
    () =>
      computePerformanceDashboardSnapshot({
        rollupsByDate: perfRollupsByDate,
        recentAttempts: perfRecentAttempts,
        goals: perfGoals,
        nowMs: perfClockMs,
      }),
    [perfClockMs, perfGoals, perfRecentAttempts, perfRollupsByDate],
  );

  const livePerfDiagRef = useRef({
    authStatus,
    userProfileUid: userProfile?.uid || null,
    accountStatus: userProfile?.accountStatus || null,
    perfLoading,
    perfPendingOutboxCount,
    perfGoals,
    perfRollupsByDate,
    perfRecentAttempts,
    performanceSnapshot,
  });
  livePerfDiagRef.current = {
    authStatus,
    userProfileUid: userProfile?.uid || null,
    accountStatus: userProfile?.accountStatus || null,
    perfLoading,
    perfPendingOutboxCount,
    perfGoals,
    perfRollupsByDate,
    perfRecentAttempts,
    performanceSnapshot,
  };

  useEffect(() => {
    registerPerfDiagReaders({
      readAuth: () =>
        auth.currentUser
          ? {
              uid: auth.currentUser.uid,
              email: auth.currentUser.email,
              emailVerified: auth.currentUser.emailVerified,
            }
          : null,
      readLiveState: () => {
        const s = livePerfDiagRef.current;
        return {
          authStatus: s.authStatus,
          userProfileUid: s.userProfileUid,
          accountStatus: s.accountStatus,
          perfLoading: s.perfLoading,
          perfPendingOutboxCount: s.perfPendingOutboxCount,
          perfGoals: s.perfGoals,
          rollupDateKeys: Object.keys(s.perfRollupsByDate),
          recentAttemptIds: s.perfRecentAttempts.map((a) => a.attemptId),
          snapshotTodayKey: s.performanceSnapshot.todayKey,
          snapshotTodayAnswered: s.performanceSnapshot.today.answeredQuestions,
          snapshotWeekAnswered: s.performanceSnapshot.week.answeredQuestions,
          snapshotHasAnyData: s.performanceSnapshot.hasAnyData,
        };
      },
    });
  }, []);

  useEffect(() => {
    const key = [
      authStatus,
      userProfile?.uid || 'none',
      perfLoading ? 'loading' : 'ready',
      performanceSnapshot.todayKey,
      performanceSnapshot.today.answeredQuestions,
      performanceSnapshot.week.answeredQuestions,
      performanceSnapshot.recentAttempts.length,
      perfGoals.dailyQuestionTarget,
      perfGoals.weeklyQuestionTarget,
    ].join('|');
    if (lastLoggedSnapKeyRef.current === key) return;
    lastLoggedSnapKeyRef.current = key;
    logPerfDiag('snapshot:state', 'info', {
      authStatus,
      profileUid: userProfile?.uid || null,
      perfLoading,
      todayKey: performanceSnapshot.todayKey,
      todayAnswered: performanceSnapshot.today.answeredQuestions,
      weekAnswered: performanceSnapshot.week.answeredQuestions,
      recentAttemptsCount: performanceSnapshot.recentAttempts.length,
      hasAnyData: performanceSnapshot.hasAnyData,
      goals: perfGoals,
    });
  }, [
    authStatus,
    perfGoals,
    perfLoading,
    performanceSnapshot,
    userProfile?.uid,
  ]);

  const refreshCloudPerformance = useCallback(
    async (uid: string) => {
      const requestEpoch = authSessionEpochRef.current;
      logPerfDiag('refreshCloudPerformance:start', 'info', {
        uid,
        requestEpoch,
        authCurrentUid: auth.currentUser?.uid || null,
      });
      setPerfLoading(true);
      try {
        const data = await loadCloudPerformanceData(uid);
        if (authSessionEpochRef.current !== requestEpoch || activeAuthUidRef.current !== uid) {
          logPerfDiag('refreshCloudPerformance:skippedEpochMismatch', 'warn', {
            uid,
            requestEpoch,
            currentEpoch: authSessionEpochRef.current,
            activeAuthUid: activeAuthUidRef.current,
          });
          return;
        }
        setPerfGoals(data.goals);
        setPerfRollupsByDate(data.rollupsByDate);
        setPerfRecentAttempts(data.recentAttempts);
        const pendingCount = getPendingOutboxAttempts(uid).length;
        setPerfPendingOutboxCount(pendingCount);
        logPerfDiag('refreshCloudPerformance:applied', 'ok', {
          uid,
          fromCache: data.fromCache,
          goals: data.goals,
          rollupDateKeys: Object.keys(data.rollupsByDate),
          recentAttemptsCount: data.recentAttempts.length,
          pendingOutboxCount: pendingCount,
        });
      } catch (err) {
        if (authSessionEpochRef.current === requestEpoch && activeAuthUidRef.current === uid) {
          console.error(err);
          const cached = readCachedCloudPerformance(uid);
          const fallback = combineCloudAndPendingPerformance({
            uid,
            cloudGoals: cached?.goals || DEFAULT_PERFORMANCE_GOALS,
            cloudRollups: cached?.rollupsByDate || {},
            cloudAttempts: cached?.recentAttempts || [],
          });
          setPerfRollupsByDate((prev) =>
            Object.keys(prev).length > 0 ? prev : fallback.rollupsByDate,
          );
          setPerfRecentAttempts((prev) => (prev.length > 0 ? prev : fallback.recentAttempts));
          setPerfPendingOutboxCount(getPendingOutboxAttempts(uid).length);
          logPerfDiag('refreshCloudPerformance:errorFallback', 'error', {
            uid,
            error: err instanceof Error ? err.message : String(err),
            fallbackRollupKeys: Object.keys(fallback.rollupsByDate),
            fallbackAttemptsCount: fallback.recentAttempts.length,
          });
          showToast(formatFirestoreUserError(err, 'تعذّر تحميل بيانات «أدائي» من السحابة حالياً.'));
        }
      } finally {
        if (authSessionEpochRef.current === requestEpoch) {
          setPerfLoading(false);
        }
      }
    },
    [showToast],
  );

  const trackPerfWrite = useCallback(<T,>(p: Promise<T>): Promise<T> => {
    pendingPerfWritesRef.current.add(p);
    return p.finally(() => {
      pendingPerfWritesRef.current.delete(p);
    });
  }, []);

  const recordCompletedAttempt = useCallback(
    (params: {
      attemptId: string | null;
      mode: PerformanceAttemptMode;
      subject: SubjectKey;
      questions: ShuffledQuestion[];
      answers: (number | null)[];
      startTimeMs: number;
      explicitDurationSeconds?: number;
    }) => {
      const attemptId = params.attemptId;
      if (!attemptId || recordedAttemptIdsRef.current.has(attemptId)) return;

      const profile = userProfileRef.current;
      const isAuthedActive =
        authStatusRef.current === 'authenticated' &&
        profile !== null &&
        profile.accountStatus === 'active';
      const uid = isAuthedActive ? profile.uid : 'guest';

      const record = buildAttemptRecord({
        uid,
        attemptId,
        mode: params.mode,
        subject: params.subject,
        questions: params.questions,
        userAnswers: params.answers,
        startTimeMs: params.startTimeMs,
        endTimeMs: Date.now(),
        explicitDurationSeconds: params.explicitDurationSeconds,
      });

      logPerfDiag('recordCompletedAttempt:captured', record ? 'info' : 'warn', {
        attemptId,
        mode: params.mode,
        subject: params.subject,
        authStatus: authStatusRef.current,
        profileUid: profile?.uid || null,
        accountStatus: profile?.accountStatus || null,
        authCurrentUid: auth.currentUser?.uid || null,
        isAuthedActive,
        uidUsed: uid,
        builtRecord: Boolean(record),
        dateKey: record?.dateKey || null,
        answeredQuestions: record?.answeredQuestions || 0,
        correctCount: record?.correctCount || 0,
      });

      if (!record) return;

      recordedAttemptIdsRef.current.add(attemptId);

      setPerfRollupsByDate((prev) => ({
        ...prev,
        [record.dateKey]: applyAttemptToRollup(prev[record.dateKey], record),
      }));
      setPerfRecentAttempts((prev) => [record, ...prev.filter((a) => a.attemptId !== record.attemptId)].slice(0, 100));

      if (isAuthedActive) {
        const requestEpoch = authSessionEpochRef.current;
        const writePromise = recordAttemptWithOfflineFallback(uid, record)
          .then((res) => {
            if (authSessionEpochRef.current !== requestEpoch || activeAuthUidRef.current !== uid) {
              return res;
            }
            if (res.synced) {
              persistSyncedAttemptToCache(uid, record);
            }
            setPerfPendingOutboxCount(getPendingOutboxAttempts(uid).length);
            if (!res.synced) {
              showToast('تم حفظ نتيجة الاختبار محلياً وستُزامَن مع «أدائي» فور عودة الاتصال.');
            }
            return res;
          })
          .catch((err) => {
            if (authSessionEpochRef.current === requestEpoch && activeAuthUidRef.current === uid) {
              recordedAttemptIdsRef.current.delete(attemptId);
              const remainingAttempts = perfRecentAttemptsRef.current.filter(
                (a) => a.attemptId !== record.attemptId,
              );
              setPerfRecentAttempts(remainingAttempts);
              setPerfRollupsByDate((prev) => {
                const reverted = removeAttemptFromRollup(
                  prev[record.dateKey],
                  record,
                  remainingAttempts,
                );
                const next = { ...prev };
                if (reverted) {
                  next[record.dateKey] = reverted;
                } else {
                  delete next[record.dateKey];
                }
                return next;
              });
              setPerfPendingOutboxCount(getPendingOutboxAttempts(uid).length);
              showToast(formatFirestoreUserError(err, 'تعذّر مزامنة نتيجة الاختبار مع السحابة حالياً.'));
            }
            throw err;
          });
        void trackPerfWrite(writePromise).catch(() => {});
      } else {
        saveGuestPerformanceAttempt(record);
      }
    },
    [showToast, trackPerfWrite],
  );

  const handleUpdatePerformanceGoals = useCallback(
    async (nextGoals: PerformanceGoals) => {
      const previousGoals = perfGoalsRef.current;
      setPerfGoals(nextGoals);
      const profile = userProfileRef.current;
      const isAuthedActive =
        authStatusRef.current === 'authenticated' &&
        profile !== null &&
        profile.accountStatus === 'active';

      if (isAuthedActive) {
        const requestEpoch = authSessionEpochRef.current;
        try {
          const res = await trackPerfWrite(
            savePerformanceGoalsWithOfflineFallback(profile.uid, nextGoals),
          );
          showToast(
            res.synced
              ? 'تم حفظ أهدافك الشخصية ومزامنتها سحابياً.'
              : 'تم حفظ أهدافك مؤقتاً وستُزامَن فور عودة الاتصال.',
          );
        } catch (err) {
          if (
            authSessionEpochRef.current === requestEpoch &&
            activeAuthUidRef.current === profile.uid
          ) {
            setPerfGoals(previousGoals);
            showToast(formatFirestoreUserError(err, 'تعذّر حفظ الأهداف السحابية حالياً.'));
          }
        }
      } else {
        saveGuestPerformanceGoals(nextGoals);
        showToast('تم تحديث أهدافك الشخصية.');
      }
    },
    [showToast, trackPerfWrite],
  );

  // Auto-flush offline pending attempts when connection returns
  useEffect(() => {
    const onOnline = () => {
      const profile = userProfileRef.current;
      if (authStatusRef.current !== 'authenticated' || !profile || profile.accountStatus !== 'active') {
        return;
      }
      const targetUid = profile.uid;
      const requestEpoch = authSessionEpochRef.current;
      void flushPendingPerformanceOutbox(targetUid)
        .then((res) => {
          if (authSessionEpochRef.current !== requestEpoch || activeAuthUidRef.current !== targetUid) {
            return;
          }
          setPerfPendingOutboxCount(getPendingOutboxAttempts(targetUid).length);
          if (res.flushedCount > 0) {
            void refreshCloudPerformance(targetUid);
          }
        })
        .catch(() => {});
    };
    window.addEventListener('online', onOnline);
    return () => window.removeEventListener('online', onOnline);
  }, [refreshCloudPerformance]);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, async (fbUser) => {
      authSessionEpochRef.current += 1;
      const myEpoch = authSessionEpochRef.current;
      const prevUid = activeAuthUidRef.current || userProfileRef.current?.uid || null;

      if (!fbUser) {
        logPerfDiag('auth:onAuthStateChangedNull', 'info', { prevUid, myEpoch });
        if (prevUid) {
          clearUserPerformanceCache(prevUid);
        }
        activeAuthUidRef.current = null;
        recordedAttemptIdsRef.current.clear();
        setFirebaseUser(null);
        setUserProfile(null);
        setPrivateIdentity(null);
        setUserRole('student');
        setAuthStatus('guest');
        setMigrationConflict(null);
        pendingCloudSnapshotRef.current = null;
        cloudProgressRef.current = null;
        hasCloudProgressDocRef.current = false;
        const guestPerf = loadGuestPerformanceState();
        setPerfGoals(guestPerf.goals);
        setPerfRollupsByDate(guestPerf.rollupsByDate);
        setPerfRecentAttempts(guestPerf.recentAttempts);
        setPerfPendingOutboxCount(0);
        setPerfLoading(false);
        return;
      }

      logPerfDiag('auth:onAuthStateChangedUser', 'info', {
        fbUserUid: fbUser.uid,
        emailVerified: fbUser.emailVerified,
        prevUid,
        myEpoch,
      });

      if (prevUid && prevUid !== fbUser.uid) {
        clearUserPerformanceCache(prevUid);
        recordedAttemptIdsRef.current.clear();
      }
      if (activeAuthUidRef.current !== fbUser.uid) {
        // Hydrate from UID-scoped cache/outbox if present for this exact UID; otherwise stay neutral while loading
        const cachedForUid = readCachedCloudPerformance(fbUser.uid);
        const preloaded = combineCloudAndPendingPerformance({
          uid: fbUser.uid,
          cloudGoals: cachedForUid?.goals || DEFAULT_PERFORMANCE_GOALS,
          cloudRollups: cachedForUid?.rollupsByDate || {},
          cloudAttempts: cachedForUid?.recentAttempts || [],
        });
        setPerfGoals(preloaded.goals);
        setPerfRollupsByDate(preloaded.rollupsByDate);
        setPerfRecentAttempts(preloaded.recentAttempts);
        setPerfPendingOutboxCount(getPendingOutboxAttempts(fbUser.uid).length);
      }
      activeAuthUidRef.current = fbUser.uid;
      setPerfLoading(true);
      setFirebaseUser(fbUser);

      try {
        const session = await loadUserSessionData(fbUser);
        if (authSessionEpochRef.current !== myEpoch) return;

        if (!session.exists || !session.profile) {
          logPerfDiag('auth:sessionNotExists', 'warn', {
            fbUserUid: fbUser.uid,
            isRestricted: Boolean(session.isRestricted),
          });
          if (session.isRestricted) {
            await signOutAndResetSession();
            if (authSessionEpochRef.current !== myEpoch) return;
            clearUserPerformanceCache(fbUser.uid);
            activeAuthUidRef.current = null;
            setFirebaseUser(null);
            setUserProfile(null);
            setPrivateIdentity(null);
            setUserRole('student');
            setAuthStatus('guest');
            setPerfLoading(false);
            showToast('هذا البريد الإلكتروني مقيّد حالياً من الإدارة ولا يمكن إعادة التسجيل به.');
            return;
          }
          setUserProfile(null);
          setPrivateIdentity(null);
          setUserRole(session.role);
          setAuthStatus('onboarding');
          setPerfLoading(false);
          return;
        }

        setUserProfile(session.profile);
        setPrivateIdentity(session.privateIdentity);
        setUserRole(session.role);
        setAuthStatus('authenticated');

        if (session.cloudSettings) {
          const mergedSettings: SiteSettings = {
            ...session.cloudSettings.globalSettings,
            ...session.cloudSettings.stageSettings,
          };
          setSiteSettings(mergedSettings);
          saveSiteSettings(mergedSettings);
          setQuranReciter(session.cloudSettings.quranReciter);
          savePreferredQuranReciter(session.cloudSettings.quranReciter);
          window.dispatchEvent(
            new CustomEvent('mraj3aty:quran-reciter-updated', { detail: session.cloudSettings.quranReciter }),
          );
          setAchievementSoundEnabled(session.cloudSettings.achievementSoundEnabled);
          persistAchievementSoundEnabled(session.cloudSettings.achievementSoundEnabled);
        }

        if (session.privateIdentity?.activeCurriculumSelection) {
          const normalizedSelection = createGeneralCurriculumSelection(
            session.privateIdentity.activeCurriculumSelection.verifiedAt,
          );
          saveCurriculumSelection(normalizedSelection);
          setCurriculumSelection(normalizedSelection);
        }

        const cloudSnap = await loadCloudLearningSnapshot(fbUser.uid);
        if (authSessionEpochRef.current !== myEpoch) return;

        const lastSyncedUid = getAuthSyncMeta()?.lastSyncedUid;
        const guestHasData = hasGuestLocalStudyData();
        const branch =
          guestHasData && lastSyncedUid !== fbUser.uid ? 'migrationConflict' : 'directCloudLoad';

        logPerfDiag('auth:sessionReady', 'ok', {
          fbUserUid: fbUser.uid,
          profileUid: session.profile.uid,
          accountStatus: session.profile.accountStatus,
          role: session.role,
          lastSyncedUid,
          guestHasData,
          branch,
        });

        if (branch === 'migrationConflict') {
          pendingCloudSnapshotRef.current = cloudSnap;
          setMigrationConflict({
            uid: fbUser.uid,
            localSavedQuestionsCount: getSavedQuestions().length,
            localSavedExamsCount: getSavedExams().length,
            localUnlockedCount: Object.keys(getUnlockedAchievements()).length,
            localDailyStreak: getDailyStorageState().streak || 0,
            localPerformanceAttemptsCount: getGuestPerformanceAttemptsCount(),
          });
          setPerfLoading(false);
        } else {
          applyCloudSnapshotToState(cloudSnap, fbUser.uid);
          await refreshCloudPerformance(fbUser.uid);
        }
      } catch (err) {
        if (authSessionEpochRef.current !== myEpoch) return;
        console.error(err);
        logPerfDiag('auth:sessionLoadError', 'error', {
          fbUserUid: fbUser.uid,
          error: err instanceof Error ? err.message : String(err),
        });
        showToast('تعذّر تحميل بيانات الحساب السحابي. يمكنك المتابعة مؤقتاً بوضع الضيف.');
        setAuthStatus('guest');
        setPerfLoading(false);
      }
    });

    return () => unsub();
  }, [applyCloudSnapshotToState, refreshCloudPerformance, showToast]);

  const unlockAchievementsBatch = useCallback(
    (badgeIds: string[]) => {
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
        pushProgressIfAuthenticated(dailyRef.current, metricsRef.current, next);
      }
    },
    [pushProgressIfAuthenticated],
  );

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
    examStartTimeMsRef.current = Date.now();
    activeExamAttemptIdRef.current = generateAttemptId('exam');
    navigateTo('exam-screen');
  };

  const finishExam = useCallback(() => {
    if (examQuestions.length === 0) return;
    const currentAttemptId = activeExamAttemptIdRef.current;
    activeExamAttemptIdRef.current = null;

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
    } else if (currentSubject === 'math') {
      if (passedSubjectExam) toUnlock.push('math_first_step');
      if (pct >= 80 && total >= 8) toUnlock.push('math_high_score');
      if (pct === 100 && total >= 10) toUnlock.push('math_master');
    }

    if (passedHardExam) toUnlock.push('gen_hard_conqueror');
    if (nextMetrics.totalCorrectAnswers >= 50) toUnlock.push('gen_answers_50');
    if (nextMetrics.totalCorrectAnswers >= 150) toUnlock.push('gen_answers_150');
    const populatedSubjects = (
      ['biology', 'kifayat', 'chemistry', 'english', 'critical_thinking', 'quran', 'digital_tech', 'math'] as SubjectKey[]
    ).filter((s) => LESSONS_DATA.some((l) => l.subject === s && l.questions.length > 0));
    if (
      populatedSubjects.length > 0 &&
      populatedSubjects.every((s) => (nextMetrics.examsCompleted[s] || 0) > 0)
    ) {
      toUnlock.push('gen_polymath');
    }
    unlockAchievementsBatch(toUnlock);
    pushProgressIfAuthenticated(dailyRef.current, nextMetrics, unlockedRef.current);

    recordCompletedAttempt({
      attemptId: currentAttemptId,
      mode: 'exam',
      subject: currentSubject,
      questions: examQuestions,
      answers: userAnswers,
      startTimeMs: examStartTimeMsRef.current,
    });

    navigateTo('results-screen');
  }, [currentSubject, examDifficulty, examQuestions, navigateTo, pushProgressIfAuthenticated, recordCompletedAttempt, unlockAchievementsBatch, userAnswers]);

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
      if (authStatus === 'authenticated' && userProfile && userProfile.accountStatus === 'active') {
        void removeSavedQuestionCloud(userProfile.uid, q.id).catch(() => {});
      }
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
        ...(q.media ? { media: q.media } : {}),
      };
      const next = [newItem, ...savedQuestions];
      setSavedQuestionsState(next);
      setSavedQuestions(next);
      if (authStatus === 'authenticated' && userProfile && userProfile.accountStatus === 'active') {
        void addSavedQuestionCloud(userProfile.uid, newItem).catch(() => {});
      }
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
    if (authStatus === 'authenticated' && userProfile && userProfile.accountStatus === 'active') {
      void addSavedExamCloud(userProfile.uid, summary).catch(() => {});
    }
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
    dailyRef.current = updated;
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
    pushProgressIfAuthenticated(updated, nextMetrics, unlockedRef.current);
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
    challengeStartTimeMsRef.current = Date.now();
    activeChallengeAttemptIdRef.current = generateAttemptId('chal');
    navigateTo('challenge-exam-screen');
  };

  const submitChallenge = useCallback(() => {
    if (challengeQuestions.length === 0) return;
    const currentAttemptId = activeChallengeAttemptIdRef.current;
    activeChallengeAttemptIdRef.current = null;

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
        math: 'math_challenge_legend',
      };
      const legendId = challengeLegendMap[challengeSubject];
      if (legendId) toUnlock.push(legendId);
    }
    if (nextMetrics.totalCorrectAnswers >= 50) toUnlock.push('gen_answers_50');
    if (nextMetrics.totalCorrectAnswers >= 150) toUnlock.push('gen_answers_150');
    unlockAchievementsBatch(toUnlock);
    pushProgressIfAuthenticated(dailyRef.current, nextMetrics, unlockedRef.current);

    recordCompletedAttempt({
      attemptId: currentAttemptId,
      mode: 'challenge',
      subject: challengeSubject,
      questions: challengeQuestions,
      answers: challengeAnswers,
      startTimeMs: challengeStartTimeMsRef.current,
      explicitDurationSeconds: challengeSecondsElapsed > 0 ? challengeSecondsElapsed : undefined,
    });

    navigateTo('challenge-results-screen');
  }, [challengeAnswers, challengeQuestions, challengeSecondsElapsed, challengeSubject, navigateTo, pushProgressIfAuthenticated, recordCompletedAttempt, unlockAchievementsBatch]);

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

  const handleSelectTermOne = useCallback(() => {
    const unified = createGeneralCurriculumSelection(curriculumSelection.verifiedAt);
    saveCurriculumSelection(unified);
    setCurriculumSelection(unified);
    navigateTo('subjects-screen');
  }, [curriculumSelection.verifiedAt, navigateTo]);

  const handleOpenCommunity = useCallback(() => {
    if (currentScreen !== 'community-screen' && currentScreen !== 'staff-screen') {
      setCommunityReturnScreen(currentScreen);
    }
    navigateTo('community-screen');
  }, [currentScreen, navigateTo]);

  const handleOpenStaffPortal = useCallback(() => {
    if (userRole === 'student') {
      showToast('هذه البوابة مخصصة لفريق الإشراف والإدارة فقط.');
      return;
    }
    if (currentScreen !== 'community-screen' && currentScreen !== 'staff-screen') {
      setCommunityReturnScreen(currentScreen);
    }
    navigateTo('staff-screen');
  }, [currentScreen, navigateTo, showToast, userRole]);

  const handleGoBack = () => {
    if (currentScreen === 'settings-screen') {
      navigateTo(settingsReturnScreen);
    } else if (currentScreen === 'community-screen' || currentScreen === 'staff-screen') {
      navigateTo(communityReturnScreen);
    } else if (currentScreen === 'exam-screen') {
      setPendingLeaveTarget('setup-screen');
      setBackConfirmOpen(true);
    } else if (currentScreen === 'challenge-exam-screen' || currentScreen === 'challenge-results-screen') {
      activeChallengeAttemptIdRef.current = null;
      navigateTo('challenge-setup-screen');
    } else if (currentScreen === 'results-screen') {
      navigateTo('setup-screen');
    } else if (ENABLE_GRADE_PORTAL && currentScreen === 'portal-terms-screen') {
      navigateTo('portal-grades-screen');
    } else if (ENABLE_GRADE_PORTAL && currentScreen === 'portal-grades-screen') {
      navigateTo('portal-device-screen');
    } else if (ENABLE_GRADE_PORTAL && currentScreen === 'portal-device-screen') {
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
    activeChallengeAttemptIdRef.current = null;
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
      const next: SiteSettings = { ...siteSettingsRef.current, ...patch };
      siteSettingsRef.current = next;
      setSiteSettings(next);
      saveSiteSettings(next);
      if (patch.defaultInstantFeedback !== undefined) setInstantFeedback(next.defaultInstantFeedback);
      if (patch.defaultDurationMinutes !== undefined) setDurationMinutes(next.defaultDurationMinutes);
      if (patch.defaultNoTimer !== undefined) setNoTimer(next.defaultNoTimer);
      if (patch.defaultQuestionCount !== undefined) setQuestionCount(next.defaultQuestionCount);
      if (authStatusRef.current === 'authenticated' && userProfileRef.current && userProfileRef.current.accountStatus === 'active') {
        void saveSettingsToCloud(
          userProfileRef.current.uid,
          next,
          quranReciterRef.current,
          achievementSoundRef.current,
        ).catch(() => {
          showToast('تعذّر مزامنة الإعدادات مع السحابة حالياً.');
        });
      }
    },
    [showToast],
  );

  const handleChangeQuranReciter = useCallback(
    (id: QuranReciterId) => {
      quranReciterRef.current = id;
      setQuranReciter(id);
      savePreferredQuranReciter(id);
      window.dispatchEvent(new CustomEvent('mraj3aty:quran-reciter-updated', { detail: id }));
      if (authStatusRef.current === 'authenticated' && userProfileRef.current && userProfileRef.current.accountStatus === 'active') {
        void saveSettingsToCloud(
          userProfileRef.current.uid,
          siteSettingsRef.current,
          id,
          achievementSoundRef.current,
        ).catch(() => {
          // non-fatal
        });
      }
      showToast(`تم اختيار القارئ ${getQuranReciterConfig(id).name} افتراضياً.`);
    },
    [showToast],
  );

  const handleToggleAchievementSound = useCallback(
    (enabled: boolean) => {
      achievementSoundRef.current = enabled;
      setAchievementSoundEnabled(enabled);
      persistAchievementSoundEnabled(enabled);
      if (authStatusRef.current === 'authenticated' && userProfileRef.current && userProfileRef.current.accountStatus === 'active') {
        void saveSettingsToCloud(
          userProfileRef.current.uid,
          siteSettingsRef.current,
          quranReciterRef.current,
          enabled,
        ).catch(() => {
          // non-fatal
        });
      }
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
    (rawPayload: SiteBackupPayload) => {
      const sanitized = sanitizeBackupPayload(rawPayload);
      if (!sanitized) {
        showToast('ملف النسخة الاحتياطية غير صالح أو تالف.');
        return;
      }

      const mergedSettings: SiteSettings = { ...DEFAULT_SITE_SETTINGS, ...(sanitized.settings || {}) };
      siteSettingsRef.current = mergedSettings;
      setSiteSettings(mergedSettings);
      saveSiteSettings(mergedSettings);

      const nextReciter: QuranReciterId = isQuranReciterId(sanitized.quranReciter) ? sanitized.quranReciter : 'luhaidan';
      quranReciterRef.current = nextReciter;
      setQuranReciter(nextReciter);
      savePreferredQuranReciter(nextReciter);
      window.dispatchEvent(new CustomEvent('mraj3aty:quran-reciter-updated', { detail: nextReciter }));

      const nextSound = sanitized.achievementSoundEnabled !== false;
      achievementSoundRef.current = nextSound;
      setAchievementSoundEnabled(nextSound);
      persistAchievementSoundEnabled(nextSound);

      if (authStatusRef.current === 'authenticated' && userProfileRef.current) {
        if (userProfileRef.current.accountStatus === 'active') {
          void saveSettingsToCloud(userProfileRef.current.uid, mergedSettings, nextReciter, nextSound).catch(() => {
            showToast('تعذّر مزامنة الإعدادات المستوردة مع السحابة.');
          });
        }
        showToast('تم استيراد تفضيلات المظهر والصوت لحسابك السحابي (تُحفظ النتائج والأوسمة في السحابة فقط).');
        return;
      }

      if (Array.isArray(sanitized.savedQuestions)) {
        setSavedQuestionsState(sanitized.savedQuestions);
        setSavedQuestions(sanitized.savedQuestions);
      }
      if (Array.isArray(sanitized.savedExams)) {
        setSavedExamsState(sanitized.savedExams);
        setSavedExams(sanitized.savedExams);
      }
      if (sanitized.dailyState && typeof sanitized.dailyState === 'object') {
        setDailyState(sanitized.dailyState);
        saveDailyStorageState(sanitized.dailyState);
      }
      if (sanitized.unlockedAchievements && typeof sanitized.unlockedAchievements === 'object') {
        unlockedRef.current = sanitized.unlockedAchievements;
        setUnlockedAchievements(sanitized.unlockedAchievements);
        saveUnlockedAchievements(sanitized.unlockedAchievements);
      }
      if (Array.isArray(sanitized.glossarySaved)) {
        setGlossarySavedState(sanitized.glossarySaved);
        saveGlossaryTerms(sanitized.glossarySaved);
      }
      if (Array.isArray(sanitized.glossaryMastered)) {
        setGlossaryMasteredState(sanitized.glossaryMastered);
        saveMasteredGlossaryTerms(sanitized.glossaryMastered);
      }
      if (sanitized.achievementMetrics && typeof sanitized.achievementMetrics === 'object') {
        const reconciledMetrics: AchievementMetrics = {
          ...sanitized.achievementMetrics,
          glossaryMasteredCount: Math.max(
            Number(sanitized.achievementMetrics.glossaryMasteredCount) || 0,
            Array.isArray(sanitized.glossaryMastered) ? sanitized.glossaryMastered.length : 0,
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
    const prevQ = savedQuestions;
    const prevE = savedExams;
    setSavedQuestionsState([]);
    setSavedQuestions([]);
    setSavedExamsState([]);
    setSavedExams([]);
    if (authStatusRef.current === 'authenticated' && userProfileRef.current && userProfileRef.current.accountStatus === 'active') {
      const uid = userProfileRef.current.uid;
      void clearSavedQuestionsCloud(uid, prevQ).catch(() => {});
      void clearSavedExamsCloud(uid, prevE).catch(() => {});
    }
    showToast('تم مسح الأسئلة والاختبارات المحفوظة.');
  }, [savedExams, savedQuestions, showToast]);

  const handleResetAllData = useCallback(() => {
    const prevQ = savedQuestions;
    const prevE = savedExams;
    const emptyMetrics: AchievementMetrics = {
      examsCompleted: {
        biology: 0,
        kifayat: 0,
        chemistry: 0,
        english: 0,
        critical_thinking: 0,
        quran: 0,
        digital_tech: 0,
        math: 0,
      },
      challengesCompleted: {
        biology: 0,
        kifayat: 0,
        chemistry: 0,
        english: 0,
        critical_thinking: 0,
        quran: 0,
        digital_tech: 0,
        math: 0,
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
    setGlossarySavedState([]);
    saveGlossaryTerms([]);
    setGlossaryMasteredState([]);
    saveMasteredGlossaryTerms([]);
    clearAssistantHistory();
    setAssistantContextQuestion(null);
    siteSettingsRef.current = DEFAULT_SITE_SETTINGS;
    setSiteSettings(DEFAULT_SITE_SETTINGS);
    saveSiteSettings(DEFAULT_SITE_SETTINGS);
    quranReciterRef.current = 'luhaidan';
    setQuranReciter('luhaidan');
    savePreferredQuranReciter('luhaidan');
    window.dispatchEvent(new CustomEvent('mraj3aty:quran-reciter-updated', { detail: 'luhaidan' }));
    achievementSoundRef.current = true;
    setAchievementSoundEnabled(true);
    persistAchievementSoundEnabled(true);

    if (authStatusRef.current === 'authenticated' && userProfileRef.current && userProfileRef.current.accountStatus === 'active') {
      const uid = userProfileRef.current.uid;
      void clearSavedQuestionsCloud(uid, prevQ).catch(() => {});
      void clearSavedExamsCloud(uid, prevE).catch(() => {});
      void saveGlossaryToCloud(uid, [], []).catch(() => {});
      void saveSettingsToCloud(uid, DEFAULT_SITE_SETTINGS, 'luhaidan', true).catch(() => {});
      pushProgressIfAuthenticated(emptyDaily, emptyMetrics, {});
      void clearCloudPerformanceData(uid).catch(() => {});
    }
    clearGuestPerformanceData();
    setPerfGoals(DEFAULT_PERFORMANCE_GOALS);
    setPerfRollupsByDate({});
    setPerfRecentAttempts([]);
    setPerfPendingOutboxCount(0);

    showToast('تم تصفير كافة السجلات وإعادة ضبط الإعدادات للوضع الافتراضي.');
  }, [pushProgressIfAuthenticated, savedExams, savedQuestions, showToast]);

  const clearLocalSessionStudyState = useCallback(() => {
    const emptyMetrics: AchievementMetrics = {
      examsCompleted: {
        biology: 0,
        kifayat: 0,
        chemistry: 0,
        english: 0,
        critical_thinking: 0,
        quran: 0,
        digital_tech: 0,
        math: 0,
      },
      challengesCompleted: {
        biology: 0,
        kifayat: 0,
        chemistry: 0,
        english: 0,
        critical_thinking: 0,
        quran: 0,
        digital_tech: 0,
        math: 0,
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
    authSessionEpochRef.current += 1;
    const prevUid = activeAuthUidRef.current || userProfileRef.current?.uid;
    clearUserPerformanceCache(prevUid);
    activeAuthUidRef.current = null;
    setFirebaseUser(null);
    setUserProfile(null);
    setPrivateIdentity(null);
    setUserRole('student');
    setAuthStatus('guest');
    clearGuestLocalStudyData();
    setSavedQuestionsState([]);
    setSavedExamsState([]);
    setDailyState(emptyDaily);
    setDailySelectedOption(null);
    unlockedRef.current = {};
    setUnlockedAchievements({});
    metricsRef.current = emptyMetrics;
    setAchievementMetrics(emptyMetrics);
    setUnlockQueue([]);
    setGlossarySavedState([]);
    setGlossaryMasteredState([]);
    setPerfGoals(DEFAULT_PERFORMANCE_GOALS);
    setPerfRollupsByDate({});
    setPerfRecentAttempts([]);
    setPerfPendingOutboxCount(0);
    setPerfLoading(false);
    recordedAttemptIdsRef.current.clear();
    activeExamAttemptIdRef.current = null;
    activeChallengeAttemptIdRef.current = null;
    pendingCloudSnapshotRef.current = null;
    cloudProgressRef.current = null;
    hasCloudProgressDocRef.current = false;
  }, []);

  const handleSignInGoogle = useCallback(async () => {
    setAuthBusy(true);
    try {
      await signInWithGoogle();
      setAccountModalOpen(false);
    } catch (err) {
      showToast(formatFirestoreUserError(err, 'تعذّر تسجيل الدخول عبر Google.'));
    } finally {
      setAuthBusy(false);
    }
  }, [showToast]);

  const handleSignOut = useCallback(async () => {
    setAuthBusy(true);
    try {
      const signingOutUid =
        activeAuthUidRef.current || userProfileRef.current?.uid || auth.currentUser?.uid || null;
      const pendingInFlight = Array.from(pendingPerfWritesRef.current);
      logPerfDiag('signOut:start', 'info', {
        signingOutUid,
        pendingInFlightCount: pendingInFlight.length,
        pendingOutboxBeforeFlush: signingOutUid ? getPendingOutboxAttempts(signingOutUid).length : 0,
      });

      if (pendingInFlight.length > 0) {
        await Promise.race([
          Promise.allSettled(pendingInFlight),
          new Promise<void>((resolve) => window.setTimeout(resolve, 6000)),
        ]);
      }

      if (signingOutUid && typeof navigator !== 'undefined' && navigator.onLine) {
        await flushPendingPerformanceOutbox(signingOutUid).catch(() => ({ flushedCount: 0 }));
      }

      logPerfDiag('signOut:flushedPending', 'ok', {
        signingOutUid,
        pendingOutboxAfterFlush: signingOutUid ? getPendingOutboxAttempts(signingOutUid).length : 0,
      });

      clearLocalSessionStudyState();
      await signOutAndResetSession();
      resetStageWorkspace();
      setAccountModalOpen(false);
      if (currentScreen === 'staff-screen') {
        navigateTo(ENABLE_GRADE_PORTAL ? 'portal-welcome-screen' : 'subjects-screen');
      }
      showToast('تم تسجيل الخروج بنجاح وتأمين الجلسة.');
    } catch (err) {
      logPerfDiag('signOut:error', 'error', {
        error: err instanceof Error ? err.message : String(err),
      });
      showToast(formatFirestoreUserError(err, 'تعذّر تسجيل الخروج حالياً.'));
    } finally {
      setAuthBusy(false);
    }
  }, [clearLocalSessionStudyState, currentScreen, navigateTo, resetStageWorkspace, showToast]);

  const handleCompleteOnboarding = useCallback(
    async ({ username, displayName }: { username: string; displayName: string }) => {
      if (!firebaseUser) return;
      setAuthBusy(true);
      try {
        const session = await createAccountAtomic({
          firebaseUser,
          username,
          displayName,
          curriculumSelection,
          initialSettings: siteSettingsRef.current,
          initialReciter: quranReciterRef.current,
          initialAchievementSound: achievementSoundRef.current,
        });

        setUserProfile(session.profile);
        setPrivateIdentity(session.privateIdentity);
        setUserRole(session.role);
        setAuthStatus('authenticated');

        const uid = firebaseUser.uid;
        const emptySnapshot: CloudLearningSnapshot = {
          progressExists: false,
          progress: createEmptyCloudProgress(uid),
          glossarySaved: [],
          glossaryMastered: [],
          savedQuestions: [],
          savedExams: [],
        };

        if (hasGuestLocalStudyData()) {
          pendingCloudSnapshotRef.current = emptySnapshot;
          setMigrationConflict({
            uid,
            localSavedQuestionsCount: getSavedQuestions().length,
            localSavedExamsCount: getSavedExams().length,
            localUnlockedCount: Object.keys(getUnlockedAchievements()).length,
            localDailyStreak: getDailyStorageState().streak || 0,
            localPerformanceAttemptsCount: getGuestPerformanceAttemptsCount(),
          });
        } else {
          applyCloudSnapshotToState(emptySnapshot, uid);
          void refreshCloudPerformance(uid);
        }

        showToast(`أهلاً بك ${session.profile?.displayName || ''} في مراجعاتي!`);
      } finally {
        setAuthBusy(false);
      }
    },
    [applyCloudSnapshotToState, curriculumSelection, firebaseUser, refreshCloudPerformance, showToast],
  );

  const handleMergeGuestIntoCloud = useCallback(async () => {
    if (!userProfileRef.current || !pendingCloudSnapshotRef.current) return;
    setMigrationBusy(true);
    try {
      const uid = userProfileRef.current.uid;
      await mergeGuestPerformanceIntoCloud(uid);
      const merged = await mergeGuestDataIntoCloud({
        uid,
        cloud: pendingCloudSnapshotRef.current,
        guestSavedQuestions: getSavedQuestions(),
        guestSavedExams: getSavedExams(),
        guestDaily: getDailyStorageState(),
        guestMetrics: getAchievementMetrics(),
        guestUnlocked: getUnlockedAchievements(),
        guestGlossarySaved: getSavedGlossaryTerms(),
        guestGlossaryMastered: getMasteredGlossaryTerms(),
      });
      pendingCloudSnapshotRef.current = null;
      applyCloudSnapshotToState(merged, uid);
      await refreshCloudPerformance(uid);
      setMigrationConflict(null);
      showToast('تم دمج محفوظاتك وإنجازاتك المحلية مع حسابك السحابي بنجاح!');
    } catch (err) {
      showToast(formatFirestoreUserError(err, 'تعذّر دمج البيانات المحلية مع السحابة.'));
    } finally {
      setMigrationBusy(false);
    }
  }, [applyCloudSnapshotToState, refreshCloudPerformance, showToast]);

  const handleUseCloudOnly = useCallback(async () => {
    if (!userProfileRef.current) return;
    const uid = userProfileRef.current.uid;
    clearGuestPerformanceData();
    const snap =
      pendingCloudSnapshotRef.current || {
        progressExists: false,
        progress: createEmptyCloudProgress(uid),
        glossarySaved: [],
        glossaryMastered: [],
        savedQuestions: [],
        savedExams: [],
      };
    pendingCloudSnapshotRef.current = null;
    applyCloudSnapshotToState(snap, uid);
    await refreshCloudPerformance(uid);
    setMigrationConflict(null);
    showToast('تم اعتماد بيانات حسابك السحابي بنجاح.');
  }, [applyCloudSnapshotToState, refreshCloudPerformance, showToast]);

  const handleUpdateDisplayName = useCallback(
    async (newName: string) => {
      if (!userProfileRef.current) return;
      const updated = await updateAccountProfile({
        uid: userProfileRef.current.uid,
        currentProfile: userProfileRef.current,
        displayName: newName,
      });
      setUserProfile(updated);
      showToast('تم تحديث الاسم الظاهر في حسابك.');
    },
    [showToast],
  );

  const handleChangeUsername = useCallback(
    async (newUsername: string) => {
      if (!userProfileRef.current) return;
      const updated = await changeUsernameAtomic({
        uid: userProfileRef.current.uid,
        currentProfile: userProfileRef.current,
        newUsername,
      });
      setUserProfile(updated);
      showToast('تم تغيير اسم المستخدم بنجاح.');
    },
    [showToast],
  );

  const handleDeleteAccount = useCallback(async () => {
    const normalized = userProfileRef.current?.normalizedUsername ?? null;
    await deleteAccountSafely(normalized);
    clearLocalSessionStudyState();
    resetStageWorkspace();
    setUserProfile(null);
    setPrivateIdentity(null);
    setUserRole('student');
    setAuthStatus('guest');
    setAccountModalOpen(false);
    if (currentScreen === 'staff-screen') {
      navigateTo(ENABLE_GRADE_PORTAL ? 'portal-welcome-screen' : 'subjects-screen');
    }
    showToast('تم حذف حسابك وجميع بياناته السحابية نهائياً.');
  }, [clearLocalSessionStudyState, currentScreen, navigateTo, resetStageWorkspace, showToast]);

  useButtonRippleEffect(siteSettings.reducedMotion);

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
          isAuthenticated={authStatus === 'authenticated'}
          accountDisplayLabel={userProfile?.displayName || null}
          userRole={userRole}
          onOpenAccountModal={() => setAccountModalOpen(true)}
          onOpenCommunity={handleOpenCommunity}
          onOpenStaffPortal={handleOpenStaffPortal}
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
          <AnimatePresence>
            {toastMessage && (
              <motion.div
                key="toast-banner"
                initial={
                  ENABLE_EXPERIMENTAL_MOTION && !siteSettings.reducedMotion
                    ? { opacity: 0, y: -10, scale: 0.985 }
                    : false
                }
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={
                  ENABLE_EXPERIMENTAL_MOTION && !siteSettings.reducedMotion
                    ? { opacity: 0, y: -8, scale: 0.985 }
                    : undefined
                }
                transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
                className="rounded-2xl bg-amber-50 dark:bg-amber-950/70 border border-amber-200 dark:border-amber-800 px-4 py-3 text-sm font-bold text-amber-900 dark:text-amber-200 shadow-xs no-print"
              >
                {toastMessage}
              </motion.div>
            )}
          </AnimatePresence>

          <AnimatePresence mode="wait" initial={false}>
            <motion.div
              key={currentScreen}
              initial={
                ENABLE_EXPERIMENTAL_MOTION && !siteSettings.reducedMotion
                  ? { opacity: 0, y: 12, scale: 0.994 }
                  : false
              }
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={
                ENABLE_EXPERIMENTAL_MOTION && !siteSettings.reducedMotion
                  ? { opacity: 0, y: -8, scale: 0.996 }
                  : undefined
              }
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="space-y-6"
            >

        {ENABLE_GRADE_PORTAL && currentScreen === 'portal-welcome-screen' && (
          <PortalWelcomeScreen
            isAuthenticated={authStatus === 'authenticated'}
            onSignIn={() => setAccountModalOpen(true)}
            onStart={() => navigateTo('portal-device-screen')}
          />
        )}

        {ENABLE_GRADE_PORTAL && currentScreen === 'portal-device-screen' && (
          <PortalDeviceScreen
            onSelectTablet={() => navigateTo('portal-grades-screen')}
            onBackToWelcome={() => navigateTo('portal-welcome-screen')}
          />
        )}

        {ENABLE_GRADE_PORTAL && currentScreen === 'portal-grades-screen' && (
          <PortalGradesScreen
            onSelectFirstSecondary={() => navigateTo('portal-terms-screen')}
            onBackToWelcome={() => navigateTo('portal-device-screen')}
          />
        )}

        {ENABLE_GRADE_PORTAL && currentScreen === 'portal-terms-screen' && (
          <PortalTermsScreen
            onSelectTermOne={handleSelectTermOne}
            onBackToGrades={() => navigateTo('portal-grades-screen')}
          />
        )}

        {currentScreen === 'subjects-screen' && (
          <SubjectsHub
            dailyStreak={dailyState.streak || 0}
            dailySolvedToday={dailySolvedToday}
            achievementsUnlockedCount={Object.keys(unlockedAchievements).length}
            achievementsTotalCount={ACHIEVEMENTS_CATALOG.length}
            selectedCurriculum={selectedCurriculum}
            performanceSnapshot={performanceSnapshot}
            performanceLoading={perfLoading || authStatus === 'loading'}
            onOpenAssistant={() => {
              setAssistantContextQuestion(null);
              setAssistantOpen(true);
            }}
            onOpenDailyModal={() => setDailyModalOpen(true)}
            onOpenChallengeHub={() => navigateTo('challenge-setup-screen')}
            onOpenAchievements={() => navigateTo('achievements-screen')}
            onOpenPerformance={() => navigateTo('performance-screen')}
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
            requireAnswerConfirmation={siteSettings.requireAnswerConfirmation}
            onSelectOption={(idx) => {
              if (siteSettings.requireAnswerConfirmation) {
                setPendingSelection(idx);
                return;
              }
              setPendingSelection(null);
              setUserAnswers((prev) => {
                const next = [...prev];
                next[currentQuestionIndex] = idx;
                return next;
              });
            }}
            onConfirmAnswer={handleConfirmExamAnswer}
            onUseFiftyFifty={handleUseFiftyFifty}
            onToggleBookmark={handleToggleBookmark}
            onNavigateQuestion={(delta) => {
              if (siteSettings.requireAnswerConfirmation && delta > 0 && userAnswers[currentQuestionIndex] === null) {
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
              if (siteSettings.requireAnswerConfirmation) {
                const firstUnanswered = userAnswers.findIndex((a) => a === null);
                if (firstUnanswered !== -1 && idx > firstUnanswered) {
                  showToast('يرجى حل وتأكيد إجابة السؤال الحالي أولاً قبل الانتقال لأسئلة تالية.');
                  return;
                }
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
                ...(q.media ? { media: q.media } : {}),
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
            onSaveExam={handleSaveExamResult}
            onNewExam={() => navigateTo('setup-screen')}
            onGoToSubjectsHub={() => navigateTo('subjects-screen')}
          />
        )}

        {currentScreen === 'saved-screen' && (
          <SavedQuestionsScreen
            savedQuestions={savedQuestions}
            onRemoveQuestion={(idx) => {
              const target = savedQuestions[idx];
              const next = savedQuestions.filter((_, i) => i !== idx);
              setSavedQuestionsState(next);
              setSavedQuestions(next);
              if (target && authStatusRef.current === 'authenticated' && userProfileRef.current && userProfileRef.current.accountStatus === 'active') {
                void removeSavedQuestionCloud(userProfileRef.current.uid, target.id).catch(() => {
                  showToast('تعذّر مزامنة الحذف مع السحابة حالياً.');
                });
              }
            }}
            onClearAll={() => {
              const prevQ = savedQuestions;
              setSavedQuestionsState([]);
              setSavedQuestions([]);
              if (authStatusRef.current === 'authenticated' && userProfileRef.current && userProfileRef.current.accountStatus === 'active') {
                void clearSavedQuestionsCloud(userProfileRef.current.uid, prevQ).catch(() => {});
              }
            }}
          />
        )}

        {currentScreen === 'saved-exams-screen' && (
          <SavedExamsScreen
            savedExams={savedExams}
            onRemoveExam={(idx) => {
              const target = savedExams[idx];
              const next = savedExams.filter((_, i) => i !== idx);
              setSavedExamsState(next);
              setSavedExams(next);
              if (target && authStatusRef.current === 'authenticated' && userProfileRef.current && userProfileRef.current.accountStatus === 'active') {
                void removeSavedExamCloud(userProfileRef.current.uid, target.id).catch(() => {
                  showToast('تعذّر مزامنة الحذف مع السحابة حالياً.');
                });
              }
            }}
            onClearAll={() => {
              const prevE = savedExams;
              setSavedExamsState([]);
              setSavedExams([]);
              if (authStatusRef.current === 'authenticated' && userProfileRef.current && userProfileRef.current.accountStatus === 'active') {
                void clearSavedExamsCloud(userProfileRef.current.uid, prevE).catch(() => {});
              }
            }}
          />
        )}

        {currentScreen === 'glossary-screen' && (
          <GlossaryScreen
            externalSavedKeys={glossarySavedState}
            externalMasteredKeys={glossaryMasteredState}
            onGlossaryChange={(savedKeys, masteredKeys) => {
              setGlossarySavedState(savedKeys);
              setGlossaryMasteredState(masteredKeys);
              if (authStatusRef.current === 'authenticated' && userProfileRef.current && userProfileRef.current.accountStatus === 'active') {
                void saveGlossaryToCloud(userProfileRef.current.uid, savedKeys, masteredKeys).catch(() => {
                  // non-fatal
                });
              }
            }}
            onMasteredCountChange={(count) => {
              const nextMetrics: AchievementMetrics = {
                ...metricsRef.current,
                glossaryMasteredCount: count,
              };
              metricsRef.current = nextMetrics;
              setAchievementMetrics(nextMetrics);
              saveAchievementMetrics(nextMetrics);
              const willUnlock = count >= 10 && !unlockedRef.current['gen_glossary_10'];
              if (count >= 10) {
                unlockAchievementsBatch(['gen_glossary_10']);
              }
              if (!willUnlock) {
                pushProgressIfAuthenticated(dailyRef.current, nextMetrics, unlockedRef.current);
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
            requireAnswerConfirmation={siteSettings.requireAnswerConfirmation}
            onSelectPendingOption={(idx) => {
              if (siteSettings.requireAnswerConfirmation) {
                setChallengePendingOption(idx);
                return;
              }
              setChallengePendingOption(null);
              setChallengeAnswers((prev) => {
                const next = [...prev];
                next[challengeIndex] = idx;
                return next;
              });
              setChallengeLocked((prev) => {
                const next = [...prev];
                next[challengeIndex] = true;
                return next;
              });
            }}
            onConfirmAnswer={handleConfirmChallengeAnswer}
            onNavigate={(delta) => {
              if (siteSettings.requireAnswerConfirmation && delta > 0 && !challengeLocked[challengeIndex]) {
                showToast('يرجى حل واعتماد إجابة السؤال الحالي أولاً قبل الانتقال للسؤال التالي.');
                return;
              }
              const nextIdx = Math.max(0, Math.min(challengeQuestions.length - 1, challengeIndex + delta));
              setChallengeIndex(nextIdx);
              setChallengePendingOption(null);
            }}
            onJumpTo={(idx) => {
              if (siteSettings.requireAnswerConfirmation) {
                const firstUnanswered = challengeLocked.findIndex((locked) => !locked);
                if (firstUnanswered !== -1 && idx > firstUnanswered) {
                  showToast('يرجى حل واعتماد إجابة السؤال الحالي أولاً قبل الانتقال لأسئلة تالية.');
                  return;
                }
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

        {currentScreen === 'performance-screen' && (
          <PerformanceDashboard
            snapshot={performanceSnapshot}
            isAuthenticated={authStatus === 'authenticated'}
            pendingOutboxCount={perfPendingOutboxCount}
            loading={perfLoading || authStatus === 'loading'}
            legacySavedExamsCount={savedExams.length}
            onRefresh={() => {
              if (userProfile?.uid) {
                void refreshCloudPerformance(userProfile.uid);
              }
            }}
            onUpdateGoals={handleUpdatePerformanceGoals}
            onGoToSubjectsHub={() => navigateTo('subjects-screen')}
          />
        )}

        {currentScreen === 'settings-screen' && (
          <SettingsScreen
            scope={settingsScope}
            settings={siteSettings}
            isAuthenticated={authStatus === 'authenticated'}
            userProfile={userProfile}
            onOpenAccountModal={() => setAccountModalOpen(true)}
            quranReciter={quranReciter}
            achievementSoundEnabled={achievementSoundEnabled}
            statsSummary={{
              savedQuestionsCount: savedQuestions.length,
              savedExamsCount: savedExams.length,
              unlockedAchievementsCount: Object.keys(unlockedAchievements).length,
              totalAchievementsCount: ACHIEVEMENTS_CATALOG.length,
              dailyStreak: dailyState.streak || 0,
              masteredTermsCount: glossaryMasteredState.length,
              assistantMessagesCount: getSavedAssistantMessages().length,
            }}
            onUpdateSettings={handleUpdateSettings}
            onChangeQuranReciter={handleChangeQuranReciter}
            onToggleAchievementSound={handleToggleAchievementSound}
            onExportBackup={handleExportBackup}
            onImportBackup={handleImportBackup}
            onClearAssistantHistory={handleClearAssistantHistory}
            onClearSavedCollections={handleClearSavedCollections}
            onResetAllData={handleResetAllData}
          />
        )}

        {currentScreen === 'community-screen' && (
          <CommunityHubScreen
            isAuthenticated={authStatus === 'authenticated'}
            profile={userProfile}
            role={userRole}
            onOpenSignIn={() => setAccountModalOpen(true)}
            onShowToast={showToast}
          />
        )}

        {currentScreen === 'staff-screen' && userRole !== 'student' && userProfile?.accountStatus === 'active' && (
          <StaffPortalScreen
            profile={userProfile}
            role={userRole}
            onShowToast={showToast}
          />
        )}
            </motion.div>
          </AnimatePresence>
      </main>

      <Footer />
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
          activeExamAttemptIdRef.current = null;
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
          activeExamAttemptIdRef.current = null;
          activeChallengeAttemptIdRef.current = null;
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

      <AccountModal
        open={accountModalOpen}
        isAuthenticated={authStatus === 'authenticated'}
        profile={userProfile}
        privateIdentity={privateIdentity}
        role={userRole}
        authBusy={authBusy}
        onClose={() => setAccountModalOpen(false)}
        onSignInGoogle={handleSignInGoogle}
        onSignOut={handleSignOut}
        onUpdateDisplayName={handleUpdateDisplayName}
        onChangeUsername={handleChangeUsername}
        onDeleteAccount={handleDeleteAccount}
        onOpenCommunity={handleOpenCommunity}
        onOpenStaffPortal={handleOpenStaffPortal}
      />

      <OnboardingUsernameModal
        open={authStatus === 'onboarding'}
        email={firebaseUser?.email ?? null}
        defaultDisplayName={firebaseUser?.displayName || 'طالب مراجعاتي'}
        busy={authBusy}
        onSubmit={handleCompleteOnboarding}
        onCancelSignOut={handleSignOut}
      />

      <GuestMigrationModal
        conflict={migrationConflict}
        busy={migrationBusy}
        onMergeLocalIntoCloud={handleMergeGuestIntoCloud}
        onUseCloudOnly={handleUseCloudOnly}
      />
      </div>
      <Analytics />
      <SpeedInsights />
    </MotionConfig>
  );
}
