import {
  type ExamGroup,
  type Grade,
  initParentLinkSchema,
  maskAzerbaijanPhone,
  parentChangeRequestSchema,
  type ParentLinkStatus,
  type ParentPortalReportDto,
  parentPortalSettingsSchema,
  type SubjectId,
  verifyParentOtpSchema,
  whatsappInboundWebhookSchema,
} from '@biliklab/shared';
import { and, asc, desc, eq, gte, lt } from 'drizzle-orm';
import { Hono } from 'hono';
import * as schema from '../db/schema';
import { getBakuDateString } from '../lib/activity';
import {
  constantTimeStringEqual,
  generateOtp6,
  generateSecureToken,
  hashSecret,
  verifyMetaWebhookSignature,
  verifySecret,
} from '../lib/crypto';
import { AppError } from '../lib/errors';
import { createDb, type Database } from '../lib/user-mapper';
import { parseJsonBody } from '../lib/validation';
import { requireAuth } from '../middleware/auth';
import type { AppEnv } from '../types/env';

const OTP_TTL_MS = 15 * 60 * 1000; // 15 minutes
const CHANGE_REQUEST_TTL_MS = 24 * 60 * 60 * 1000; // 24 hours
const ATTEMPT_LIMIT = 5;
const ATTEMPT_WINDOW_MS = 15 * 60 * 1000; // 15 minutes

interface AttemptBucket {
  count: number;
  resetAt: number;
}

async function readAttemptBucket(kv: KVNamespace, key: string): Promise<AttemptBucket | null> {
  const now = Date.now();
  const raw = await kv.get(key);
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw) as Partial<AttemptBucket>;
    if (
      typeof parsed.count === 'number' &&
      typeof parsed.resetAt === 'number' &&
      parsed.resetAt > now
    ) {
      return { count: parsed.count, resetAt: parsed.resetAt };
    }
  } catch {
    return null;
  }
  return null;
}

async function ensureWithinAttemptLimit(kv: KVNamespace, key: string): Promise<void> {
  try {
    const bucket = await readAttemptBucket(kv, key);
    if (bucket && bucket.count >= ATTEMPT_LIMIT) {
      throw new AppError(
        429,
        'TOO_MANY_ATTEMPTS',
        'Çox sayda yanlış cəhd edildi. 15 dəqiqə sonra yenidən yoxlayın.'
      );
    }
  } catch (err) {
    if (err instanceof AppError) throw err;
    console.warn('Attempt limit KV read error:', err);
  }
}

async function recordFailedAttempt(kv: KVNamespace, key: string): Promise<void> {
  try {
    const now = Date.now();
    const existing = await readAttemptBucket(kv, key);
    const next: AttemptBucket = existing
      ? { count: existing.count + 1, resetAt: existing.resetAt }
      : { count: 1, resetAt: now + ATTEMPT_WINDOW_MS };
    const expirationTtl = Math.max(60, Math.ceil((next.resetAt - now) / 1000));
    await kv.put(key, JSON.stringify(next), { expirationTtl });
  } catch (err) {
    console.warn('Attempt limit KV write error:', err);
  }
}

async function clearAttemptLimit(kv: KVNamespace, key: string): Promise<void> {
  try {
    await kv.delete(key);
  } catch (err) {
    console.warn('Attempt limit KV delete error:', err);
  }
}

type ParentLinkRow = typeof schema.parentLinks.$inferSelect;

function toParentLinkStatus(row: ParentLinkRow): ParentLinkStatus {
  return {
    id: row.id,
    studentUid: row.studentUid,
    parentName: row.parentName,
    parentPhoneMasked: maskAzerbaijanPhone(row.parentPhoneE164),
    verificationMethod: row.verificationMethod,
    isVerified: row.isVerified === 1,
    isLocked: row.isLocked === 1,
    reportFrequency: row.reportFrequency,
    notifyInactivityDays: row.notifyInactivityDays,
    parentPortalPath: `/p/${row.parentPortalToken}`,
    verifiedAt: row.verifiedAt,
    lockedAt: row.lockedAt,
  };
}

export const parentRoutes = new Hono<AppEnv>();

parentRoutes.get('/status', requireAuth, async (c) => {
  const db = createDb(c.env.DB);
  const userId = c.get('userId');

  const link = await db
    .select()
    .from(schema.parentLinks)
    .where(eq(schema.parentLinks.userId, userId))
    .get();

  const payload: ParentLinkStatus | null = link ? toParentLinkStatus(link) : null;
  return c.json(payload, 200);
});

parentRoutes.post('/init', requireAuth, async (c) => {
  const input = await parseJsonBody(c, initParentLinkSchema);
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const studentUid = c.get('studentUid');
  const nowIso = new Date().toISOString();

  const existing = await db
    .select()
    .from(schema.parentLinks)
    .where(eq(schema.parentLinks.userId, userId))
    .get();

  if (existing && existing.isLocked === 1) {
    throw new AppError(
      403,
      'PARENT_LINK_LOCKED',
      'Valideyn nəzarəti artıq təsdiqlənib və kilidlənib. Dəyişiklik üçün Valideyn PIN-i tələb olunur.'
    );
  }

  const otp = generateOtp6();
  const otpHash = await hashSecret(otp);
  const expiresAt = new Date(Date.now() + OTP_TTL_MS).toISOString();

  let savedLink: ParentLinkRow | undefined;

  if (existing) {
    savedLink = await db
      .update(schema.parentLinks)
      .set({
        parentName: input.parentName,
        parentPhoneE164: input.parentPhoneE164,
        verificationMethod: input.verificationMethod,
        verificationCodeHash: otpHash,
        verificationExpiresAt: expiresAt,
        isVerified: 0,
        isLocked: 0,
        reportFrequency: input.reportFrequency,
        notifyInactivityDays: input.notifyInactivityDays,
        updatedAt: nowIso,
      })
      .where(eq(schema.parentLinks.id, existing.id))
      .returning()
      .get();
  } else {
    const linkId = crypto.randomUUID();
    const portalToken = generateSecureToken(24);
    savedLink = await db
      .insert(schema.parentLinks)
      .values({
        id: linkId,
        userId,
        studentUid,
        parentName: input.parentName,
        parentPhoneE164: input.parentPhoneE164,
        verificationMethod: input.verificationMethod,
        verificationCodeHash: otpHash,
        verificationExpiresAt: expiresAt,
        isVerified: 0,
        isLocked: 0,
        parentPortalToken: portalToken,
        reportFrequency: input.reportFrequency,
        notifyInactivityDays: input.notifyInactivityDays,
        createdAt: nowIso,
        updatedAt: nowIso,
      })
      .returning()
      .get();
  }

  if (!savedLink) {
    throw new AppError(500, 'PARENT_LINK_SAVE_FAILED', 'Valideyn əlaqəsi yadda saxlanıla bilmədi');
  }

  if (input.verificationMethod === 'whatsapp_otp') {
    await db.insert(schema.parentNotificationsLog).values({
      id: crypto.randomUUID(),
      parentLinkId: savedLink.id,
      userId,
      channel: 'whatsapp',
      notificationType: 'verification_otp',
      payloadJson: JSON.stringify({
        studentUid,
        parentPhoneMasked: maskAzerbaijanPhone(input.parentPhoneE164),
        expiresAt,
      }),
      deliveryStatus: c.env.ENVIRONMENT === 'development' ? 'sent' : 'queued',
      sentAt: nowIso,
    });
  }

  const waText = encodeURIComponent(`TESDIQ ${studentUid}`);
  const waMeLink = `https://wa.me/${c.env.WHATSAPP_BOT_NUMBER}?text=${waText}`;

  return c.json(
    {
      parentLink: toParentLinkStatus(savedLink),
      waMeLink,
      expiresAt,
      ...(c.env.ENVIRONMENT === 'development' ? { devOtpPreview: otp } : {}),
    },
    200
  );
});

parentRoutes.post('/verify-otp', requireAuth, async (c) => {
  const input = await parseJsonBody(c, verifyParentOtpSchema);
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const nowIso = new Date().toISOString();

  const existing = await db
    .select()
    .from(schema.parentLinks)
    .where(eq(schema.parentLinks.userId, userId))
    .get();

  if (!existing) {
    throw new AppError(404, 'PARENT_LINK_NOT_FOUND', 'Valideyn əlaqəsi başladılmayıb');
  }

  if (existing.isLocked === 1) {
    throw new AppError(
      403,
      'PARENT_LINK_LOCKED',
      'Valideyn nəzarəti artıq təsdiqlənib və kilidlənib'
    );
  }

  if (!existing.verificationExpiresAt || existing.verificationExpiresAt <= nowIso) {
    throw new AppError(400, 'OTP_EXPIRED', 'Təsdiq kodunun müddəti bitib. Yenidən kod göndərin.');
  }

  if (!existing.verificationCodeHash) {
    throw new AppError(400, 'INVALID_OTP', 'Aktiv təsdiq kodu tapılmadı');
  }

  const otpLimitKey = `bf:parent_otp:${userId}`;
  await ensureWithinAttemptLimit(c.env.KV, otpLimitKey);

  const otpValid = await verifySecret(input.otpCode, existing.verificationCodeHash);
  if (!otpValid) {
    await recordFailedAttempt(c.env.KV, otpLimitKey);
    throw new AppError(400, 'INVALID_OTP', '6 rəqəmli təsdiq kodu yanlışdır');
  }

  await clearAttemptLimit(c.env.KV, otpLimitKey);

  const parentPinHash = await hashSecret(input.parentPin);

  const lockedLink = await db
    .update(schema.parentLinks)
    .set({
      parentPinHash,
      verificationCodeHash: null,
      verificationExpiresAt: null,
      isVerified: 1,
      isLocked: 1,
      verifiedAt: nowIso,
      lockedAt: nowIso,
      updatedAt: nowIso,
    })
    .where(eq(schema.parentLinks.id, existing.id))
    .returning()
    .get();

  if (!lockedLink) {
    throw new AppError(500, 'PARENT_LOCK_FAILED', 'Valideyn kilidləmə xətası');
  }

  return c.json(toParentLinkStatus(lockedLink), 200);
});

parentRoutes.post('/change-request', requireAuth, async (c) => {
  const input = await parseJsonBody(c, parentChangeRequestSchema);
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const nowIso = new Date().toISOString();

  const existing = await db
    .select()
    .from(schema.parentLinks)
    .where(eq(schema.parentLinks.userId, userId))
    .get();

  if (!existing) {
    throw new AppError(404, 'PARENT_LINK_NOT_FOUND', 'Valideyn əlaqəsi tapılmadı');
  }

  if (!existing.parentPinHash) {
    throw new AppError(
      403,
      'INVALID_PARENT_PIN',
      'Valideyn PIN-i təyin edilməyib. Zəhmət olmasa valideyn təsdiqini tamamlayın.'
    );
  }

  const pinLimitKey = `bf:parent_pin:${userId}`;
  await ensureWithinAttemptLimit(c.env.KV, pinLimitKey);

  const pinMatches = await verifySecret(input.parentPin, existing.parentPinHash);
  if (!pinMatches) {
    await recordFailedAttempt(c.env.KV, pinLimitKey);
    throw new AppError(403, 'INVALID_PARENT_PIN', '4 rəqəmli Valideyn PIN-i yanlışdır');
  }

  await clearAttemptLimit(c.env.KV, pinLimitKey);

  if (input.actionType === 'change_phone' && !input.newPhoneE164) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Yeni telefon nömrəsi daxil edilməlidir');
  }

  if (input.actionType === 'change_frequency' && !input.newFrequency) {
    throw new AppError(400, 'VALIDATION_ERROR', 'Yeni hesabat tezliyi seçilməlidir');
  }

  const requestId = crypto.randomUUID();
  const expiresAt = new Date(Date.now() + CHANGE_REQUEST_TTL_MS).toISOString();
  const newValuePayload = {
    ...(input.newPhoneE164 ? { newPhoneE164: input.newPhoneE164 } : {}),
    ...(input.newFrequency ? { newFrequency: input.newFrequency } : {}),
  };

  let status: 'pending' | 'approved_by_parent' = 'pending';
  let otpHash: string | null = null;

  if (input.actionType === 'change_frequency' && input.newFrequency) {
    await db
      .update(schema.parentLinks)
      .set({
        reportFrequency: input.newFrequency,
        updatedAt: nowIso,
      })
      .where(eq(schema.parentLinks.id, existing.id));
    status = 'approved_by_parent';
  } else {
    const changeOtp = generateOtp6();
    otpHash = await hashSecret(changeOtp);
    await db.insert(schema.parentNotificationsLog).values({
      id: crypto.randomUUID(),
      parentLinkId: existing.id,
      userId,
      channel: 'whatsapp',
      notificationType: 'change_request_otp',
      payloadJson: JSON.stringify({
        requestId,
        actionType: input.actionType,
        studentUid: existing.studentUid,
      }),
      deliveryStatus: c.env.ENVIRONMENT === 'development' ? 'sent' : 'queued',
      sentAt: nowIso,
    });
  }

  await db.insert(schema.parentChangeRequests).values({
    id: requestId,
    parentLinkId: existing.id,
    requestedBy: 'student_app',
    actionType: input.actionType,
    newValueJson: JSON.stringify(newValuePayload),
    otpCodeHash: otpHash,
    status,
    expiresAt,
    createdAt: nowIso,
  });

  return c.json(
    {
      requestId,
      actionType: input.actionType,
      status,
      expiresAt,
    },
    200
  );
});

parentRoutes.get('/webhooks/whatsapp', (c) => {
  const verifyToken = c.env.WHATSAPP_VERIFY_TOKEN?.trim();
  if (!verifyToken) {
    throw new AppError(
      503,
      'WEBHOOK_NOT_CONFIGURED',
      'WhatsApp webhook doğrulama tokeni konfiqurasiya edilməyib'
    );
  }

  const mode = c.req.query('hub.mode');
  const token = c.req.query('hub.verify_token');
  const challenge = c.req.query('hub.challenge');

  if (
    mode !== 'subscribe' ||
    !token ||
    !challenge ||
    !constantTimeStringEqual(token, verifyToken)
  ) {
    throw new AppError(403, 'INVALID_VERIFY_TOKEN', 'Webhook doğrulama tokeni yanlışdır');
  }

  return c.text(challenge, 200);
});

parentRoutes.post('/webhooks/whatsapp', async (c) => {
  const appSecret = c.env.WHATSAPP_APP_SECRET?.trim();
  if (!appSecret) {
    throw new AppError(
      503,
      'WEBHOOK_NOT_CONFIGURED',
      'WhatsApp webhook sirri konfiqurasiya edilməyib'
    );
  }

  const rawBody = await c.req.text();
  const signatureHeader = c.req.header('X-Hub-Signature-256');
  const signatureOk = await verifyMetaWebhookSignature(rawBody, signatureHeader, appSecret);
  if (!signatureOk) {
    throw new AppError(401, 'INVALID_WEBHOOK_SIGNATURE', 'Webhook imzası etibarsızdır');
  }

  let rawJson: unknown;
  try {
    rawJson = JSON.parse(rawBody);
  } catch {
    throw new AppError(400, 'INVALID_JSON', 'Sorğu gövdəsi düzgün JSON formatında deyil');
  }

  const parsed = whatsappInboundWebhookSchema.safeParse(rawJson);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      firstIssue?.message ?? 'Daxil edilən məlumatlar yanlışdır',
      parsed.error.flatten()
    );
  }

  const input = parsed.data;
  const db = createDb(c.env.DB);
  const nowIso = new Date().toISOString();

  const match = /\bTESDIQ\s+(BL-\d{5})\b/i.exec(input.text.trim());
  if (!match || !match[1]) {
    throw new AppError(
      400,
      'INVALID_WEBHOOK_COMMAND',
      'Mesaj formatı düzgün deyil. Nümunə: TESDIQ BL-12345'
    );
  }

  const studentUid = match[1].toUpperCase();
  const student = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.studentUid, studentUid))
    .get();

  if (!student) {
    throw new AppError(404, 'STUDENT_NOT_FOUND', 'Bu UID ilə şagird tapılmadı');
  }

  const existing = await db
    .select()
    .from(schema.parentLinks)
    .where(eq(schema.parentLinks.userId, student.id))
    .get();

  if (existing && existing.isLocked === 1 && existing.parentPhoneE164 !== input.fromPhoneE164) {
    throw new AppError(
      403,
      'PARENT_LINK_LOCKED',
      'Bu şagird başqa valideyn nömrəsi ilə artıq kilidlənib'
    );
  }

  let savedLink: ParentLinkRow | undefined;
  let alreadyVerified = false;

  if (existing) {
    alreadyVerified = existing.isVerified === 1 && existing.isLocked === 1;
    savedLink = await db
      .update(schema.parentLinks)
      .set({
        parentPhoneE164: input.fromPhoneE164,
        parentWhatsappId: input.waId,
        verificationMethod: 'whatsapp_inbound',
        verificationCodeHash: null,
        verificationExpiresAt: null,
        isVerified: 1,
        isLocked: 1,
        verifiedAt: existing.verifiedAt ?? nowIso,
        lockedAt: existing.lockedAt ?? nowIso,
        updatedAt: nowIso,
      })
      .where(eq(schema.parentLinks.id, existing.id))
      .returning()
      .get();
  } else {
    savedLink = await db
      .insert(schema.parentLinks)
      .values({
        id: crypto.randomUUID(),
        userId: student.id,
        studentUid: student.studentUid,
        parentName: 'Valideyn',
        parentPhoneE164: input.fromPhoneE164,
        parentWhatsappId: input.waId,
        verificationMethod: 'whatsapp_inbound',
        isVerified: 1,
        isLocked: 1,
        parentPortalToken: generateSecureToken(24),
        reportFrequency: 'weekly',
        notifyInactivityDays: 3,
        verifiedAt: nowIso,
        lockedAt: nowIso,
        createdAt: nowIso,
        updatedAt: nowIso,
      })
      .returning()
      .get();
  }

  if (!savedLink) {
    throw new AppError(500, 'WEBHOOK_SAVE_FAILED', 'Valideyn təsdiqi qeydə alına bilmədi');
  }

  await db.insert(schema.parentNotificationsLog).values({
    id: crypto.randomUUID(),
    parentLinkId: savedLink.id,
    userId: student.id,
    channel: 'whatsapp',
    notificationType: 'verification_otp',
    payloadJson: JSON.stringify({
      event: 'whatsapp_inbound_verified',
      waId: input.waId,
      fromPhoneMasked: maskAzerbaijanPhone(input.fromPhoneE164),
      studentUid: student.studentUid,
    }),
    deliveryStatus: 'delivered',
    providerMessageId: input.waId,
    sentAt: nowIso,
  });

  return c.json(
    {
      ok: true,
      status: alreadyVerified ? 'already_verified' : 'verified_and_locked',
    },
    200
  );
});

async function buildParentPortalReport(
  db: Database,
  link: ParentLinkRow
): Promise<ParentPortalReportDto> {
  const student = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, link.userId))
    .get();

  if (!student) {
    throw new AppError(404, 'STUDENT_NOT_FOUND', 'Şagird hesabı tapılmadı');
  }

  const sinceDate = getBakuDateString(6);
  const recentActivity = await db
    .select()
    .from(schema.dailyActivity)
    .where(
      and(
        eq(schema.dailyActivity.userId, student.id),
        gte(schema.dailyActivity.activityDate, sinceDate)
      )
    )
    .orderBy(desc(schema.dailyActivity.activityDate))
    .all();

  let studyMinutes = 0;
  let questionsSolved = 0;
  let correctAnswers = 0;
  let lessonsCompleted = 0;
  let xpEarned = 0;

  for (const day of recentActivity) {
    studyMinutes += day.studyMinutes;
    questionsSolved += day.questionsSolved;
    correctAnswers += day.correctAnswers;
    lessonsCompleted += day.lessonsCompleted;
    xpEarned += day.xpEarned;
  }

  const weakTopicsRows = await db
    .select({
      topicId: schema.topics.id,
      titleAz: schema.topics.titleAz,
      subjectId: schema.topics.subjectId,
      masteryScore: schema.userTopicMastery.masteryScore,
      questionsAttempted: schema.userTopicMastery.questionsAttempted,
      questionsCorrect: schema.userTopicMastery.questionsCorrect,
    })
    .from(schema.userTopicMastery)
    .innerJoin(schema.topics, eq(schema.userTopicMastery.topicId, schema.topics.id))
    .where(
      and(
        eq(schema.userTopicMastery.userId, student.id),
        lt(schema.userTopicMastery.masteryScore, 60)
      )
    )
    .orderBy(asc(schema.userTopicMastery.masteryScore))
    .limit(10)
    .all();

  return {
    studentName: student.fullName,
    studentUid: student.studentUid,
    grade: student.grade as Grade,
    examGroup: student.examGroup as ExamGroup,
    targetScore: student.targetScore,
    streakDays: student.streakDays,
    longestStreak: student.longestStreak,
    totalXp: student.totalXp,
    lastActiveDate: student.lastActiveDate,
    parentName: link.parentName,
    parentPhoneMasked: maskAzerbaijanPhone(link.parentPhoneE164),
    reportFrequency: link.reportFrequency,
    notifyInactivityDays: link.notifyInactivityDays,
    isVerified: link.isVerified === 1,
    isLocked: link.isLocked === 1,
    weeklyActivitySummary: {
      daysActive: recentActivity.length,
      studyMinutes,
      questionsSolved,
      correctAnswers,
      accuracyPct:
        questionsSolved > 0 ? Math.round((correctAnswers / questionsSolved) * 100) : 0,
      lessonsCompleted,
      xpEarned,
    },
    weakTopics: weakTopicsRows.map((row) => ({
      topicId: row.topicId,
      titleAz: row.titleAz,
      subjectId: row.subjectId as SubjectId,
      masteryScore: row.masteryScore,
      questionsAttempted: row.questionsAttempted,
      questionsCorrect: row.questionsCorrect,
    })),
  };
}

parentRoutes.get('/portal/:token', async (c) => {
  const token = c.req.param('token');
  if (!token || token.length < 8) {
    throw new AppError(400, 'INVALID_PORTAL_TOKEN', 'Valideyn paneli tokeni yanlışdır');
  }

  const db = createDb(c.env.DB);
  const link = await db
    .select()
    .from(schema.parentLinks)
    .where(eq(schema.parentLinks.parentPortalToken, token))
    .get();

  if (!link) {
    throw new AppError(404, 'PORTAL_NOT_FOUND', 'Valideyn hesabat paneli tapılmadı');
  }

  const report = await buildParentPortalReport(db, link);
  return c.json(report, 200);
});

parentRoutes.patch('/portal/:token/settings', async (c) => {
  const token = c.req.param('token');
  if (!token || token.length < 8) {
    throw new AppError(400, 'INVALID_PORTAL_TOKEN', 'Valideyn paneli tokeni yanlışdır');
  }

  const input = await parseJsonBody(c, parentPortalSettingsSchema);
  const db = createDb(c.env.DB);
  const nowIso = new Date().toISOString();

  const link = await db
    .select()
    .from(schema.parentLinks)
    .where(eq(schema.parentLinks.parentPortalToken, token))
    .get();

  if (!link) {
    throw new AppError(404, 'PORTAL_NOT_FOUND', 'Valideyn hesabat paneli tapılmadı');
  }

  const updatedLink = await db
    .update(schema.parentLinks)
    .set({
      reportFrequency: input.reportFrequency,
      notifyInactivityDays: input.notifyInactivityDays,
      updatedAt: nowIso,
    })
    .where(eq(schema.parentLinks.id, link.id))
    .returning()
    .get();

  if (!updatedLink) {
    throw new AppError(500, 'PORTAL_UPDATE_FAILED', 'Valideyn tənzimləmələri yenilənmədi');
  }

  await db.insert(schema.parentChangeRequests).values({
    id: crypto.randomUUID(),
    parentLinkId: link.id,
    requestedBy: 'parent_portal',
    actionType: 'change_frequency',
    newValueJson: JSON.stringify({
      reportFrequency: input.reportFrequency,
      notifyInactivityDays: input.notifyInactivityDays,
    }),
    otpCodeHash: null,
    status: 'approved_by_parent',
    expiresAt: nowIso,
    createdAt: nowIso,
  });

  const report = await buildParentPortalReport(db, updatedLink);
  return c.json(report, 200);
});
