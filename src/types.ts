export type SubjectKey =
  | 'biology'
  | 'kifayat'
  | 'chemistry'
  | 'english'
  | 'critical_thinking'
  | 'quran'
  | 'digital_tech';
export type PeriodKey = 'period1' | 'period2' | 'custom' | 'final' | 'comprehensive';
export type DifficultyLevel = 'easy' | 'medium' | 'hard';
export type ExamDifficultyChoice = DifficultyLevel | 'random';
export type ChallengeDifficultyChoice = DifficultyLevel | 'mixed';
export type ChallengePeriodKey = 'period1' | 'period2' | 'final' | 'full';
export type AchievementTier = 'bronze' | 'silver' | 'gold' | 'legendary';

export type ScreenId =
  | 'portal-welcome-screen'
  | 'portal-grades-screen'
  | 'portal-terms-screen'
  | 'portal-curriculum-screen'
  | 'portal-general-soon-screen'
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
  | 'settings-screen';

export interface QuestionSourceMeta {
  pdfPage?: number;
  lesson?: string;
  period?: string;
  difficulty?: DifficultyLevel;
  blueCircleFocus?: string;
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
}

export interface AssistantMessage {
  id: string;
  sender: 'bot' | 'user';
  text: string;
}

export type ThemeMode = 'light' | 'dark';
export type FontSizeScale = 'normal' | 'large' | 'xlarge';
export type EnglishAudioSpeed = 'normal' | 'slow';
export type SettingsTab = 'appearance' | 'curriculum' | 'exam' | 'audio' | 'data';
export type SettingsScope = 'global' | 'stage';

export type CurriculumMode = 'general' | 'school';

export interface CurriculumOption {
  id: string;
  mode: CurriculumMode;
  title: string;
  subtitle: string;
  available: boolean;
  statusLabel?: string;
  curriculumId: string | null;
}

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

export interface SchoolRecord {
  id: string;
  name: string;
  identitySubtitle: string;
  code: string;
  curriculumId: string;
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
  defaultQuestionCount: number;
  defaultDurationMinutes: number;
  defaultNoTimer: boolean;
  showDifficultyBadge: boolean;
  englishAudioSpeed: EnglishAudioSpeed;
  autoPlayEnglishAudio: boolean;
}

export interface SiteSettings extends GlobalSettings, StageSettings {}


