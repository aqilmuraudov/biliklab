import { and, asc, desc, eq, gt, inArray, or, sql, type SQL } from 'drizzle-orm';
import { Hono } from 'hono';
import { createMiddleware } from 'hono/factory';
import { z } from 'zod';
import * as schema from '../db/schema';
import { AppError } from '../lib/errors';
import { requireAllowedAdminOrigin } from '../lib/turnstile';
import { createDb } from '../lib/user-mapper';
import { parseJsonBody } from '../lib/validation';
import { requireAuth } from '../middleware/auth';
import type { AppEnv } from '../types/env';

const subjectEnum = z.enum(['math', 'az_lang', 'english']);
const cardTypeEnum = z.enum(['concept', 'formula', 'example', 'tip', 'checkpoint']);
const questionTypeEnum = z.enum([
  'mcq',
  'open_numeric',
  'open_multi',
  'matching',
  'open_structured',
]);

const updateUserSchema = z.object({
  role: z.enum(['student', 'editor', 'admin']).optional(),
  grade: z.union([z.literal(9), z.literal(10), z.literal(11)]).optional(),
  examGroup: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4)]).optional(),
  proDays: z.number().int().min(0).max(365).nullable().optional(),
});

const createTopicSchema = z.object({
  subjectId: subjectEnum,
  unitId: z.string().min(1),
  titleAz: z.string().trim().min(2).max(160),
  summaryAz: z.string().trim().max(500).optional().nullable(),
  difficulty: z.number().int().min(1).max(3).default(1),
  estimatedMinutes: z.number().int().min(1).max(120).default(8),
  isFreePreview: z.boolean().default(false),
  isPublished: z.boolean().default(true),
});

const updateTopicSchema = z.object({
  titleAz: z.string().trim().min(2).max(160).optional(),
  summaryAz: z.string().trim().max(500).optional().nullable(),
  difficulty: z.number().int().min(1).max(3).optional(),
  estimatedMinutes: z.number().int().min(1).max(120).optional(),
  isFreePreview: z.boolean().optional(),
  isPublished: z.boolean().optional(),
});

const createLessonCardSchema = z.object({
  cardType: cardTypeEnum,
  titleAz: z.string().trim().min(1).max(160),
  bodyMarkdown: z.string().trim().min(1).max(8000),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

const updateLessonCardSchema = z.object({
  cardType: cardTypeEnum.optional(),
  titleAz: z.string().trim().min(1).max(160).optional(),
  bodyMarkdown: z.string().trim().min(1).max(8000).optional(),
  sortOrder: z.number().int().min(0).max(999).optional(),
});

const createQuestionSchema = z.object({
  subjectId: subjectEnum,
  topicId: z.string().min(1),
  grade: z.number().int().min(9).max(11).default(11),
  examStage: z.enum(['buraxilis', 'blok']).default('buraxilis'),
  questionType: questionTypeEnum.default('mcq'),
  difficulty: z.number().int().min(1).max(3).default(2),
  promptMarkdown: z.string().trim().min(2).max(4000),
  optionsJson: z.string().nullable().optional(),
  correctAnswerJson: z.string().min(1),
  solutionStepsJson: z.string().default('[]'),
  isPublished: z.boolean().default(true),
});

const updateQuestionSchema = z.object({
  promptMarkdown: z.string().trim().min(2).max(4000).optional(),
  difficulty: z.number().int().min(1).max(3).optional(),
  isPublished: z.boolean().optional(),
  isVerified: z.boolean().optional(),
  optionsJson: z.string().nullable().optional(),
  correctAnswerJson: z.string().min(1).optional(),
  solutionStepsJson: z.string().optional(),
});

const requireOwnerRole = createMiddleware<AppEnv>(async (c, next) => {
  if (c.get('role') !== 'admin') {
    throw new AppError(403, 'ADMIN_REQUIRED', 'Bu bölmə yalnız admin üçündür.');
  }
  await next();
});

function parseLimitParam(raw: string | undefined, fallback = 50): number {
  if (!raw) return fallback;
  const parsed = Number.parseInt(raw, 10);
  if (!Number.isFinite(parsed)) return fallback;
  return Math.min(100, Math.max(1, parsed));
}

function buildLikePattern(query: string): string {
  const escaped = query.trim().toLowerCase().replace(/[\\%_]/g, '\\$&');
  return `%${escaped}%`;
}

function assertValidJsonString(raw: string, fieldName: string): void {
  try {
    JSON.parse(raw);
  } catch {
    throw new AppError(400, 'INVALID_JSON_FIELD', `${fieldName} sahəsi düzgün JSON formatında deyil`);
  }
}

const AZ_CHAR_MAP: Record<string, string> = {
  ə: 'e',
  ı: 'i',
  ö: 'o',
  ü: 'u',
  ş: 's',
  ç: 'c',
  ğ: 'g',
};

function slugifyTitle(title: string): string {
  const transliterated = title
    .toLowerCase()
    .replace(/[əıöüşıçğ]/g, (ch) => AZ_CHAR_MAP[ch] ?? ch);
  const base = transliterated
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 60);
  return `${base || 'movzu'}-${crypto.randomUUID().slice(0, 6)}`;
}

export const adminDataRoutes = new Hono<AppEnv>();

adminDataRoutes.use('*', requireAllowedAdminOrigin, requireAuth, requireOwnerRole);

// -----------------------------------------------------------------------------
// 1. USERS, SUBSCRIPTIONS & PROMO REDEMPTIONS
// -----------------------------------------------------------------------------

adminDataRoutes.get('/users', async (c) => {
  const q = (c.req.query('q') ?? '').trim();
  const limit = parseLimitParam(c.req.query('limit'), 50);
  const db = createDb(c.env.DB);
  const nowIso = new Date().toISOString();

  let whereClause: SQL | undefined;
  if (q.length > 0) {
    const pattern = buildLikePattern(q);
    whereClause = or(
      sql`LOWER(${schema.users.fullName}) LIKE ${pattern} ESCAPE '\\'`,
      sql`LOWER(COALESCE(${schema.users.email}, '')) LIKE ${pattern} ESCAPE '\\'`,
      sql`LOWER(COALESCE(${schema.users.phone}, '')) LIKE ${pattern} ESCAPE '\\'`,
      sql`LOWER(${schema.users.studentUid}) LIKE ${pattern} ESCAPE '\\'`
    );
  }

  const userRows = await db
    .select({
      id: schema.users.id,
      studentUid: schema.users.studentUid,
      fullName: schema.users.fullName,
      email: schema.users.email,
      phone: schema.users.phone,
      grade: schema.users.grade,
      examGroup: schema.users.examGroup,
      role: schema.users.role,
      streakDays: schema.users.streakDays,
      totalXp: schema.users.totalXp,
      createdAt: schema.users.createdAt,
    })
    .from(schema.users)
    .where(whereClause)
    .orderBy(desc(schema.users.createdAt))
    .limit(limit)
    .all();

  const userIds = userRows.map((u) => u.id);
  const activeSubByUser = new Map<string, { plan: 'pro_monthly' | 'pro_yearly'; expiresAt: string }>();

  if (userIds.length > 0) {
    const subRows = await db
      .select({
        userId: schema.subscriptions.userId,
        plan: schema.subscriptions.plan,
        expiresAt: schema.subscriptions.expiresAt,
      })
      .from(schema.subscriptions)
      .where(
        and(
          inArray(schema.subscriptions.userId, userIds),
          inArray(schema.subscriptions.plan, ['pro_monthly', 'pro_yearly']),
          inArray(schema.subscriptions.status, ['active', 'grace_period']),
          gt(schema.subscriptions.expiresAt, nowIso)
        )
      )
      .orderBy(desc(schema.subscriptions.expiresAt), desc(schema.subscriptions.createdAt))
      .all();

    for (const sub of subRows) {
      if (!activeSubByUser.has(sub.userId) && (sub.plan === 'pro_monthly' || sub.plan === 'pro_yearly')) {
        activeSubByUser.set(sub.userId, { plan: sub.plan, expiresAt: sub.expiresAt });
      }
    }
  }

  const items = userRows.map((user) => {
    const activeSub = activeSubByUser.get(user.id);
    return {
      ...user,
      activePlan: activeSub ? activeSub.plan : ('free' as const),
      subscriptionExpiresAt: activeSub ? activeSub.expiresAt : null,
    };
  });

  return c.json({ items }, 200);
});

adminDataRoutes.patch('/users/:id', async (c) => {
  const id = c.req.param('id');
  const input = await parseJsonBody(c, updateUserSchema);

  if (id === c.get('userId') && input.role !== undefined && input.role !== 'admin') {
    throw new AppError(400, 'CANNOT_DEMOTE_SELF', 'Öz admin rolunu aşağı sala bilməzsən');
  }

  const db = createDb(c.env.DB);
  const existing = await db
    .select({ id: schema.users.id })
    .from(schema.users)
    .where(eq(schema.users.id, id))
    .get();

  if (!existing) {
    throw new AppError(404, 'USER_NOT_FOUND', 'İstifadəçi tapılmadı');
  }

  const nowIso = new Date().toISOString();
  const userUpdates: Partial<typeof schema.users.$inferInsert> = {};
  if (input.role !== undefined) userUpdates.role = input.role;
  if (input.grade !== undefined) userUpdates.grade = input.grade;
  if (input.examGroup !== undefined) userUpdates.examGroup = input.examGroup;

  if (Object.keys(userUpdates).length > 0) {
    userUpdates.updatedAt = nowIso;
    await db.update(schema.users).set(userUpdates).where(eq(schema.users.id, id));
  }

  if (input.proDays !== undefined && input.proDays !== null) {
    if (input.proDays === 0) {
      await db
        .update(schema.subscriptions)
        .set({ status: 'cancelled' })
        .where(
          and(
            eq(schema.subscriptions.userId, id),
            inArray(schema.subscriptions.status, ['active', 'grace_period'])
          )
        );
    } else {
      await db.insert(schema.subscriptions).values({
        id: `sub_admin_${crypto.randomUUID().slice(0, 8)}`,
        userId: id,
        plan: 'pro_monthly',
        status: 'active',
        provider: 'promo',
        externalRef: 'admin_grant',
        priceQepik: 0,
        startsAt: nowIso,
        expiresAt: new Date(Date.now() + input.proDays * 86_400_000).toISOString(),
        createdAt: nowIso,
      });
    }
  }

  return c.json({ updated: true, id }, 200);
});

adminDataRoutes.get('/promos', async (c) => {
  const db = createDb(c.env.DB);
  const items = await db
    .select({
      userId: schema.promoRedemptions.userId,
      studentUid: schema.users.studentUid,
      fullName: schema.users.fullName,
      code: schema.promoRedemptions.code,
      redeemedAt: schema.promoRedemptions.redeemedAt,
    })
    .from(schema.promoRedemptions)
    .innerJoin(schema.users, eq(schema.promoRedemptions.userId, schema.users.id))
    .orderBy(desc(schema.promoRedemptions.redeemedAt))
    .limit(50)
    .all();

  return c.json({ items }, 200);
});

// -----------------------------------------------------------------------------
// 2. TOPICS & LESSON CARDS
// -----------------------------------------------------------------------------

adminDataRoutes.get('/topics', async (c) => {
  const rawSubjectId = c.req.query('subjectId')?.trim();
  let subjectFilter: z.infer<typeof subjectEnum> | undefined;
  if (rawSubjectId) {
    const parsed = subjectEnum.safeParse(rawSubjectId);
    if (!parsed.success) {
      throw new AppError(400, 'INVALID_SUBJECT_ID', 'Yanlış fənn identifikatoru');
    }
    subjectFilter = parsed.data;
  }

  const db = createDb(c.env.DB);
  const topicWhere = subjectFilter ? eq(schema.topics.subjectId, subjectFilter) : undefined;
  const unitWhere = subjectFilter ? eq(schema.units.subjectId, subjectFilter) : undefined;

  const [topicRows, unitRows, cardCounts, questionCounts] = await Promise.all([
    db
      .select({
        id: schema.topics.id,
        unitId: schema.topics.unitId,
        subjectId: schema.topics.subjectId,
        titleAz: schema.topics.titleAz,
        slug: schema.topics.slug,
        summaryAz: schema.topics.summaryAz,
        difficulty: schema.topics.difficulty,
        estimatedMinutes: schema.topics.estimatedMinutes,
        isFreePreview: schema.topics.isFreePreview,
        isPublished: schema.topics.isPublished,
        sortOrder: schema.topics.sortOrder,
      })
      .from(schema.topics)
      .where(topicWhere)
      .orderBy(asc(schema.topics.sortOrder), asc(schema.topics.titleAz))
      .all(),
    db
      .select({
        id: schema.units.id,
        subjectId: schema.units.subjectId,
        titleAz: schema.units.titleAz,
      })
      .from(schema.units)
      .where(unitWhere)
      .orderBy(asc(schema.units.sortOrder), asc(schema.units.titleAz))
      .all(),
    db
      .select({
        topicId: schema.lessonCards.topicId,
        count: sql<number>`COUNT(*)`,
      })
      .from(schema.lessonCards)
      .groupBy(schema.lessonCards.topicId)
      .all(),
    db
      .select({
        topicId: schema.questions.topicId,
        count: sql<number>`COUNT(*)`,
      })
      .from(schema.questions)
      .groupBy(schema.questions.topicId)
      .all(),
  ]);

  const cardCountMap = new Map(cardCounts.map((row) => [row.topicId, row.count]));
  const questionCountMap = new Map(questionCounts.map((row) => [row.topicId, row.count]));

  const items = topicRows.map((row) => ({
    id: row.id,
    unitId: row.unitId,
    subjectId: row.subjectId,
    titleAz: row.titleAz,
    slug: row.slug,
    summaryAz: row.summaryAz,
    difficulty: row.difficulty,
    estimatedMinutes: row.estimatedMinutes,
    isFreePreview: row.isFreePreview === 1,
    isPublished: row.isPublished === 1,
    sortOrder: row.sortOrder,
    lessonCardCount: cardCountMap.get(row.id) ?? 0,
    questionCount: questionCountMap.get(row.id) ?? 0,
  }));

  return c.json({ items, units: unitRows }, 200);
});

adminDataRoutes.post('/topics', async (c) => {
  const input = await parseJsonBody(c, createTopicSchema);
  const db = createDb(c.env.DB);

  const unit = await db
    .select({ id: schema.units.id, subjectId: schema.units.subjectId })
    .from(schema.units)
    .where(eq(schema.units.id, input.unitId))
    .get();

  if (!unit) {
    throw new AppError(404, 'UNIT_NOT_FOUND', 'Seçilmiş bölmə tapılmadı');
  }
  if (unit.subjectId !== input.subjectId) {
    throw new AppError(400, 'SUBJECT_UNIT_MISMATCH', 'Bölmə seçilmiş fənnə aid deyil');
  }

  const maxSortRow = await db
    .select({ maxSort: sql<number | null>`MAX(${schema.topics.sortOrder})` })
    .from(schema.topics)
    .where(eq(schema.topics.unitId, input.unitId))
    .get();

  const id = `topic_cms_${crypto.randomUUID().slice(0, 8)}`;
  const slug = slugifyTitle(input.titleAz);

  await db.insert(schema.topics).values({
    id,
    unitId: input.unitId,
    subjectId: input.subjectId,
    titleAz: input.titleAz,
    slug,
    summaryAz: input.summaryAz && input.summaryAz.length > 0 ? input.summaryAz : null,
    difficulty: input.difficulty,
    estimatedMinutes: input.estimatedMinutes,
    isFreePreview: input.isFreePreview ? 1 : 0,
    isPublished: input.isPublished ? 1 : 0,
    sortOrder: (maxSortRow?.maxSort ?? -1) + 1,
  });

  return c.json({ id, created: true }, 201);
});

adminDataRoutes.patch('/topics/:id', async (c) => {
  const id = c.req.param('id');
  const input = await parseJsonBody(c, updateTopicSchema);
  const db = createDb(c.env.DB);

  const existing = await db
    .select({ id: schema.topics.id })
    .from(schema.topics)
    .where(eq(schema.topics.id, id))
    .get();

  if (!existing) {
    throw new AppError(404, 'TOPIC_NOT_FOUND', 'Mövzu tapılmadı');
  }

  const updates: Partial<typeof schema.topics.$inferInsert> = {};
  if (input.titleAz !== undefined) updates.titleAz = input.titleAz;
  if (input.summaryAz !== undefined) {
    updates.summaryAz = input.summaryAz && input.summaryAz.length > 0 ? input.summaryAz : null;
  }
  if (input.difficulty !== undefined) updates.difficulty = input.difficulty;
  if (input.estimatedMinutes !== undefined) updates.estimatedMinutes = input.estimatedMinutes;
  if (input.isFreePreview !== undefined) updates.isFreePreview = input.isFreePreview ? 1 : 0;
  if (input.isPublished !== undefined) updates.isPublished = input.isPublished ? 1 : 0;

  if (Object.keys(updates).length > 0) {
    await db.update(schema.topics).set(updates).where(eq(schema.topics.id, id));
  }

  return c.json({ id, updated: true }, 200);
});

adminDataRoutes.delete('/topics/:id', async (c) => {
  const id = c.req.param('id');
  const db = createDb(c.env.DB);

  const existing = await db
    .select({ id: schema.topics.id })
    .from(schema.topics)
    .where(eq(schema.topics.id, id))
    .get();

  if (!existing) {
    throw new AppError(404, 'TOPIC_NOT_FOUND', 'Mövzu tapılmadı');
  }

  await db.delete(schema.topics).where(eq(schema.topics.id, id));

  return c.json({ id, deleted: true }, 200);
});

adminDataRoutes.get('/topics/:topicId/lesson-cards', async (c) => {
  const topicId = c.req.param('topicId');
  const db = createDb(c.env.DB);

  const topic = await db
    .select({ id: schema.topics.id })
    .from(schema.topics)
    .where(eq(schema.topics.id, topicId))
    .get();

  if (!topic) {
    throw new AppError(404, 'TOPIC_NOT_FOUND', 'Mövzu tapılmadı');
  }

  const items = await db
    .select({
      id: schema.lessonCards.id,
      topicId: schema.lessonCards.topicId,
      cardType: schema.lessonCards.cardType,
      titleAz: schema.lessonCards.titleAz,
      bodyMarkdown: schema.lessonCards.bodyMarkdown,
      sortOrder: schema.lessonCards.sortOrder,
    })
    .from(schema.lessonCards)
    .where(eq(schema.lessonCards.topicId, topicId))
    .orderBy(asc(schema.lessonCards.sortOrder))
    .all();

  return c.json({ items }, 200);
});

adminDataRoutes.post('/topics/:topicId/lesson-cards', async (c) => {
  const topicId = c.req.param('topicId');
  const input = await parseJsonBody(c, createLessonCardSchema);
  const db = createDb(c.env.DB);

  const topic = await db
    .select({ id: schema.topics.id })
    .from(schema.topics)
    .where(eq(schema.topics.id, topicId))
    .get();

  if (!topic) {
    throw new AppError(404, 'TOPIC_NOT_FOUND', 'Mövzu tapılmadı');
  }

  let sortOrder = input.sortOrder;
  if (sortOrder === undefined) {
    const maxSortRow = await db
      .select({ maxSort: sql<number | null>`MAX(${schema.lessonCards.sortOrder})` })
      .from(schema.lessonCards)
      .where(eq(schema.lessonCards.topicId, topicId))
      .get();
    sortOrder = (maxSortRow?.maxSort ?? -1) + 1;
  }

  const id = `card_cms_${crypto.randomUUID().slice(0, 8)}`;

  await db.insert(schema.lessonCards).values({
    id,
    topicId,
    cardType: input.cardType,
    titleAz: input.titleAz,
    bodyMarkdown: input.bodyMarkdown,
    sortOrder,
  });

  return c.json({ id, created: true }, 201);
});

adminDataRoutes.patch('/lesson-cards/:id', async (c) => {
  const id = c.req.param('id');
  const input = await parseJsonBody(c, updateLessonCardSchema);
  const db = createDb(c.env.DB);

  const existing = await db
    .select({ id: schema.lessonCards.id })
    .from(schema.lessonCards)
    .where(eq(schema.lessonCards.id, id))
    .get();

  if (!existing) {
    throw new AppError(404, 'LESSON_CARD_NOT_FOUND', 'Dərs kartı tapılmadı');
  }

  const updates: Partial<typeof schema.lessonCards.$inferInsert> = {};
  if (input.cardType !== undefined) updates.cardType = input.cardType;
  if (input.titleAz !== undefined) updates.titleAz = input.titleAz;
  if (input.bodyMarkdown !== undefined) updates.bodyMarkdown = input.bodyMarkdown;
  if (input.sortOrder !== undefined) updates.sortOrder = input.sortOrder;

  if (Object.keys(updates).length > 0) {
    await db.update(schema.lessonCards).set(updates).where(eq(schema.lessonCards.id, id));
  }

  return c.json({ id, updated: true }, 200);
});

adminDataRoutes.delete('/lesson-cards/:id', async (c) => {
  const id = c.req.param('id');
  const db = createDb(c.env.DB);

  const existing = await db
    .select({ id: schema.lessonCards.id })
    .from(schema.lessonCards)
    .where(eq(schema.lessonCards.id, id))
    .get();

  if (!existing) {
    throw new AppError(404, 'LESSON_CARD_NOT_FOUND', 'Dərs kartı tapılmadı');
  }

  await db.delete(schema.lessonCards).where(eq(schema.lessonCards.id, id));

  return c.json({ id, deleted: true }, 200);
});

// -----------------------------------------------------------------------------
// 3. QUESTIONS
// -----------------------------------------------------------------------------

adminDataRoutes.get('/questions', async (c) => {
  const rawSubjectId = c.req.query('subjectId')?.trim();
  const topicId = c.req.query('topicId')?.trim();
  const q = (c.req.query('q') ?? '').trim();
  const limit = parseLimitParam(c.req.query('limit'), 50);

  const conditions: SQL[] = [];
  if (rawSubjectId) {
    const parsed = subjectEnum.safeParse(rawSubjectId);
    if (!parsed.success) {
      throw new AppError(400, 'INVALID_SUBJECT_ID', 'Yanlış fənn identifikatoru');
    }
    conditions.push(eq(schema.questions.subjectId, parsed.data));
  }
  if (topicId) {
    conditions.push(eq(schema.questions.topicId, topicId));
  }
  if (q.length > 0) {
    const pattern = buildLikePattern(q);
    conditions.push(sql`LOWER(${schema.questions.promptMarkdown}) LIKE ${pattern} ESCAPE '\\'`);
  }

  const db = createDb(c.env.DB);
  const rows = await db
    .select({
      id: schema.questions.id,
      subjectId: schema.questions.subjectId,
      topicId: schema.questions.topicId,
      grade: schema.questions.grade,
      examStage: schema.questions.examStage,
      questionType: schema.questions.questionType,
      difficulty: schema.questions.difficulty,
      promptMarkdown: schema.questions.promptMarkdown,
      optionsJson: schema.questions.optionsJson,
      correctAnswerJson: schema.questions.correctAnswerJson,
      solutionStepsJson: schema.questions.solutionStepsJson,
      isDiagnostic: schema.questions.isDiagnostic,
      isPublished: schema.questions.isPublished,
      isVerified: schema.questions.isVerified,
      createdAt: schema.questions.createdAt,
    })
    .from(schema.questions)
    .where(conditions.length > 0 ? and(...conditions) : undefined)
    .orderBy(desc(schema.questions.createdAt), desc(schema.questions.id))
    .limit(limit)
    .all();

  const items = rows.map((row) => ({
    ...row,
    isDiagnostic: row.isDiagnostic === 1,
    isPublished: row.isPublished === 1,
    isVerified: row.isVerified === 1,
  }));

  return c.json({ items }, 200);
});

adminDataRoutes.post('/questions', async (c) => {
  const input = await parseJsonBody(c, createQuestionSchema);

  if (input.optionsJson !== undefined && input.optionsJson !== null) {
    assertValidJsonString(input.optionsJson, 'optionsJson');
  }
  assertValidJsonString(input.correctAnswerJson, 'correctAnswerJson');
  assertValidJsonString(input.solutionStepsJson, 'solutionStepsJson');

  const db = createDb(c.env.DB);
  const topic = await db
    .select({ id: schema.topics.id, subjectId: schema.topics.subjectId })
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
    isDiagnostic: 0,
    diagnosticTier: null,
    promptMarkdown: input.promptMarkdown,
    mediaR2Key: null,
    optionsJson: input.optionsJson ?? null,
    correctAnswerJson: input.correctAnswerJson,
    solutionStepsJson: input.solutionStepsJson,
    distractorNotesJson: null,
    dimPoints: 1.0,
    isVerified: 1,
    isPublished: input.isPublished ? 1 : 0,
    createdAt: nowIso,
  });

  return c.json({ id, created: true }, 201);
});

adminDataRoutes.patch('/questions/:id', async (c) => {
  const id = c.req.param('id');
  const input = await parseJsonBody(c, updateQuestionSchema);

  if (input.optionsJson !== undefined && input.optionsJson !== null) {
    assertValidJsonString(input.optionsJson, 'optionsJson');
  }
  if (input.correctAnswerJson !== undefined) {
    assertValidJsonString(input.correctAnswerJson, 'correctAnswerJson');
  }
  if (input.solutionStepsJson !== undefined) {
    assertValidJsonString(input.solutionStepsJson, 'solutionStepsJson');
  }

  const db = createDb(c.env.DB);
  const existing = await db
    .select({ id: schema.questions.id })
    .from(schema.questions)
    .where(eq(schema.questions.id, id))
    .get();

  if (!existing) {
    throw new AppError(404, 'QUESTION_NOT_FOUND', 'Sual tapılmadı');
  }

  const updates: Partial<typeof schema.questions.$inferInsert> = {};
  if (input.promptMarkdown !== undefined) updates.promptMarkdown = input.promptMarkdown;
  if (input.difficulty !== undefined) updates.difficulty = input.difficulty;
  if (input.isPublished !== undefined) updates.isPublished = input.isPublished ? 1 : 0;
  if (input.isVerified !== undefined) updates.isVerified = input.isVerified ? 1 : 0;
  if (input.optionsJson !== undefined) updates.optionsJson = input.optionsJson;
  if (input.correctAnswerJson !== undefined) updates.correctAnswerJson = input.correctAnswerJson;
  if (input.solutionStepsJson !== undefined) updates.solutionStepsJson = input.solutionStepsJson;

  if (Object.keys(updates).length > 0) {
    await db.update(schema.questions).set(updates).where(eq(schema.questions.id, id));
  }

  return c.json({ id, updated: true }, 200);
});

adminDataRoutes.delete('/questions/:id', async (c) => {
  const id = c.req.param('id');
  const db = createDb(c.env.DB);

  const existing = await db
    .select({ id: schema.questions.id })
    .from(schema.questions)
    .where(eq(schema.questions.id, id))
    .get();

  if (!existing) {
    throw new AppError(404, 'QUESTION_NOT_FOUND', 'Sual tapılmadı');
  }

  await db.delete(schema.questions).where(eq(schema.questions.id, id));

  return c.json({ id, deleted: true }, 200);
});
