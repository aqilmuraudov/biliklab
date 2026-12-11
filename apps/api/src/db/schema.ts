import { sql } from 'drizzle-orm';
import {
  index,
  integer,
  primaryKey,
  real,
  sqliteTable,
  text,
  uniqueIndex,
} from 'drizzle-orm/sqlite-core';

// -----------------------------------------------------------------------------
// 1. İSTİFADƏÇİLƏR, SESSİYALAR VƏ ABUNƏLİKLƏR
// -----------------------------------------------------------------------------

export const users = sqliteTable('users', {
  id: text('id').primaryKey(),
  studentUid: text('student_uid').notNull().unique(),
  email: text('email').unique(),
  phone: text('phone').unique(),
  emailVerified: integer('email_verified').notNull().default(0),
  phoneVerified: integer('phone_verified').notNull().default(0),
  passwordHash: text('password_hash'),
  authProvider: text('auth_provider', {
    enum: ['email', 'phone', 'google', 'apple'],
  })
    .notNull()
    .default('email'),
  fullName: text('full_name').notNull(),
  avatarUrl: text('avatar_url'),
  gender: text('gender', { enum: ['male', 'female'] }),
  birthYear: integer('birth_year'),
  grade: integer('grade').notNull().default(11),
  examGroup: integer('exam_group').notNull().default(1),
  subGroup: text('sub_group', { enum: ['RK', 'RI', 'DT', 'TC'] }),
  targetScore: integer('target_score').notNull().default(500),
  targetMajor: text('target_major'),
  dailyGoalMinutes: integer('daily_goal_minutes').notNull().default(25),
  onboardingTutorialWatched: integer('onboarding_tutorial_watched').notNull().default(0),
  profileSetupComplete: integer('profile_setup_complete').notNull().default(1),
  streakDays: integer('streak_days').notNull().default(0),
  longestStreak: integer('longest_streak').notNull().default(0),
  totalXp: integer('total_xp').notNull().default(0),
  lastActiveDate: text('last_active_date'),
  role: text('role', { enum: ['student', 'editor', 'admin'] })
    .notNull()
    .default('student'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  updatedAt: text('updated_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
});

export const userSessions = sqliteTable(
  'user_sessions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    refreshTokenHash: text('refresh_token_hash').notNull().unique(),
    deviceName: text('device_name'),
    platform: text('platform', { enum: ['ios', 'android', 'web'] }),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [index('idx_user_sessions_user').on(t.userId)]
);

export const subscriptions = sqliteTable(
  'subscriptions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    plan: text('plan', { enum: ['free', 'pro_monthly', 'pro_yearly'] }).notNull(),
    status: text('status', {
      enum: ['active', 'expired', 'cancelled', 'grace_period'],
    }).notNull(),
    provider: text('provider', {
      enum: ['apple_iap', 'google_play', 'web_card', 'm10', 'promo'],
    }).notNull(),
    externalRef: text('external_ref'),
    priceQepik: integer('price_qepik').notNull().default(500),
    startsAt: text('starts_at').notNull(),
    expiresAt: text('expires_at').notNull(),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [index('idx_subscriptions_user_status').on(t.userId, t.status, t.expiresAt)]
);

export const promoRedemptions = sqliteTable(
  'promo_redemptions',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    code: text('code').notNull(),
    redeemedAt: text('redeemed_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [primaryKey({ columns: [t.userId, t.code] })]
);

// -----------------------------------------------------------------------------
// 2. DİM KURİKULUMU: FƏNLƏR, BÖLMƏLƏR, MÖVZULAR VƏ MİKRO-DƏRS KARTLARI
// -----------------------------------------------------------------------------

export const subjects = sqliteTable('subjects', {
  id: text('id').primaryKey(),
  nameAz: text('name_az').notNull(),
  shortNameAz: text('short_name_az').notNull(),
  iconName: text('icon_name').notNull(),
  accentHex: text('accent_hex').notNull(),
  examStage: text('exam_stage', { enum: ['buraxilis', 'blok', 'both'] }).notNull(),
  applicableGroupsJson: text('applicable_groups_json').notNull(),
  isActive: integer('is_active').notNull().default(1),
  sortOrder: integer('sort_order').notNull().default(0),
});

export const units = sqliteTable(
  'units',
  {
    id: text('id').primaryKey(),
    subjectId: text('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    grade: integer('grade').notNull().default(0),
    titleAz: text('title_az').notNull(),
    descriptionAz: text('description_az'),
    sortOrder: integer('sort_order').notNull().default(0),
    isPublished: integer('is_published').notNull().default(0),
  },
  (t) => [index('idx_units_subject_order').on(t.subjectId, t.isPublished, t.sortOrder)]
);

export const topics = sqliteTable(
  'topics',
  {
    id: text('id').primaryKey(),
    unitId: text('unit_id')
      .notNull()
      .references(() => units.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    titleAz: text('title_az').notNull(),
    slug: text('slug').notNull().unique(),
    summaryAz: text('summary_az'),
    foundationGrade: integer('foundation_grade').notNull().default(9),
    isFoundationBridge: integer('is_foundation_bridge').notNull().default(0),
    prerequisiteTopicIdsJson: text('prerequisite_topic_ids_json'),
    difficulty: integer('difficulty').notNull().default(1),
    estimatedMinutes: integer('estimated_minutes').notNull().default(8),
    dimFrequency: integer('dim_frequency').notNull().default(2),
    isFreePreview: integer('is_free_preview').notNull().default(0),
    sortOrder: integer('sort_order').notNull().default(0),
    isPublished: integer('is_published').notNull().default(0),
  },
  (t) => [
    index('idx_topics_unit_order').on(t.unitId, t.isPublished, t.sortOrder),
    index('idx_topics_subject').on(t.subjectId, t.isPublished),
  ]
);

export const lessonCards = sqliteTable(
  'lesson_cards',
  {
    id: text('id').primaryKey(),
    topicId: text('topic_id')
      .notNull()
      .references(() => topics.id, { onDelete: 'cascade' }),
    cardType: text('card_type', {
      enum: ['concept', 'formula', 'example', 'tip', 'checkpoint'],
    }).notNull(),
    titleAz: text('title_az').notNull(),
    bodyMarkdown: text('body_markdown').notNull(),
    latexFormulasJson: text('latex_formulas_json'),
    checkpointJson: text('checkpoint_json'),
    mediaR2Key: text('media_r2_key'),
    audioR2Key: text('audio_r2_key'),
    sortOrder: integer('sort_order').notNull().default(0),
  },
  (t) => [index('idx_lesson_cards_topic').on(t.topicId, t.sortOrder)]
);

// -----------------------------------------------------------------------------
// 3. DİM SUAL BAZASI
// -----------------------------------------------------------------------------

export const passages = sqliteTable('passages', {
  id: text('id').primaryKey(),
  subjectId: text('subject_id')
    .notNull()
    .references(() => subjects.id, { onDelete: 'cascade' }),
  passageType: text('passage_type', {
    enum: ['reading', 'listening', 'situation'],
  }).notNull(),
  titleAz: text('title_az').notNull(),
  contentMarkdown: text('content_markdown'),
  audioR2Key: text('audio_r2_key'),
  mediaR2Key: text('media_r2_key'),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
});

export const questions = sqliteTable(
  'questions',
  {
    id: text('id').primaryKey(),
    subjectId: text('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    topicId: text('topic_id')
      .notNull()
      .references(() => topics.id, { onDelete: 'cascade' }),
    passageId: text('passage_id').references(() => passages.id, { onDelete: 'set null' }),
    grade: integer('grade').notNull().default(11),
    examStage: text('exam_stage', { enum: ['buraxilis', 'blok'] })
      .notNull()
      .default('buraxilis'),
    questionType: text('question_type', {
      enum: ['mcq', 'open_numeric', 'open_multi', 'matching', 'open_structured'],
    }).notNull(),
    difficulty: integer('difficulty').notNull().default(2),
    isDiagnostic: integer('is_diagnostic').notNull().default(0),
    diagnosticTier: integer('diagnostic_tier'),
    promptMarkdown: text('prompt_markdown').notNull(),
    mediaR2Key: text('media_r2_key'),
    optionsJson: text('options_json'),
    correctAnswerJson: text('correct_answer_json').notNull(),
    solutionStepsJson: text('solution_steps_json').notNull(),
    distractorNotesJson: text('distractor_notes_json'),
    dimPoints: real('dim_points').notNull().default(1.0),
    isVerified: integer('is_verified').notNull().default(0),
    isPublished: integer('is_published').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [
    index('idx_questions_topic_pub').on(t.topicId, t.isPublished, t.difficulty),
    index('idx_questions_subject_stage').on(t.subjectId, t.examStage, t.isPublished),
    index('idx_questions_passage').on(t.passageId),
  ]
);

// -----------------------------------------------------------------------------
// 4. SINAQLAR, TEST CƏHDLƏRİ, ZƏİF MÖVZU RADARI VƏ GÜNLÜK AKTİVLİK
// -----------------------------------------------------------------------------

export const exams = sqliteTable('exams', {
  id: text('id').primaryKey(),
  titleAz: text('title_az').notNull(),
  examStage: text('exam_stage', {
    enum: ['buraxilis_9', 'buraxilis_11', 'blok'],
  }).notNull(),
  examGroup: integer('exam_group'),
  subGroup: text('sub_group', { enum: ['RK', 'RI', 'DT', 'TC'] }),
  durationMinutes: integer('duration_minutes').notNull().default(180),
  totalQuestions: integer('total_questions').notNull().default(85),
  isFree: integer('is_free').notNull().default(0),
  isPublished: integer('is_published').notNull().default(0),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
});

export const examQuestions = sqliteTable(
  'exam_questions',
  {
    examId: text('exam_id')
      .notNull()
      .references(() => exams.id, { onDelete: 'cascade' }),
    questionId: text('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id')
      .notNull()
      .references(() => subjects.id),
    sortOrder: integer('sort_order').notNull(),
    pointWeight: real('point_weight').notNull().default(1.0),
  },
  (t) => [
    primaryKey({ columns: [t.examId, t.questionId] }),
    index('idx_exam_questions_order').on(t.examId, t.sortOrder),
  ]
);

export const examAttempts = sqliteTable(
  'exam_attempts',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    examId: text('exam_id').references(() => exams.id, { onDelete: 'set null' }),
    mode: text('mode', {
      enum: ['diagnostic', 'topic_practice', 'daily_drill', 'mock_exam', 'weak_review'],
    }).notNull(),
    status: text('status', { enum: ['in_progress', 'completed', 'abandoned'] })
      .notNull()
      .default('in_progress'),
    startedAt: text('started_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
    completedAt: text('completed_at'),
    durationSeconds: integer('duration_seconds').notNull().default(0),
    correctCount: integer('correct_count').notNull().default(0),
    wrongCount: integer('wrong_count').notNull().default(0),
    blankCount: integer('blank_count').notNull().default(0),
    dimScoreTotal: real('dim_score_total'),
    subjectScoresJson: text('subject_scores_json'),
    xpEarned: integer('xp_earned').notNull().default(0),
  },
  (t) => [index('idx_attempts_user_recent').on(t.userId, t.completedAt)]
);

export const attemptAnswers = sqliteTable(
  'attempt_answers',
  {
    id: text('id').primaryKey(),
    attemptId: text('attempt_id')
      .notNull()
      .references(() => examAttempts.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    questionId: text('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    topicId: text('topic_id')
      .notNull()
      .references(() => topics.id),
    userAnswerJson: text('user_answer_json'),
    isCorrect: integer('is_correct').notNull(),
    timeSpentSeconds: integer('time_spent_seconds').notNull().default(0),
    usedAiHint: integer('used_ai_hint').notNull().default(0),
    answeredAt: text('answered_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [
    uniqueIndex('uq_attempt_answers_attempt_question').on(t.attemptId, t.questionId),
    index('idx_attempt_answers_attempt').on(t.attemptId),
    index('idx_attempt_answers_user_topic').on(t.userId, t.topicId, t.isCorrect),
  ]
);

export const userTopicMastery = sqliteTable(
  'user_topic_mastery',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    topicId: text('topic_id')
      .notNull()
      .references(() => topics.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    lessonCompleted: integer('lesson_completed').notNull().default(0),
    cardsReadCount: integer('cards_read_count').notNull().default(0),
    questionsAttempted: integer('questions_attempted').notNull().default(0),
    questionsCorrect: integer('questions_correct').notNull().default(0),
    masteryScore: integer('mastery_score').notNull().default(0),
    easeFactor: real('ease_factor').notNull().default(2.5),
    intervalDays: integer('interval_days').notNull().default(1),
    nextReviewAt: text('next_review_at'),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [
    primaryKey({ columns: [t.userId, t.topicId] }),
    index('idx_mastery_user_review').on(t.userId, t.nextReviewAt),
    index('idx_mastery_user_weak').on(t.userId, t.masteryScore),
  ]
);

export const dailyActivity = sqliteTable(
  'daily_activity',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    activityDate: text('activity_date').notNull(),
    studyMinutes: integer('study_minutes').notNull().default(0),
    questionsSolved: integer('questions_solved').notNull().default(0),
    correctAnswers: integer('correct_answers').notNull().default(0),
    lessonsCompleted: integer('lessons_completed').notNull().default(0),
    xpEarned: integer('xp_earned').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.activityDate] })]
);

export const userSubjectProfiles = sqliteTable(
  'user_subject_profiles',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    diagnosticCompleted: integer('diagnostic_completed').notNull().default(0),
    diagnosticScorePct: integer('diagnostic_score_pct'),
    placementLevel: text('placement_level', {
      enum: ['foundation', 'standard', 'advanced'],
    })
      .notNull()
      .default('standard'),
    detectedGapsJson: text('detected_gaps_json'),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [primaryKey({ columns: [t.userId, t.subjectId] })]
);

// -----------------------------------------------------------------------------
// 5. AI REPETİTOR VƏ XƏRC NƏZARƏTİ
// -----------------------------------------------------------------------------

export const aiInteractions = sqliteTable(
  'ai_interactions',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    questionId: text('question_id').references(() => questions.id, { onDelete: 'set null' }),
    interactionType: text('interaction_type', {
      enum: ['hint', 'explain_mistake', 'photo_solve', 'concept_qa'],
    }).notNull(),
    userPrompt: text('user_prompt').notNull(),
    mediaR2Key: text('media_r2_key'),
    aiResponse: text('ai_response').notNull(),
    modelUsed: text('model_used').notNull(),
    inputTokens: integer('input_tokens').notNull().default(0),
    outputTokens: integer('output_tokens').notNull().default(0),
    wasCached: integer('was_cached').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [index('idx_ai_interactions_user').on(t.userId, t.createdAt)]
);

export const userAiDailyQuota = sqliteTable(
  'user_ai_daily_quota',
  {
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    quotaDate: text('quota_date').notNull(),
    textQueriesUsed: integer('text_queries_used').notNull().default(0),
    photoQueriesUsed: integer('photo_queries_used').notNull().default(0),
    coachQueriesUsed: integer('coach_queries_used').notNull().default(0),
  },
  (t) => [primaryKey({ columns: [t.userId, t.quotaDate] })]
);

export const userAiMemory = sqliteTable('user_ai_memory', {
  userId: text('user_id')
    .primaryKey()
    .references(() => users.id, { onDelete: 'cascade' }),
  summaryText: text('summary_text').notNull().default(''),
  lastTopicsJson: text('last_topics_json').notNull().default('[]'),
  messageCount: integer('message_count').notNull().default(0),
  updatedAt: text('updated_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
});

export const authVerificationCodes = sqliteTable(
  'auth_verification_codes',
  {
    id: text('id').primaryKey(),
    channel: text('channel', { enum: ['email', 'whatsapp'] }).notNull(),
    target: text('target').notNull(),
    purpose: text('purpose', { enum: ['register', 'login', 'admin_login'] }).notNull(),
    codeHash: text('code_hash').notNull(),
    attempts: integer('attempts').notNull().default(0),
    expiresAt: text('expires_at').notNull(),
    consumedAt: text('consumed_at'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [index('idx_auth_verif_target').on(t.channel, t.target, t.purpose, t.createdAt)]
);

export const knowledgeDocuments = sqliteTable(
  'knowledge_documents',
  {
    id: text('id').primaryKey(),
    subjectId: text('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    title: text('title').notNull(),
    fileName: text('file_name').notNull(),
    mimeType: text('mime_type').notNull(),
    fileSize: integer('file_size').notNull().default(0),
    r2Key: text('r2_key'),
    extractedText: text('extracted_text').notNull().default(''),
    status: text('status', { enum: ['processing', 'draft', 'verified', 'rejected'] })
      .notNull()
      .default('draft'),
    uploadedBy: text('uploaded_by').references(() => users.id, { onDelete: 'set null' }),
    verifiedBy: text('verified_by').references(() => users.id, { onDelete: 'set null' }),
    verifiedAt: text('verified_at'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [index('idx_knowledge_docs_subject').on(t.subjectId, t.status, t.createdAt)]
);

export const knowledgeChunks = sqliteTable(
  'knowledge_chunks',
  {
    id: text('id').primaryKey(),
    documentId: text('document_id')
      .notNull()
      .references(() => knowledgeDocuments.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id')
      .notNull()
      .references(() => subjects.id, { onDelete: 'cascade' }),
    topicId: text('topic_id').references(() => topics.id, { onDelete: 'set null' }),
    chunkIndex: integer('chunk_index').notNull().default(0),
    content: text('content').notNull(),
    sourceRef: text('source_ref').notNull().default(''),
    isVerified: integer('is_verified').notNull().default(0),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [
    index('idx_knowledge_chunks_subject_ver').on(t.subjectId, t.isVerified),
    index('idx_knowledge_chunks_doc').on(t.documentId, t.chunkIndex),
  ]
);

// -----------------------------------------------------------------------------
// 6. UNİVERSİTET VƏ İXTİSAS KEÇİD BALLARI
// -----------------------------------------------------------------------------

export const universityMajors = sqliteTable(
  'university_majors',
  {
    id: text('id').primaryKey(),
    universityAz: text('university_az').notNull(),
    majorAz: text('major_az').notNull(),
    examGroup: integer('exam_group').notNull(),
    subGroup: text('sub_group', { enum: ['RK', 'RI', 'DT', 'TC'] }),
    tuitionType: text('tuition_type', { enum: ['state_funded', 'paid'] }).notNull(),
    lastYearMinScore: real('last_year_min_score').notNull(),
    academicYear: integer('academic_year').notNull().default(2026),
  },
  (t) => [index('idx_majors_group_score').on(t.examGroup, t.subGroup, t.lastYearMinScore)]
);

// -----------------------------------------------------------------------------
// 7. MÜDAXİLƏSİZ VALİDEYN NƏZARƏTİ & WHATSAPP AVTOMATİK BİLDİRİŞ SİSTEMİ
// -----------------------------------------------------------------------------

export const parentLinks = sqliteTable(
  'parent_links',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .unique()
      .references(() => users.id, { onDelete: 'cascade' }),
    studentUid: text('student_uid').notNull().unique(),
    parentName: text('parent_name').notNull(),
    parentPhoneE164: text('parent_phone_e164').notNull(),
    parentWhatsappId: text('parent_whatsapp_id'),
    parentPinHash: text('parent_pin_hash'),
    verificationMethod: text('verification_method', {
      enum: ['whatsapp_inbound', 'whatsapp_otp', 'manual_admin'],
    })
      .notNull()
      .default('whatsapp_otp'),
    verificationCodeHash: text('verification_code_hash'),
    verificationExpiresAt: text('verification_expires_at'),
    isVerified: integer('is_verified').notNull().default(0),
    isLocked: integer('is_locked').notNull().default(0),
    parentPortalToken: text('parent_portal_token').notNull().unique(),
    reportFrequency: text('report_frequency', {
      enum: ['weekly', 'every_3_days', 'exam_only'],
    })
      .notNull()
      .default('weekly'),
    notifyInactivityDays: integer('notify_inactivity_days').notNull().default(3),
    verifiedAt: text('verified_at'),
    lockedAt: text('locked_at'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
    updatedAt: text('updated_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [
    index('idx_parent_links_phone').on(t.parentPhoneE164, t.isVerified),
    index('idx_parent_links_cron').on(t.isVerified, t.isLocked, t.reportFrequency),
  ]
);

export const parentNotificationsLog = sqliteTable(
  'parent_notifications_log',
  {
    id: text('id').primaryKey(),
    parentLinkId: text('parent_link_id')
      .notNull()
      .references(() => parentLinks.id, { onDelete: 'cascade' }),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    channel: text('channel', { enum: ['whatsapp', 'sms', 'email'] })
      .notNull()
      .default('whatsapp'),
    notificationType: text('notification_type', {
      enum: [
        'verification_otp',
        'weekly_report',
        'exam_result',
        'inactivity_alert',
        'change_request_otp',
      ],
    }).notNull(),
    payloadJson: text('payload_json').notNull(),
    deliveryStatus: text('delivery_status', {
      enum: ['queued', 'sent', 'delivered', 'read', 'failed'],
    })
      .notNull()
      .default('queued'),
    providerMessageId: text('provider_message_id'),
    errorMessage: text('error_message'),
    sentAt: text('sent_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
  },
  (t) => [index('idx_parent_notif_link_recent').on(t.parentLinkId, t.sentAt)]
);

export const parentChangeRequests = sqliteTable('parent_change_requests', {
  id: text('id').primaryKey(),
  parentLinkId: text('parent_link_id')
    .notNull()
    .references(() => parentLinks.id, { onDelete: 'cascade' }),
  requestedBy: text('requested_by', {
    enum: ['student_app', 'parent_portal', 'admin'],
  }).notNull(),
  actionType: text('action_type', {
    enum: ['change_phone', 'change_frequency', 'unlink'],
  }).notNull(),
  newValueJson: text('new_value_json'),
  otpCodeHash: text('otp_code_hash'),
  status: text('status', {
    enum: ['pending', 'approved_by_parent', 'rejected', 'expired'],
  })
    .notNull()
    .default('pending'),
  expiresAt: text('expires_at').notNull(),
  createdAt: text('created_at')
    .notNull()
    .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
});

// -----------------------------------------------------------------------------
// Səhvimi tap — səhv cavabdan sonra başlayan qısa diaqnostika axını
// -----------------------------------------------------------------------------

export const mistakeDiagnoses = sqliteTable(
  'mistake_diagnoses',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => users.id, { onDelete: 'cascade' }),
    questionId: text('question_id')
      .notNull()
      .references(() => questions.id, { onDelete: 'cascade' }),
    topicId: text('topic_id')
      .notNull()
      .references(() => topics.id, { onDelete: 'cascade' }),
    subjectId: text('subject_id').notNull(),
    chosenAnswer: text('chosen_answer'),
    probeText: text('probe_text').notNull(),
    studentReply: text('student_reply'),
    stuckPoint: text('stuck_point'),
    explanationText: text('explanation_text'),
    status: text('status', { enum: ['probe', 'explained', 'resolved'] })
      .notNull()
      .default('probe'),
    createdAt: text('created_at')
      .notNull()
      .default(sql`(strftime('%Y-%m-%dT%H:%M:%SZ', 'now'))`),
    resolvedAt: text('resolved_at'),
  },
  (t) => [
    index('idx_mistake_diagnoses_user_status').on(t.userId, t.status),
    index('idx_mistake_diagnoses_user_topic').on(t.userId, t.topicId, t.status),
  ]
);
