import {
  SUBJECT_IDS,
  SUBJECT_META,
  adminCreateQuestionSchema,
  type AdminOverviewDto,
  type ExamGroup,
  type Grade,
} from '@biliklab/shared';
import { and, desc, eq, gt, inArray, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { z } from 'zod';
import * as schema from '../db/schema';
import { getBakuDateString } from '../lib/activity';
import { AppError } from '../lib/errors';
import { createDb } from '../lib/user-mapper';
import { parseJsonBody } from '../lib/validation';
import { requireAuth } from '../middleware/auth';
import { rateLimit } from '../middleware/rateLimit';
import { requireAllowedAdminOrigin } from '../lib/turnstile';
import { runAdminAssistant } from '../lib/admin-assistant';
import {
  appendTusiSettings, defaultTusiSettings, getTusiAvailableModels, normalizeTusiConfig,
  readTusiSettings, readTusiSettingsHistory, tusiKnowledgePreviewSchema, tusiSettingsUpdateSchema,
  TUSI_SECURITY_RESPONSE_REMINDER, TUSI_SECURITY_RULES,
} from '../lib/tusi-settings';
import { buildTusiSystemPrompt, loadVerifiedKnowledgeForPrompt, type StudentContext } from './ai';
import { adminDataRoutes } from './admin-data';
import type { AppEnv } from '../types/env';

export const requireAdmin = createMiddleware<AppEnv>(async (c, next) => {
  const role = c.get('role');
  if (role !== 'admin' && role !== 'editor') {
    throw new AppError(403, 'ADMIN_REQUIRED', 'Bu bölmə yalnız admin/redaktor üçündür');
  }
  await next();
});

export const adminRoutes = new Hono<AppEnv>();

adminRoutes.route('/data', adminDataRoutes);

const requireOwnerRole = createMiddleware<AppEnv>(async (c, next) => {
  if (c.get('role') !== 'admin') {
    throw new AppError(403, 'ADMIN_REQUIRED', 'Bu bölmə yalnız admin üçündür.');
  }
  await next();
});

const codeWorkerInput = z.object({
  task: z.string().trim().min(1).max(4000),
  files: z.array(z.string().trim().max(240).regex(
    /^(?:apps\/(?:api|web)\/src|apps\/mobile\/(?:app|src)|packages\/shared\/src)\/(?:[\w.()\[\]-]+\/)*[\w.()\[\]-]+\.(?:tsx?|jsx?|css)$/,
  ).refine((file) => !file.split('/').some((part) => part === '.' || part === '..'))).min(1).max(5),
});

const codeWorkerUrl = 'https://github.com/aqilmuraudov/biliklab/actions';

adminRoutes.post('/code-workflow', requireAllowedAdminOrigin, requireAuth, requireOwnerRole,
  rateLimit({ keyPrefix: 'admin-code-workflow', limit: 3, windowSeconds: 300 }), async (c) => {
    const input = await parseJsonBody(c, codeWorkerInput);
    if (!c.env.CODE_WORKER_GITHUB_TOKEN) {
      throw new AppError(503, 'CODE_WORKER_NOT_CONFIGURED', 'Birbaşa göndəriş üçün GitHub bağlantısı qurulmayıb. İş axınını GitHub-da başlada bilərsən.');
    }
    let response: Response;
    try {
      response = await fetch('https://api.github.com/repos/aqilmuraudov/biliklab/actions/workflows/tusi-code-worker.yml/dispatches', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${c.env.CODE_WORKER_GITHUB_TOKEN}`,
          Accept: 'application/vnd.github+json',
          'Content-Type': 'application/json',
          'User-Agent': 'Tusi-Admin',
          'X-GitHub-Api-Version': '2026-03-10',
        },
        body: JSON.stringify({ ref: 'main', inputs: { task: input.task, files: input.files.join(',') } }),
        signal: AbortSignal.timeout(10000),
      });
    } catch {
      throw new AppError(502, 'CODE_WORKER_UNAVAILABLE', 'GitHub-a qoşulmaq alınmadı. Təkrar göndərməzdən əvvəl iş axınlarına bax.');
    }
    if (!response.ok) {
      throw new AppError(502, 'CODE_WORKER_UNAVAILABLE', 'GitHub tapşırığı qəbul etmədi.');
    }
    const data = response.status === 204 ? null : await response.json() as { workflow_run_id?: number };
    return c.json({
      url: data?.workflow_run_id ? `${codeWorkerUrl}/runs/${data.workflow_run_id}` : `${codeWorkerUrl}/workflows/tusi-code-worker.yml`,
    });
  });

adminRoutes.get('/tusi-settings', requireAllowedAdminOrigin, requireAuth, requireOwnerRole, async (c) => {
  const history = await readTusiSettingsHistory(c.env.DB);
  return c.json({
    current: history[0] ?? defaultTusiSettings,
    history,
    defaults: defaultTusiSettings,
    modelAvailability: getTusiAvailableModels(c.env),
    enforcement: { systemGuard: TUSI_SECURITY_RULES, responseGuard: TUSI_SECURITY_RESPONSE_REMINDER },
  });
});

adminRoutes.patch('/tusi-settings', requireAllowedAdminOrigin, requireAuth, requireOwnerRole, async (c) => {
  const input = await parseJsonBody(c, tusiSettingsUpdateSchema);
  const revision = await appendTusiSettings(c.env.DB, input.teachingGuidance, c.get('userId'), input.expectedRevision, input.config);
  if (!revision) {
    throw new AppError(409, 'TUSI_SETTINGS_CHANGED', 'Ayarlar artıq dəyişib. Yeniləyib yenidən yoxla.');
  }
  return c.json(revision);
});

const knowledgePreviewInput = tusiKnowledgePreviewSchema.extend({
  query: z.string().trim().max(500).default(''),
});

const previewStudent: StudentContext = {
  profile: { fullName: 'Nümunə şagird', firstName: 'Nümunə', grade: 9, examGroup: 1,
    targetScore: 225, dailyGoalMinutes: 20, streakDays: 3, totalXp: 150 },
  subjectLevels: [{ subjectId: 'math', subjectNameAz: 'Riyaziyyat', placementLevel: 'foundation', diagnosticScorePct: 50 }],
  weakTopics: [{ titleAz: 'Tənliklər', masteryScore: 52, lessonCompleted: 0, updatedAt: '2026-01-01' }],
  strongTopics: [],
  recentAttempts: [{ mode: 'exam_simulation', correctCount: 5, wrongCount: 3, dimScoreTotal: null, completedAt: null }],
  memory: { summaryText: 'Nümunə şagird ifadələrin sadələşdirilməsini məşq edib.', lastTopics: ['Tənliklər'], messageCount: 3 },
  recentTurns: [],
};
const promptPreviewInput = tusiSettingsUpdateSchema.pick({ teachingGuidance: true, config: true }).extend({
  mode: z.enum(['concept_qa', 'hint']).default('concept_qa'),
  query: z.string().trim().max(500).default(''),
});

adminRoutes.post('/tusi-prompt-preview', requireAllowedAdminOrigin, requireAuth, requireOwnerRole, async (c) => {
  const input = await parseJsonBody(c, promptPreviewInput);
  const config = normalizeTusiConfig(input.config);
  const question = input.mode === 'hint' ? {
    id: 'preview', promptMarkdown: '2x + 3 = 11 tənliyini həll et.',
    solutionSteps: ['Tənliyin hər iki tərəfindən 3 çıx.'], distractorNotes: null,
  } : null;
  const knowledge = input.query
    ? await loadVerifiedKnowledgeForPrompt(createDb(c.env.DB), input.query, ['math'], config.knowledge)
    : [];
  const prompt = buildTusiSystemPrompt(previewStudent, {
    interactionType: input.mode, userPrompt: input.query || 'Tənliyi sadə dillə izah et.',
    questionId: question?.id,
  }, question, knowledge, input.teachingGuidance, config);
  return c.json({ prompt });
});

adminRoutes.post('/tusi-knowledge-preview', requireAllowedAdminOrigin, requireAuth, requireOwnerRole, async (c) => {
  const input = await parseJsonBody(c, knowledgePreviewInput);
  const db = createDb(c.env.DB);
  const config = input.config ? normalizeTusiConfig(input.config) : (await readTusiSettings(c.env.DB)).config;
  const [matches, verified] = await Promise.all([
    input.query ? loadVerifiedKnowledgeForPrompt(db, input.query, [], input.knowledge ?? config.knowledge) : [],
    db.select({
      subjectId: schema.knowledgeDocuments.subjectId,
      documents: sql<number>`COUNT(DISTINCT ${schema.knowledgeDocuments.id})`,
      chunks: sql<number>`COUNT(${schema.knowledgeChunks.id})`,
    }).from(schema.knowledgeDocuments).leftJoin(schema.knowledgeChunks, and(
      eq(schema.knowledgeChunks.documentId, schema.knowledgeDocuments.id),
      eq(schema.knowledgeChunks.isVerified, 1),
    )).where(eq(schema.knowledgeDocuments.status, 'verified'))
      .groupBy(schema.knowledgeDocuments.subjectId).all(),
  ]);
  return c.json({
    query: input.query,
    matches,
    subjects: SUBJECT_IDS.map((id) => {
      const row = verified.find((item) => item.subjectId === id);
      return { id, title: SUBJECT_META[id].nameAz, documents: row?.documents ?? 0, chunks: row?.chunks ?? 0 };
    }),
    context: [
      { label: 'Bilik kitabxanası', description: 'Təsdiqli sənədlər və mövzu üzrə seçilən hissələr.' },
      { label: 'Şagird profili və nəticələri', description: 'Sinif, imtahan qrupu, hədəflər, fənn səviyyəsi, mövzu ustalığı və son məşqlər.' },
      { label: 'Söhbət yaddaşı', description: 'Eyni şagirdin son mesajları və yaddaş xülasəsi. Burada digər şəxslərin söhbət mətnləri göstərilmir.' },
      { label: 'Sual konteksti', description: 'Məşq rejimində cari sualın mətni, ilk həll addımı və yanlış variant izahı.' },
      { label: 'Modelin daxili biliyi', description: 'Seçilmiş modelin əvvəlcədən öyrəndiyi biliklər. Paneldən modelin özünü, təlimatı və ona əlavə edilən materialları idarə edə bilərsən.' },
    ],
  });
});

const assistantInput = z.object({
  mode: z.enum(['chat', 'research', 'code']).default('chat'),
  codeContext: z.string().max(40000).optional(),
  messages: z.array(z.object({
    role: z.enum(['user', 'assistant']),
    content: z.string().trim().min(1).max(4000),
  })).min(1).max(12),
});

adminRoutes.post('/assistant', requireAllowedAdminOrigin, requireAuth, requireOwnerRole,
  rateLimit({ keyPrefix: 'admin-assistant', limit: 12, windowSeconds: 60 }), async (c) => {
    const input = await parseJsonBody(c, assistantInput);
    if (input.messages[input.messages.length - 1]?.role !== 'user') {
      throw new AppError(400, 'INVALID_MESSAGE', 'Son mesaj istifadəçidən gəlməlidir.');
    }
    return c.json(await runAdminAssistant(c.env, input));
  });

adminRoutes.get('/overview', requireAuth, requireAdmin, async (c) => {
  const db = createDb(c.env.DB);
  const nowIso = new Date().toISOString();
  const todayBaku = getBakuDateString(0);

  const [
    usersCountRow,
    activeProRow,
    verifiedParentRow,
    lockedParentRow,
    topicsCountRow,
    questionsCountRow,
    examsCountRow,
    aiTodayRow,
    recentUserRows,
  ] = await Promise.all([
    db.select({ count: sql<number>`COUNT(*)` }).from(schema.users).get(),
    db
      .select({ count: sql<number>`COUNT(DISTINCT ${schema.subscriptions.userId})` })
      .from(schema.subscriptions)
      .where(
        and(
          inArray(schema.subscriptions.plan, ['pro_monthly', 'pro_yearly']),
          inArray(schema.subscriptions.status, ['active', 'grace_period']),
          gt(schema.subscriptions.expiresAt, nowIso)
        )
      )
      .get(),
    db
      .select({ count: sql<number>`COUNT(*)` })
      .from(schema.parentLinks)
      .where(eq(schema.parentLinks.isVerified, 1))
      .get(),
    db
      .select({ count: sql<number>`COUNT(*)` })
      .from(schema.parentLinks)
      .where(eq(schema.parentLinks.isLocked, 1))
      .get(),
    db.select({ count: sql<number>`COUNT(*)` }).from(schema.topics).get(),
    db.select({ count: sql<number>`COUNT(*)` }).from(schema.questions).get(),
    db.select({ count: sql<number>`COUNT(*)` }).from(schema.exams).get(),
    db
      .select({ count: sql<number>`COUNT(*)` })
      .from(schema.aiInteractions)
      .where(sql`date(${schema.aiInteractions.createdAt}, '+4 hours') = ${todayBaku}`)
      .get(),
    db
      .select({
        id: schema.users.id,
        studentUid: schema.users.studentUid,
        fullName: schema.users.fullName,
        grade: schema.users.grade,
        examGroup: schema.users.examGroup,
        streakDays: schema.users.streakDays,
        totalXp: schema.users.totalXp,
        parentIsLocked: schema.parentLinks.isLocked,
        createdAt: schema.users.createdAt,
      })
      .from(schema.users)
      .leftJoin(schema.parentLinks, eq(schema.users.id, schema.parentLinks.userId))
      .orderBy(desc(schema.users.createdAt))
      .limit(20)
      .all(),
  ]);

  const overview: AdminOverviewDto = {
    totalUsers: usersCountRow?.count ?? 0,
    activeProUsers: activeProRow?.count ?? 0,
    verifiedParentLinks: verifiedParentRow?.count ?? 0,
    lockedParentLinks: lockedParentRow?.count ?? 0,
    totalTopics: topicsCountRow?.count ?? 0,
    totalQuestions: questionsCountRow?.count ?? 0,
    totalExams: examsCountRow?.count ?? 0,
    aiInteractionsToday: aiTodayRow?.count ?? 0,
    recentUsers: recentUserRows.map((row) => ({
      id: row.id,
      studentUid: row.studentUid,
      fullName: row.fullName,
      grade: row.grade as Grade,
      examGroup: row.examGroup as ExamGroup,
      streakDays: row.streakDays,
      totalXp: row.totalXp,
      parentLocked: row.parentIsLocked === 1,
      createdAt: row.createdAt,
    })),
  };

  return c.json(overview, 200);
});

adminRoutes.get('/questions', requireAuth, requireAdmin, async (c) => {
  const db = createDb(c.env.DB);
  const rows = await db
    .select({
      id: schema.questions.id,
      subjectId: schema.questions.subjectId,
      topicId: schema.questions.topicId,
      questionType: schema.questions.questionType,
      difficulty: schema.questions.difficulty,
      promptMarkdown: schema.questions.promptMarkdown,
      isDiagnostic: schema.questions.isDiagnostic,
      isPublished: schema.questions.isPublished,
      createdAt: schema.questions.createdAt,
    })
    .from(schema.questions)
    .orderBy(desc(schema.questions.createdAt), desc(schema.questions.id))
    .limit(50)
    .all();

  const items = rows.map((row) => ({
    id: row.id,
    subjectId: row.subjectId,
    topicId: row.topicId,
    questionType: row.questionType,
    difficulty: row.difficulty,
    promptMarkdown: row.promptMarkdown,
    isDiagnostic: row.isDiagnostic === 1,
    isPublished: row.isPublished === 1,
    createdAt: row.createdAt,
  }));

  return c.json(items, 200);
});

adminRoutes.post('/questions', requireAuth, requireAdmin, async (c) => {
  const input = await parseJsonBody(c, adminCreateQuestionSchema);
  const db = createDb(c.env.DB);

  const topic = await db
    .select({
      id: schema.topics.id,
      subjectId: schema.topics.subjectId,
    })
    .from(schema.topics)
    .where(eq(schema.topics.id, input.topicId))
    .get();

  if (!topic) {
    throw new AppError(404, 'TOPIC_NOT_FOUND', 'Seçilmiş mövzu tapılmadı');
  }

  if (topic.subjectId !== input.subjectId) {
    throw new AppError(400, 'SUBJECT_TOPIC_MISMATCH', 'Mövzu seçilmiş fənnə aid deyil');
  }

  const id = `q_cms_${crypto.randomUUID().slice(0, 8)}`;
  const nowIso = new Date().toISOString();

  await db.insert(schema.questions).values({
    id,
    subjectId: input.subjectId,
    topicId: input.topicId,
    passageId: null,
    grade: input.grade,
    examStage: input.examStage,
    questionType: input.questionType,
    difficulty: input.difficulty,
    isDiagnostic: input.isDiagnostic ? 1 : 0,
    diagnosticTier: input.isDiagnostic ? (input.diagnosticTier ?? 2) : null,
    promptMarkdown: input.promptMarkdown,
    mediaR2Key: null,
    optionsJson: input.options ? JSON.stringify(input.options) : null,
    correctAnswerJson: JSON.stringify(input.correctAnswer),
    solutionStepsJson: JSON.stringify(input.solutionSteps),
    distractorNotesJson: input.distractorNotes ? JSON.stringify(input.distractorNotes) : null,
    dimPoints: input.dimPoints,
    isVerified: 1,
    isPublished: 1,
    createdAt: nowIso,
  });

  return c.json({ id, created: true }, 201);
});
