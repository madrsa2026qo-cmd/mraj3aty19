export type SubjectKey =
  | 'biology'
  | 'kifayat'
  | 'chemistry'
  | 'english'
  | 'critical_thinking'
  | 'quran'
  | 'digital_tech'
  | 'math';
export type PeriodKey = 'period1' | 'period2' | 'custom' | 'final' | 'comprehensive';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type ExamDifficultyChoice = DifficultyLevel | 'random';
export type ChallengeDifficultyChoice = DifficultyLevel | 'mixed';
export type ChallengePeriodKey = 'period1' | 'period2' | 'final' | 'full';
export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'legendary';

export type ScreenId =
  | 'portal-welcome-screen'
  | 'portal-device-screen'
  | 'portal-grades-screen'
  | 'portal-terms-screen'
  | 'subjects-screen'
  | 'setup-screen'
  | 'exam-screen'
  | 'results-screen'
  | 'saved-screen'
  | 'saved-exams-screen'
  | 'glossary-screen'
  | 'challenge-setup-screen'
  | 'challenge-exam-screen'
  | 'challenge-results-screen'
  | 'achievements-screen'
  | 'performance-screen'
  | 'settings-screen'
  | 'community-screen'
  | 'staff-screen';

export interface QuestionSourceMeta {
  pdfPage?: number;
  lesson?: string;
  period?: string;
  difficulty?: DifficultyLevel;
  blueCircleFocus?: string;
  pdfFile?: string;
  figureRef?: string;
}

export type QuestionMediaKind =
  | 'diagram'
  | 'geometry'
  | 'graph'
  | 'chart'
  | 'photo'
  | 'chemical'
  | 'table'
  | 'illustration';

export type QuestionMediaRenderMode = 'raster' | 'verified_svg';

export interface QuestionMediaBoundingBox {
  x: number;
  y: number;
  width: number;
  height: number;
  unit: 'px' | 'pt' | 'norm';
}

export interface QuestionMediaSourceRef {
  pdfPath?: string;
  pdfPage?: number;
  figureIndex?: number;
  figureLabel?: string;
  cropMode?: 'auto' | 'explicit' | 'manual';
  needsManualCrop?: boolean;
  cropConfidence?: 'high' | 'medium' | 'low';
  originalImageUrl?: string;
  boundingBox?: QuestionMediaBoundingBox;
  extractionHash?: string;
  extractedAt?: string;
}

export interface QuestionMediaVerification {
  verified: boolean;
  verifiedBy?: string;
  verifiedAt?: string;
  checkedFeatures?: string[];
  fallbackToOriginal: boolean;
  notes?: string;
}

export interface QuestionMedia {
  id: string;
  questionId?: string;
  kind: QuestionMediaKind;
  renderMode: QuestionMediaRenderMode;
  src: string;
  originalSrc: string;
  alt: string;
  caption?: string;
  width?: number;
  height?: number;
  aspectRatio?: number;
  zoomable?: boolean;
  source?: QuestionMediaSourceRef;
  verification?: QuestionMediaVerification;
}

export interface RawQuestion {
  id?: string;
  q: string;
  options: string[];
  answer: number;
  difficulty?: DifficultyLevel;
  hint: string;
  explanation: string;
  trap?: string;
  sourceMeta?: QuestionSourceMeta;
  media?: QuestionMedia;
}

export interface NormalizedQuestion extends RawQuestion {
  id: string;
  subject: SubjectKey;
  period: 'period1' | 'period2' | 'final' | 'comprehensive';
  lessonId: string;
  lessonTitle: string;
  lessonNumber?: number;
  difficulty: DifficultyLevel;
}

export interface ShuffledQuestion extends NormalizedQuestion {
  shuffledOptions: string[];
  shuffledAnswerIndex: number;
}

export interface RawLessonData {
  id: string;
  subject: SubjectKey;
  period: 'period1' | 'period2' | 'final' | 'comprehensive';
  lessonNumber?: number;
  title: string;
  questions: RawQuestion[];
}

export interface LessonData {
  id: string;
  subject: SubjectKey;
  period: 'period1' | 'period2' | 'final' | 'comprehensive';
  lessonNumber?: number;
  title: string;
  questions: NormalizedQuestion[];
}

export interface SavedQuestionItem {
  id: string;
  subject: SubjectKey;
  subjectName: string;
  lessonTitle: string;
  q: string;
  correctOption: string;
  explanation: string;
  media?: QuestionMedia;
}

export interface SavedExamSummary {
  id: string;
  date: string;
  subject: SubjectKey;
  subjectName: string;
  correct: number;
  total: number;
  percentage: number;
}

export interface DailyState {
  streak: number;
  lastAnsweredDate: string | null;
  todayAnswer: number | null;
  todayQuestionId: string | null;
  todayPeriod: 'period1' | 'period2' | 'custom';
}

export interface AchievementMetrics {
  examsCompleted: Record<SubjectKey, number>;
  challengesCompleted: Record<SubjectKey, number>;
  totalCorrectAnswers: number;
  totalQuestionsAnswered: number;
  hardExamsPassedCount: number;
  glossaryMasteredCount: number;
}

export interface AchievementItem {
  id: string;
  subject: SubjectKey | 'general';
  tier: AchievementTier;
  icon: string;
  title: string;
  desc: string;
  points: number;
}

export interface GlossaryTerm {
  subject: SubjectKey;
  unit: string;
  lesson: string;
  ar: string;
  en: string;
  def: string;
}

export interface SubjectMeta {
  name: string;
  badge: string;
  hasFinalPeriod: boolean;
  twoModeOnly?: boolean;
  continuousAssessment?: boolean;
  customRangeMode?: 'checkbox' | 'lesson_range';
  p1Range: string;
  p1Sub: string;
  p2Range: string;
  p2Sub: string;
  finalAvailable: boolean;
  finalBadge: string;
  finalSub: string;
  comprehensiveRange?: string;
  comprehensiveSub?: string;
  accent: string;
}

export type AssistantMainSectionId =
  | 'review_lesson'
  | 'exam_tips'
  | 'hard_question'
  | 'improve_level'
  | 'glossary_term'
  | 'study_tips';

export type AssistantStepId =
  | 'root'
  | 'review_subject'
  | 'review_period'
  | 'review_lesson'
  | 'review_detail'
  | 'review_quiz'
  | 'exam_tips_menu'
  | 'exam_tips_detail'
  | 'hard_q_menu'
  | 'hard_q_subject'
  | 'hard_q_lesson'
  | 'hard_q_list'
  | 'hard_q_detail'
  | 'hard_q_quiz'
  | 'improve_menu'
  | 'improve_subject_pick'
  | 'improve_result'
  | 'improve_quiz'
  | 'glossary_subject'
  | 'glossary_list'
  | 'glossary_detail'
  | 'study_tips_menu'
  | 'study_tips_detail';

export interface AssistantActionOption {
  id: string;
  label: string;
  userText?: string;
  actionType:
    | 'select_section'
    | 'select_subject'
    | 'select_period'
    | 'select_lesson'
    | 'more_lesson_points'
    | 'start_lesson_quiz'
    | 'select_tip_topic'
    | 'another_tip'
    | 'pick_saved_questions'
    | 'select_saved_question'
    | 'select_question'
    | 'show_hint'
    | 'show_explanation'
    | 'show_trap'
    | 'answer_quiz_option'
    | 'next_quiz_question'
    | 'select_improve_option'
    | 'select_glossary_term'
    | 'random_glossary_term'
    | 'go_back'
    | 'go_root';
  payload?: string;
  variant?: 'primary' | 'secondary' | 'accent';
}

export interface AssistantFlowSnapshot {
  step: AssistantStepId;
  subject?: SubjectKey;
  periodKey?: string;
  lessonId?: string;
  questionId?: string;
  savedQuestionId?: string;
  tipTopicId?: string;
  glossaryTermKey?: string;
  improveActionId?: string;
  lessonPointsOffset?: number;
  quizQuestionId?: string;
  quizSourceStep?: AssistantStepId;
  activeContextQuestion?: AssistantContextQuestion | null;
}

export interface AssistantContextQuestion {
  q: string;
  options?: string[];
  correctOption?: string;
  lessonTitle?: string;
  subjectName?: string;
  explanation?: string;
  hint?: string;
  trap?: string;
  lessonId?: string;
  questionId?: string;
  subject?: SubjectKey;
  media?: QuestionMedia;
}

export interface AssistantMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
  questionId?: string;
  media?: QuestionMedia;
}

export type ThemeMode = 'light' | 'dark';
export type FontSizeScale = 'normal' | 'large' | 'xlarge';
export type EnglishAudioSpeed = 'normal' | 'slow';
export type SettingsTab = 'appearance' | 'exam' | 'audio' | 'data';
export type SettingsScope = 'global' | 'stage';

export type CurriculumMode = 'general' | 'school';

export interface CurriculumRecord {
  id: string;
  title: string;
  shortLabel: string;
  gradeLabel: string;
  termLabel: string;
  datasetKey: string;
  subjectKeys: SubjectKey[];
  available: boolean;
}

export interface CurriculumSelectionState {
  mode: CurriculumMode;
  schoolId: string | null;
  curriculumId: string;
  verifiedAt?: string;
}

export interface GlobalSettings {
  themeMode: ThemeMode;
  fontSize: FontSizeScale;
  reducedMotion: boolean;
}

export interface StageSettings {
  defaultInstantFeedback: boolean;
  requireAnswerConfirmation: boolean;
  defaultQuestionCount: number;
  defaultDurationMinutes: number;
  defaultNoTimer: boolean;
  showDifficultyBadge: boolean;
  englishAudioSpeed: EnglishAudioSpeed;
  autoPlayEnglishAudio: boolean;
}

export interface SiteSettings extends GlobalSettings, StageSettings {}

export type QuranReciterId = 'luhaidan' | 'dosari' | 'sudais' | 'muaiqly' | 'minshawi';

export interface QuranReciterConfig {
  id: QuranReciterId;
  name: string;
  shortName: string;
  riwaya: string;
  baseUrl: string;
}

export type UserRole = 'student' | 'moderator' | 'admin' | 'developer';
export type AccountStatus = 'active' | 'suspended';

export interface PublicUserProfile {
  uid: string;
  username: string;
  normalizedUsername: string;
  displayName: string;
  curriculumId: string;
  schoolId?: string | null;
  avatarPreset?: string | null;
  accountStatus: AccountStatus;
  schemaVersion: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface PrivateUserIdentity {
  uid: string;
  email: string;
  authProvider: 'google.com';
  migratedFromLocalAt?: unknown;
  activeCurriculumSelection?: CurriculumSelectionState | null;
  schemaVersion: number;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export interface CloudUserSettingsDoc {
  uid: string;
  globalSettings: GlobalSettings;
  stageSettings: StageSettings;
  quranReciter: QuranReciterId;
  achievementSoundEnabled: boolean;
  schemaVersion: number;
  updatedAt?: unknown;
}

export interface CloudUserProgressDoc {
  uid: string;
  schemaVersion: number;
  dailyState: DailyState;
  metrics: AchievementMetrics;
  unlockedAchievements: Record<string, { unlockedAt: string }>;
  lastDailyServerAt?: unknown;
  source: 'client_spark_unverified';
  updatedAt?: unknown;
}

export interface GlossaryProgressDoc {
  uid: string;
  savedKeys: string[];
  masteredKeys: string[];
  schemaVersion: number;
  updatedAt?: unknown;
}

export interface StaffRoleDoc {
  uid: string;
  role: 'moderator' | 'admin' | 'developer';
  assignedBy: string;
  note?: string | null;
  createdAt?: unknown;
  updatedAt?: unknown;
}

export type TicketCategory = 'bug' | 'content_error' | 'account' | 'suggestion';
export type TicketStatus = 'open' | 'in_progress' | 'resolved' | 'closed';
export type TicketPriority = 'low' | 'normal' | 'high';

export interface SupportTicketDoc {
  id: string;
  authorUid: string;
  authorUsername: string;
  category: TicketCategory;
  subjectId?: string | null;
  title: string;
  description: string;
  status: TicketStatus;
  priority: TicketPriority;
  assignedToUid?: string | null;
  schemaVersion: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  closedAt?: unknown;
}

export interface TicketMessageDoc {
  id: string;
  senderUid: string;
  senderRole: UserRole;
  senderUsername: string;
  body: string;
  createdAt?: unknown;
}

export interface TicketInternalNoteDoc {
  id: string;
  authorUid: string;
  authorUsername: string;
  body: string;
  createdAt?: unknown;
}

export type FeedbackCategory = 'feature' | 'content' | 'ui' | 'other';
export type FeedbackStatus = 'under_review' | 'planned' | 'in_progress' | 'done' | 'declined';

export interface FeedbackItemDoc {
  id: string;
  authorUid: string;
  authorUsername: string;
  title: string;
  description: string;
  category: FeedbackCategory;
  status: FeedbackStatus;
  voteCount: number;
  createdAt?: unknown;
  updatedAt?: unknown;
  viewerHasVoted?: boolean;
}

export type AnnouncementType = 'info' | 'warning' | 'update';

export interface AnnouncementDoc {
  id: string;
  title: string;
  body: string;
  type: AnnouncementType;
  active: boolean;
  createdBy: string;
  publishedAt?: unknown;
  updatedAt?: unknown;
}

export interface AuditLogDoc {
  id: string;
  actorUid: string;
  actorRole: 'moderator' | 'admin' | 'developer';
  action: string;
  targetCollection: string;
  targetId: string;
  summary: string;
  createdAt?: unknown;
}

export interface SchemaMetaDoc {
  currentSchemaVersion: number;
  minSupportedAppVersion: string;
  updatedAt?: unknown;
}

export interface AuthSyncMeta {
  lastSyncedUid: string;
  lastSyncedAt: string;
}

export type AuthSessionStatus = 'loading' | 'guest' | 'onboarding' | 'authenticated';

export interface MigrationConflictState {
  uid: string;
  localSavedQuestionsCount: number;
  localSavedExamsCount: number;
  localUnlockedCount: number;
  localDailyStreak: number;
  localPerformanceAttemptsCount?: number;
}

export type PerformanceAttemptMode = 'exam' | 'challenge';

export interface PerformanceAttemptRecord {
  uid: string;
  attemptId: string;
  mode: PerformanceAttemptMode;
  subject: SubjectKey;
  subjectName: string;
  dateKey: string; // YYYY-MM-DD in Asia/Riyadh
  hourRiyadh: number; // 0..23
  startTimeMs: number;
  endTimeMs: number;
  durationSeconds: number;
  totalQuestions: number;
  answeredQuestions: number;
  correctCount: number;
  wrongCount: number;
  unansweredCount: number;
  accuracyPercent: number;
  createdAt?: unknown;
}

export interface DailySubjectBucket {
  answered: number;
  correct: number;
  wrong: number;
  exams: number;
  durationSeconds: number;
}

export interface DailyPerformanceRollup {
  uid: string;
  dateKey: string;
  totalAnswered: number;
  totalCorrect: number;
  totalWrong: number;
  totalUnanswered: number;
  completedExams: number;
  totalDurationSeconds: number;
  bestAccuracyPercent: number;
  bySubject: Record<SubjectKey, DailySubjectBucket>;
  schemaVersion: number;
  updatedAt?: unknown;
}

export interface PerformanceGoals {
  dailyQuestionTarget: number;
  weeklyQuestionTarget: number;
}

export interface SubjectPerformanceSummary {
  subject: SubjectKey;
  subjectName: string;
  answered: number;
  correct: number;
  wrong: number;
  exams: number;
  durationSeconds: number;
  accuracyPercent: number;
}

export interface WeeklyDayPoint {
  dateKey: string;
  dayLabel: string;
  isToday: boolean;
  hasData: boolean;
  answered: number;
  correct: number;
  wrong: number;
  completedExams: number;
  durationSeconds: number;
  accuracyPercent: number | null;
}

export interface HourlyActivityPoint {
  hour: number;
  label: string;
  answered: number;
  correct: number;
  wrong: number;
  exams: number;
  accuracyPercent: number | null;
}

export interface PerformanceRecommendation {
  id: string;
  tone: 'positive' | 'focus' | 'info' | 'goal';
  title: string;
  detail: string;
}

export interface PerformanceDashboardSnapshot {
  todayKey: string;
  weekStartKey: string;
  weekEndKey: string;
  hasAnyData: boolean;
  goals: PerformanceGoals;
  today: {
    answeredQuestions: number;
    correctCount: number;
    wrongCount: number;
    unansweredCount: number;
    completedExams: number;
    totalDurationSeconds: number;
    accuracyPercent: number;
    dailyGoalPercent: number;
    bySubject: SubjectPerformanceSummary[];
    bestSubject: SubjectPerformanceSummary | null;
    hourlyActivity: HourlyActivityPoint[];
    attempts: PerformanceAttemptRecord[];
  };
  week: {
    answeredQuestions: number;
    correctCount: number;
    wrongCount: number;
    completedExams: number;
    totalDurationSeconds: number;
    accuracyPercent: number;
    weeklyGoalPercent: number;
    mostPracticedSubject: SubjectPerformanceSummary | null;
    bestDay: WeeklyDayPoint | null;
    days: WeeklyDayPoint[];
    prevWeek: {
      hasData: boolean;
      answeredQuestions: number;
      correctCount: number;
      wrongCount: number;
      completedExams: number;
      accuracyPercent: number;
      deltaPercentagePoints: number | null;
    };
  };
  insights: {
    bestSubjectOverall: SubjectPerformanceSummary | null;
    weakestSubjectOverall: SubjectPerformanceSummary | null;
    bestAttempt: PerformanceAttemptRecord | null;
    studyStreakDays: number;
    mostActiveDay: WeeklyDayPoint | null;
    weeklyImprovementPoints: number | null;
    recommendations: PerformanceRecommendation[];
  };
  recentAttempts: PerformanceAttemptRecord[];
  homeTrend: {
    direction: 'up' | 'down' | 'flat' | 'none';
    label: string;
  };
}




