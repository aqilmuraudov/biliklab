import type {
  ExamGroup,
  Grade,
  PlacementLevel,
  QuestionType,
  ReportFrequency,
  SubGroup,
  SubjectId,
} from './constants';

export type Gender = 'male' | 'female';

export interface UserProfile {
  id: string;
  studentUid: string;
  email: string | null;
  phone: string | null;
  fullName: string;
  avatarUrl: string | null;
  gender: Gender | null;
  birthYear: number | null;
  grade: Grade;
  examGroup: ExamGroup;
  subGroup: SubGroup | null;
  targetScore: number;
  targetMajor: string | null;
  dailyGoalMinutes: number;
  onboardingTutorialWatched: boolean;
  profileSetupRequired?: boolean;
  streakDays: number;
  longestStreak: number;
  totalXp: number;
  lastActiveDate: string | null;
  role: 'student' | 'editor' | 'admin';
  isPro: boolean;
  createdAt: string;
}

export interface AuthTokens {
  accessToken: string;
  refreshToken: string;
  expiresInSeconds: number;
}

export interface AuthResponse {
  user: UserProfile;
  tokens: AuthTokens;
}

export interface ParentLinkStatus {
  id: string;
  studentUid: string;
  parentName: string;
  parentPhoneMasked: string;
  verificationMethod: 'whatsapp_inbound' | 'whatsapp_otp' | 'manual_admin';
  isVerified: boolean;
  isLocked: boolean;
  reportFrequency: ReportFrequency;
  notifyInactivityDays: number;
  parentPortalPath: string;
  verifiedAt: string | null;
  lockedAt: string | null;
}

export interface SubjectSummary {
  id: SubjectId;
  nameAz: string;
  shortNameAz: string;
  iconName: string;
  accentHex: string;
  examStage: 'buraxilis' | 'blok' | 'both';
  applicableGroups: ExamGroup[];
  placementLevel?: PlacementLevel;
  diagnosticCompleted?: boolean;
}

export interface TopicSummary {
  id: string;
  unitId: string;
  subjectId: SubjectId;
  titleAz: string;
  slug: string;
  summaryAz: string | null;
  foundationGrade: number;
  isFoundationBridge: boolean;
  prerequisiteTopicIds: string[];
  difficulty: 1 | 2 | 3;
  estimatedMinutes: number;
  dimFrequency: 1 | 2 | 3;
  isFreePreview: boolean;
  sortOrder: number;
  masteryScore?: number;
  lessonCompleted?: boolean;
}

export interface UnitWithTopics {
  id: string;
  subjectId: SubjectId;
  grade: 0 | 9 | 10 | 11;
  titleAz: string;
  descriptionAz: string | null;
  sortOrder: number;
  topics: TopicSummary[];
}

export interface LessonCardDto {
  id: string;
  topicId: string;
  cardType: 'concept' | 'formula' | 'example' | 'tip' | 'checkpoint';
  titleAz: string;
  bodyMarkdown: string;
  latexFormulas: string[];
  checkpoint: {
    prompt: string;
    options: Array<{ key: string; text: string }>;
    correctKey: string;
    explanationAz: string;
  } | null;
  mediaR2Key: string | null;
  audioR2Key: string | null;
  sortOrder: number;
}

export interface QuestionOption {
  key: string;
  text: string;
}

export interface QuestionPublicDto {
  id: string;
  subjectId: SubjectId;
  topicId: string;
  passageId: string | null;
  grade: Grade;
  examStage: 'buraxilis' | 'blok';
  questionType: QuestionType;
  difficulty: 1 | 2 | 3;
  promptMarkdown: string;
  mediaR2Key: string | null;
  options: QuestionOption[] | null;
  dimPoints: number;
}

export interface QuestionSolutionDto {
  questionId: string;
  isCorrect: boolean;
  correctAnswer: unknown;
  solutionSteps: string[];
  distractorNotes: Record<string, string> | null;
}

export interface ApiErrorBody {
  error: {
    code: string;
    message: string;
    details?: unknown;
  };
}

export interface DiagnosticQuestionDto extends QuestionPublicDto {
  diagnosticTier: 1 | 2 | 3;
}

export interface SubjectDiagnosticProfileDto {
  subjectId: SubjectId;
  diagnosticCompleted: boolean;
  diagnosticScorePct: number | null;
  placementLevel: PlacementLevel;
  detectedGapTopicIds: string[];
  updatedAt: string | null;
}

export interface DiagnosticStartResponse {
  attemptId: string;
  subjectId: SubjectId;
  totalQuestions: number;
  currentIndex: number;
  currentTier: 1 | 2 | 3;
  question: DiagnosticQuestionDto;
}

export interface DiagnosticAnswerResponse {
  isCorrect: boolean;
  solutionSteps: string[];
  answeredCount: number;
  totalQuestions: number;
  isCompleteReady: boolean;
  nextTier: 1 | 2 | 3;
  nextQuestion: DiagnosticQuestionDto | null;
}

export interface DiagnosticCompleteResponse {
  attemptId: string;
  subjectId: SubjectId;
  correctCount: number;
  totalAnswered: number;
  scorePct: number;
  placementLevel: PlacementLevel;
  detectedGaps: Array<{
    topicId: string;
    titleAz: string;
    foundationGrade: number;
  }>;
  xpEarned: number;
}

export interface WeakTopicRadarItem {
  topicId: string;
  titleAz: string;
  subjectId: SubjectId;
  masteryScore: number;
  questionsAttempted: number;
  questionsCorrect: number;
}

export interface DashboardSummaryDto {
  studentUid: string;
  fullName: string;
  grade: Grade;
  examGroup: ExamGroup;
  targetScore: number;
  streakDays: number;
  totalXp: number;
  predictedBuraxilisScore: number;
  subjectScores: Record<SubjectId, number>;
  todayStudyMinutes: number;
  todayQuestionsSolved: number;
  weakTopics: WeakTopicRadarItem[];
  subjectProfiles: SubjectDiagnosticProfileDto[];
}

export interface PracticeSessionQuestionDto extends QuestionPublicDto {
  topicTitleAz: string;
}

export interface PracticeSessionResponseDto {
  mode: 'daily' | 'weak' | 'topic';
  subjectFilter: 'all' | SubjectId;
  totalAvailable: number;
  questions: PracticeSessionQuestionDto[];
}

export interface TopicCompleteResponseDto {
  topicId: string;
  lessonCompleted: boolean;
  masteryScore: number;
  xpEarned: number;
  streakDays: number;
}

export interface PracticeAttemptResultDto {
  attemptId: string;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  accuracyPct: number;
  xpEarned: number;
  streakDays: number;
  solutions: QuestionSolutionDto[];
}

export interface ParentPortalReportDto {
  studentName: string;
  studentUid: string;
  grade: Grade;
  examGroup: ExamGroup;
  targetScore: number;
  streakDays: number;
  longestStreak: number;
  totalXp: number;
  lastActiveDate: string | null;
  parentName: string;
  parentPhoneMasked: string;
  reportFrequency: ReportFrequency;
  notifyInactivityDays: number;
  isVerified: boolean;
  isLocked: boolean;
  weeklyActivitySummary: {
    daysActive: number;
    studyMinutes: number;
    questionsSolved: number;
    correctAnswers: number;
    accuracyPct: number;
    lessonsCompleted: number;
    xpEarned: number;
  };
  weakTopics: WeakTopicRadarItem[];
}

export interface AiQuotaDto {
  plan: 'free' | 'pro';
  textUsed: number;
  textLimit: number;
  textRemaining: number;
  photoUsed: number;
  photoLimit: number;
  /** "Səhvimi tap" və danışıq məşqi üçün ayrıca gündəlik limit. */
  coachUsed: number;
  coachLimit: number;
}

export type AiMood = 'happy' | 'calm' | 'cheer' | 'think' | 'encourage';

export interface AiTutorResponseDto {
  id: string;
  interactionType: 'hint' | 'explain_mistake' | 'concept_qa';
  response: string;
  mood?: AiMood;
  wasCached?: boolean;
  modelUsed?: string;
  quota: AiQuotaDto;
}

export interface AiSuggestionsDto {
  suggestions: string[];
  weakTopics: string[];
}

export interface AiHistoryItemDto {
  id: string;
  questionId: string | null;
  interactionType: 'hint' | 'explain_mistake' | 'concept_qa';
  userPrompt: string;
  aiResponse: string;
  modelUsed?: string;
  createdAt: string;
}

export interface ExamSummaryDto {
  id: string;
  titleAz: string;
  examStage: 'buraxilis_9' | 'buraxilis_11' | 'blok';
  examGroup: ExamGroup | null;
  durationMinutes: number;
  totalQuestions: number;
  isFree: boolean;
}

export interface ExamStartResponseDto {
  attemptId: string;
  exam: ExamSummaryDto;
  startedAt: string;
  expiresAt: string;
  questions: QuestionPublicDto[];
}

export interface ExamResultDto {
  attemptId: string;
  examId: string;
  dimScoreTotal: number;
  subjectScores: Record<SubjectId, number>;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  durationSeconds: number;
  xpEarned: number;
  solutions: QuestionSolutionDto[];
}

export interface OfflineBundleDto {
  contentVersion: string;
  generatedAt: string;
  subjects: SubjectSummary[];
  roadmaps: Record<SubjectId, UnitWithTopics[]>;
  lessonCardsByTopic: Record<string, LessonCardDto[]>;
}

export interface BillingStatusDto {
  isPro: boolean;
  plan: 'free' | 'pro_monthly' | 'pro_yearly';
  status: 'active' | 'expired' | 'cancelled' | 'grace_period' | 'none';
  priceQepik: number;
  expiresAt: string | null;
  provider: 'apple_iap' | 'google_play' | 'web_card' | 'm10' | 'promo' | null;
}

export interface UniversityMajorDto {
  id: string;
  universityAz: string;
  majorAz: string;
  examGroup: ExamGroup;
  subGroup: SubGroup | null;
  tuitionType: 'state_funded' | 'paid';
  lastYearMinScore: number;
  academicYear: number;
}

export interface AdminOverviewDto {
  totalUsers: number;
  activeProUsers: number;
  verifiedParentLinks: number;
  lockedParentLinks: number;
  totalTopics: number;
  totalQuestions: number;
  totalExams: number;
  aiInteractionsToday: number;
  recentUsers: Array<{
    id: string;
    studentUid: string;
    fullName: string;
    grade: Grade;
    examGroup: ExamGroup;
    streakDays: number;
    totalXp: number;
    parentLocked: boolean;
    createdAt: string;
  }>;
}

export type VerificationChannel = 'email' | 'whatsapp';
export type VerificationPurpose = 'register' | 'login' | 'admin_login';

export type KnowledgeDocumentStatus = 'processing' | 'draft' | 'verified' | 'rejected';

export interface KnowledgeChunkDto {
  id: string;
  documentId: string;
  subjectId: SubjectId;
  topicId: string | null;
  chunkIndex: number;
  content: string;
  sourceRef: string;
  isVerified: boolean;
  createdAt: string;
}

export interface KnowledgeDocumentDto {
  id: string;
  subjectId: SubjectId;
  title: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  extractedText: string;
  status: KnowledgeDocumentStatus;
  chunkCount: number;
  verifiedChunkCount: number;
  verifiedAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface KnowledgeSubjectSummaryDto {
  subjectId: SubjectId;
  nameAz: string;
  totalDocuments: number;
  verifiedDocuments: number;
  draftDocuments: number;
  verifiedChunks: number;
}

export type StudyBalanceZone = 'rest' | 'light' | 'balanced' | 'intense' | 'overload';
export type RecommendationKind = 'diagnostic' | 'lesson' | 'review' | 'practice' | 'exam' | 'rest';

export interface TodayRecommendationDto {
  kind: RecommendationKind;
  title: string;
  subtitle: string;
  subjectId: SubjectId | null;
  topicId: string | null;
  estimatedMinutes: number;
}

export interface DayActivityDto {
  date: string;
  studyMinutes: number;
  questionsSolved: number;
  correctAnswers: number;
  lessonsCompleted: number;
  xpEarned: number;
}

export interface SubjectReadinessDto {
  subjectId: SubjectId;
  readinessPct: number | null;
  topicsStarted: number;
  topicsTotal: number;
}

export interface TodayOverviewDto {
  date: string;
  firstName: string;
  streakDays: number;
  daysUntilExam: number | null;
  today: DayActivityDto;
  dailyGoalMinutes: number;
  zone: StudyBalanceZone;
  balance: {
    last7AvgMinutes: number;
    recommendedMinMinutes: number;
    recommendedMaxMinutes: number;
  };
  hasDiagnostic: boolean;
  predictedScore: number | null;
  targetScore: number;
  subjects: SubjectReadinessDto[];
  recommendations: TodayRecommendationDto[];
  week: DayActivityDto[];
  /** Proqnoz baldan birbaşa bugünkü məşqə aparan qısa yol. */
  focus: TodayFocusDto | null;  /** Proqnoz balı hansı mövzuların qaldırdığı — dürüst hesablama. */
  scorePath: ScorePathDto | null;
}

export type ActivityRange = 'week' | 'month' | 'year';

export interface ActivityTotalsDto {
  studyMinutes: number;
  questionsSolved: number;
  correctAnswers: number;
  lessonsCompleted: number;
  xpEarned: number;
  activeDays: number;
  accuracyPct: number | null;
}

export interface ActivityHistoryDto {
  range: ActivityRange;
  from: string;
  to: string;
  buckets: Array<DayActivityDto & { label: string }>;
  totals: ActivityTotalsDto;
  previousTotals: ActivityTotalsDto;
}

/**
 * "Hədəfə gedən ən qısa yol": bu gün hansı mövzuda neçə sual işləmək lazımdır
 * və bunun səbəbi. `reason` həmişə real məlumatdan qurulur, şablon söz deyil.
 */
export interface TodayFocusDto {
  topicId: string;
  topicTitleAz: string;
  subjectId: SubjectId;
  questionCount: number;
  estimatedMinutes: number;
  reason: string;
  gapPoints: number | null;
}

/* ------------------------------------------------------------------ */
/* Bala gedən yol — dürüst bal simulyasiyası (mövzu üzrə real qazanc)  */
/* ------------------------------------------------------------------ */

export interface ScorePathRowDto {
  topicId: string;
  topicTitleAz: string;
  subjectId: SubjectId;
  /** Hazırkı ustalıq faizi (0-100). */
  masteryScore: number;
  /** Bu mövzu tam bilinsə, ümumi proqnoz bala əlavə olunacaq bal. */
  gainPoints: number;
  estimatedMinutes: number;
  lessonCompleted: boolean;
}

export interface ScorePathDto {
  predictedScore: number | null;
  targetScore: number;
  gapPoints: number | null;
  /** Ən çox bal gətirən mövzular (azalan sıra ilə). */
  rows: ScorePathRowDto[];
  /** Bütün `rows` tamamlanarsa proqnoz bal (yuxarı hədd deyil, cəm). */
  potentialScore: number | null;
  potentialGain: number | null;
  /** Rəqəmin necə hesablandığını izah edən qısa cümlə. */
  note: string;
}

/* ------------------------------------------------------------------ */
/* İmtahan debriefi — hər sınaqdan sonra Tusi təhlili                  */
/* ------------------------------------------------------------------ */

export interface ExamDebriefTopicDto {
  topicId: string;
  topicTitleAz: string;
  subjectId: SubjectId;
  total: number;
  correct: number;
  accuracyPct: number;
  avgSeconds: number;
  /** Bu mövzuda itirilən bal (sual çəkisi ilə). */
  lostPoints: number;
}

export interface ExamDebriefQuestionDto {
  questionId: string;
  topicTitleAz: string;
  seconds: number;
  isCorrect: boolean;
}

export interface ExamDebriefInsightDto {
  /** Bir cümləlik yekun: nə baş verdi. */
  headline: string;
  /** Tapılan konkret qanunauyğunluq (vaxt, mövzu, boş buraxma). */
  pattern: string;
  nextStepTopicId: string | null;
  nextStepTitleAz: string | null;
  nextStepSubjectId: SubjectId | null;
  /** Növbəti addımın əmri: "Faiz mövzusunda 5 sual çalış". */
  action: string;
  source: 'ai' | 'rule';
}

export interface ExamDebriefDto {
  attemptId: string;
  examId: string;
  examTitleAz: string;
  completedAt: string | null;
  dimScoreTotal: number;
  subjectScores: Record<SubjectId, number>;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  durationSeconds: number;
  avgSecondsPerQuestion: number;
  topics: ExamDebriefTopicDto[];
  slowest: ExamDebriefQuestionDto[];
  insight: ExamDebriefInsightDto;
  generatedAt: string;
}

export interface ExamAttemptSummaryDto {
  attemptId: string;
  examId: string;
  examTitleAz: string;
  completedAt: string | null;
  dimScoreTotal: number;
  correctCount: number;
  wrongCount: number;
  blankCount: number;
  durationSeconds: number;
}

/* ------------------------------------------------------------------ */
/* Səhvimi tap — səhv cavabdan sonra Tusi ilə diaqnostika              */
/* ------------------------------------------------------------------ */

export interface MistakeProbeDto {
  id: string;
  /** Tusi-nin şagirdə verdiyi qısa sual. */
  probe: string;
  /** Mövzunun adı, başlıq üçün. */
  topicTitleAz: string;
}

export interface MistakeExplainDto {
  id: string;
  /** Şagirdin harada ilişdiyi — bir cümlə. */
  stuckPoint: string;
  /** Düzgün həllin qısa addımları. */
  steps: string[];
  retryTopicId: string;
  retryTopicTitleAz: string;
  retrySubjectId: SubjectId;
}

export interface MistakeTopicGroupDto {
  topicId: string;
  topicTitleAz: string;
  subjectId: SubjectId;
  count: number;
}

export interface MistakeSummaryDto {
  open: MistakeTopicGroupDto[];
  openTotal: number;
  resolvedThisWeek: number;
  resolvedTotal: number;
}

/* ------------------------------------------------------------------ */
/* Dəftərini çək — əlyazma həllin addım-addım yoxlanması                */
/* ------------------------------------------------------------------ */

export type NotebookStepStatus = 'ok' | 'first_error' | 'unclear';

export interface NotebookStepDto {
  index: number;
  text: string;
  status: NotebookStepStatus;
  note: string | null;
}

export interface NotebookScanDto {
  steps: NotebookStepDto[];
  firstErrorIndex: number | null;
  guidance: string;
  ocrText: string;
  /** OCR nəticəsi qeyri-müəyyəndirsə "low" — şagirdə dürüst deyilir. */
  confidence: 'high' | 'low';
}

/* ------------------------------------------------------------------ */
/* 60 saniyəlik İngilis dili danışıq məşqi                             */
/* ------------------------------------------------------------------ */

export interface SpeakingScenarioDto {
  id: string;
  titleAz: string;
  scenarioAz: string;
  promptEn: string;
  starters: string[];
  seconds: number;
}

export interface SpeakingCorrectionDto {
  before: string;
  after: string;
  noteAz: string;
}

export interface SpeakingFeedbackDto {
  transcript: string;
  corrections: SpeakingCorrectionDto[];
  modelAnswer: string;
  praiseAz: string;
  words: number;
}
