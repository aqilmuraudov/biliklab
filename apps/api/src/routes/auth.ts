import {
  type AuthResponse,
  loginSchema,
  refreshTokenSchema,
  registerSchema,
  STUDENT_UID_REGEX,
  type VerificationChannel,
  updateOnboardingSchema,
} from '@biliklab/shared';
import { and, eq, gt } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import * as schema from '../db/schema';
import {
  generateSecureToken,
  generateStudentUid,
  hashSecret,
  sha256Hex,
  signJwt,
  verifySecret,
} from '../lib/crypto';
import { AppError } from '../lib/errors';
import {
  assertAllowedAdminOrigin,
  isTurnstileEnforced,
  resolveClientIp,
  verifyTurnstileToken,
} from '../lib/turnstile';
import {
  createAndSendVerificationCode,
  maskVerificationTarget,
  normalizeVerificationTarget,
  verifyStoredCode,
} from '../lib/verification';
import {
  createDb,
  type Database,
  hasActiveProSubscription,
  toUserProfile,
  type UserRow,
} from '../lib/user-mapper';
import { parseJsonBody } from '../lib/validation';
import { optionalAuth, requireAuth } from '../middleware/auth';
import type { AppEnv } from '../types/env';

const ACCESS_TOKEN_TTL_SECONDS = 15 * 60; // 15 minutes
const REFRESH_TOKEN_TTL_MS = 30 * 24 * 60 * 60 * 1000; // 30 days

const PASSWORD_MIN_LENGTH = 8;
const PASSWORD_LETTER_REGEX = /[A-Za-z]/;
const PASSWORD_DIGIT_REGEX = /\d/;

const LOGIN_FAILURE_LIMIT = 8;
const ADMIN_LOGIN_FAILURE_LIMIT = 5;
const LOGIN_LOCK_SECONDS = 15 * 60;

const verificationRequestSchema = z.object({
  channel: z.enum(['email', 'whatsapp']),
  target: z.string().trim().min(3, 'Ünvan və ya nömrə tələb olunur').max(160),
  purpose: z.enum(['register', 'login', 'admin_login']).default('login'),
});

const verifyCodeRequestSchema = z.object({
  channel: z.enum(['email', 'whatsapp']),
  target: z.string().trim().min(3, 'Ünvan və ya nömrə tələb olunur').max(160),
  purpose: z.enum(['register', 'login', 'admin_login']).default('login'),
  code: z.string().trim().regex(/^\d{6}$/, 'Təsdiq kodu 6 rəqəmdən ibarət olmalıdır'),
});

const adminLoginRequestSchema = z.object({
  email: z.string().trim().toLowerCase().email('Düzgün e-poçt daxil edin').max(160),
  password: z.string().min(1, 'Şifrə tələb olunur').max(128),
  turnstileToken: z.string().trim().max(4096).optional(),
});

async function allocateUniqueStudentUid(db: Database): Promise<string> {
  for (let attempt = 0; attempt < 10; attempt++) {
    const candidate = generateStudentUid();
    const existing = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.studentUid, candidate))
      .limit(1)
      .get();
    if (!existing) {
      return candidate;
    }
  }
  throw new AppError(500, 'UID_GENERATION_FAILED', 'Unikal şagird kodu yaradıla bilmədi');
}

async function issueAuthResponse(
  db: Database,
  jwtSecret: string,
  user: UserRow,
  isPro: boolean,
  sessionMeta?: { deviceName?: string; platform?: 'ios' | 'android' | 'web' }
): Promise<AuthResponse> {
  const accessToken = await signJwt(
    { sub: user.id, studentUid: user.studentUid, role: user.role },
    jwtSecret,
    ACCESS_TOKEN_TTL_SECONDS
  );
  const refreshToken = generateSecureToken(32);
  const refreshTokenHash = await sha256Hex(refreshToken);
  const expiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS).toISOString();

  await db.insert(schema.userSessions).values({
    id: crypto.randomUUID(),
    userId: user.id,
    refreshTokenHash,
    deviceName: sessionMeta?.deviceName ?? null,
    platform: sessionMeta?.platform ?? null,
    expiresAt,
  });

  return {
    user: toUserProfile(user, isPro),
    tokens: {
      accessToken,
      refreshToken,
      expiresInSeconds: ACCESS_TOKEN_TTL_SECONDS,
    },
  };
}

/**
 * Reads the JSON body once so both the shared schema and optional security fields
 * (`turnstileToken`) can be validated without consuming the request stream twice.
 */
async function parseJsonWithTurnstile<S extends z.ZodTypeAny>(
  c: Context<AppEnv>,
  bodySchema: S
): Promise<{ input: z.infer<S>; turnstileToken: string | undefined }> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    throw new AppError(400, 'INVALID_JSON', 'Sorğu gövdəsi düzgün JSON formatında deyil');
  }

  const record = typeof raw === 'object' && raw !== null ? (raw as Record<string, unknown>) : {};
  const rawToken = record['turnstileToken'];
  const turnstileToken =
    typeof rawToken === 'string' && rawToken.trim().length > 0 ? rawToken.trim() : undefined;

  const parsed = bodySchema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      firstIssue?.message ?? 'Daxil edilən məlumatlar yanlışdır',
      parsed.error.flatten()
    );
  }

  return { input: parsed.data as z.infer<S>, turnstileToken };
}

function assertStrongPassword(password: string): void {
  if (
    password.length < PASSWORD_MIN_LENGTH ||
    !PASSWORD_LETTER_REGEX.test(password) ||
    !PASSWORD_DIGIT_REGEX.test(password)
  ) {
    throw new AppError(
      400,
      'WEAK_PASSWORD',
      'Şifrə ən azı 8 simvol olmalı və hərflə rəqəm ehtiva etməlidir'
    );
  }
}

function loginFailureKey(kind: 'ip' | 'identifier' | 'admin_ip' | 'admin_email', value: string): string {
  return `auth:fail:${kind}:${value.toLowerCase()}`;
}

async function readFailureCount(kv: KVNamespace, key: string): Promise<number> {
  try {
    const raw = await kv.get(key);
    if (!raw) {
      return 0;
    }
    const parsed = Number.parseInt(raw, 10);
    return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
  } catch (err) {
    console.warn('Failed login counter read failed (failing open):', err);
    return 0;
  }
}

async function bumpFailureCount(kv: KVNamespace, key: string): Promise<void> {
  try {
    const current = await readFailureCount(kv, key);
    await kv.put(key, String(current + 1), { expirationTtl: LOGIN_LOCK_SECONDS });
  } catch (err) {
    console.warn('Failed login counter write failed (failing open):', err);
  }
}

async function clearFailureCounters(kv: KVNamespace, keys: string[]): Promise<void> {
  try {
    await Promise.all(keys.map((key) => kv.delete(key)));
  } catch (err) {
    console.warn('Failed login counter reset failed:', err);
  }
}

async function findUserIdByVerificationTarget(
  db: Database,
  channel: VerificationChannel,
  target: string
): Promise<string | undefined> {
  const row =
    channel === 'email'
      ? await db
          .select({ id: schema.users.id })
          .from(schema.users)
          .where(eq(schema.users.email, target))
          .get()
      : await db
          .select({ id: schema.users.id })
          .from(schema.users)
          .where(eq(schema.users.phone, target))
          .get();

  return row?.id;
}

export const authRoutes = new Hono<AppEnv>();

authRoutes.post('/register', async (c) => {
  const { input, turnstileToken } = await parseJsonWithTurnstile(c, registerSchema);

  if (input.password) {
    assertStrongPassword(input.password);
  }

  // Web registrations carry an Origin header and are bot-protected once the secret exists;
  // mobile clients (no Origin) keep working unchanged.
  const turnstileSecret = c.env.TURNSTILE_SECRET_KEY?.trim();
  const requestOrigin = c.req.header('Origin');
  if (turnstileSecret && requestOrigin) {
    const turnstile = await verifyTurnstileToken(
      turnstileToken,
      turnstileSecret,
      resolveClientIp(c)
    );
    if (!turnstile.ok) {
      throw new AppError(
        400,
        'TURNSTILE_FAILED',
        'Cloudflare təhlükəsizlik yoxlaması uğursuz oldu. Səhifəni yeniləyib yenidən cəhd edin.',
        { reason: turnstile.reason }
      );
    }
  }

  const db = createDb(c.env.DB);

  const normalizedEmail = input.email ? input.email.toLowerCase() : null;
  const normalizedPhone = input.phone ?? null;

  if (normalizedEmail) {
    const existingEmail = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.email, normalizedEmail))
      .limit(1)
      .get();
    if (existingEmail) {
      throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'Bu e-poçt ünvanı artıq qeydiyyatdan keçib');
    }
  }

  if (normalizedPhone) {
    const existingPhone = await db
      .select({ id: schema.users.id })
      .from(schema.users)
      .where(eq(schema.users.phone, normalizedPhone))
      .limit(1)
      .get();
    if (existingPhone) {
      throw new AppError(409, 'PHONE_ALREADY_EXISTS', 'Bu telefon nömrəsi artıq qeydiyyatdan keçib');
    }
  }

  const userId = crypto.randomUUID();
  const studentUid = await allocateUniqueStudentUid(db);
  const passwordHash = await hashSecret(input.password);
  const nowIso = new Date().toISOString();

  await db.insert(schema.users).values({
    id: userId,
    studentUid,
    email: normalizedEmail,
    phone: normalizedPhone,
    passwordHash,
    authProvider: normalizedEmail ? 'email' : 'phone',
    fullName: input.fullName,
    gender: input.gender ?? null,
    birthYear: input.birthYear ?? null,
    grade: input.grade,
    examGroup: input.examGroup,
    subGroup: input.subGroup ?? null,
    targetScore: input.targetScore,
    role: 'student',
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  const createdUser = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .get();

  if (!createdUser) {
    throw new AppError(500, 'USER_CREATE_FAILED', 'İstifadəçi yaradılarkən xəta baş verdi');
  }

  const authResponse = await issueAuthResponse(db, c.env.JWT_SECRET, createdUser, false);
  return c.json(authResponse, 201);
});

authRoutes.post('/login', async (c) => {
  const input = await parseJsonBody(c, loginSchema);
  const db = createDb(c.env.DB);
  const identifier = input.identifier.trim();

  const clientIp = resolveClientIp(c) ?? 'unknown';
  const ipKey = loginFailureKey('ip', clientIp);
  const identifierKey = loginFailureKey('identifier', identifier);

  const [ipFailures, identifierFailures] = await Promise.all([
    readFailureCount(c.env.KV, ipKey),
    readFailureCount(c.env.KV, identifierKey),
  ]);

  if (ipFailures >= LOGIN_FAILURE_LIMIT || identifierFailures >= LOGIN_FAILURE_LIMIT) {
    throw new AppError(
      429,
      'TOO_MANY_LOGIN_ATTEMPTS',
      'Çox sayda uğursuz giriş cəhdi. 15 dəqiqə sonra yenidən cəhd edin.'
    );
  }

  const registerFailure = async () => {
    await Promise.all([
      bumpFailureCount(c.env.KV, ipKey),
      bumpFailureCount(c.env.KV, identifierKey),
    ]);
  };

  let user: UserRow | undefined;
  if (STUDENT_UID_REGEX.test(identifier.toUpperCase())) {
    user = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.studentUid, identifier.toUpperCase()))
      .get();
  } else if (identifier.includes('@')) {
    user = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.email, identifier.toLowerCase()))
      .get();
  } else {
    user = await db
      .select()
      .from(schema.users)
      .where(eq(schema.users.phone, identifier))
      .get();
  }

  if (!user || !user.passwordHash) {
    await registerFailure();
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Məlumatlar və ya şifrə yanlışdır');
  }

  const passwordOk = await verifySecret(input.password, user.passwordHash);
  if (!passwordOk) {
    await registerFailure();
    throw new AppError(401, 'INVALID_CREDENTIALS', 'Məlumatlar və ya şifrə yanlışdır');
  }

  await clearFailureCounters(c.env.KV, [ipKey, identifierKey]);

  const isPro = await hasActiveProSubscription(db, user.id);
  const authResponse = await issueAuthResponse(db, c.env.JWT_SECRET, user, isPro, {
    deviceName: input.deviceName,
    platform: input.platform,
  });

  return c.json(authResponse, 200);
});

authRoutes.post('/admin-login', async (c) => {
  assertAllowedAdminOrigin(c);

  const input = await parseJsonBody(c, adminLoginRequestSchema);
  const turnstileEnforced = isTurnstileEnforced(c.env);
  const clientIp = resolveClientIp(c) ?? 'unknown';

  const ipKey = loginFailureKey('admin_ip', clientIp);
  const emailKey = loginFailureKey('admin_email', input.email);

  const [ipFailures, emailFailures] = await Promise.all([
    readFailureCount(c.env.KV, ipKey),
    readFailureCount(c.env.KV, emailKey),
  ]);

  if (ipFailures >= ADMIN_LOGIN_FAILURE_LIMIT || emailFailures >= ADMIN_LOGIN_FAILURE_LIMIT) {
    throw new AppError(
      429,
      'TOO_MANY_LOGIN_ATTEMPTS',
      'Çox sayda uğursuz admin girişi. 15 dəqiqə sonra yenidən cəhd edin.'
    );
  }

  if (turnstileEnforced) {
    const turnstile = await verifyTurnstileToken(
      input.turnstileToken,
      c.env.TURNSTILE_SECRET_KEY,
      clientIp,
      { requireSecret: true }
    );
    if (!turnstile.ok) {
      throw new AppError(
        turnstile.reason === 'missing_token' ? 400 : 403,
        'TURNSTILE_FAILED',
        'Cloudflare təhlükəsizlik yoxlaması uğursuz oldu. Yenidən cəhd edin.',
        { reason: turnstile.reason }
      );
    }
  }

  const db = createDb(c.env.DB);
  const registerFailure = async () => {
    await Promise.all([
      bumpFailureCount(c.env.KV, ipKey),
      bumpFailureCount(c.env.KV, emailKey),
    ]);
  };

  const user = await db.select().from(schema.users).where(eq(schema.users.email, input.email)).get();

  if (!user || !user.passwordHash) {
    await registerFailure();
    throw new AppError(401, 'INVALID_CREDENTIALS', 'E-poçt və ya şifrə yanlışdır');
  }

  const passwordOk = await verifySecret(input.password, user.passwordHash);
  if (!passwordOk) {
    await registerFailure();
    throw new AppError(401, 'INVALID_CREDENTIALS', 'E-poçt və ya şifrə yanlışdır');
  }

  if (user.role !== 'admin' && user.role !== 'editor') {
    throw new AppError(403, 'FORBIDDEN', 'Bu hesabda admin icazəsi yoxdur');
  }

  await clearFailureCounters(c.env.KV, [ipKey, emailKey]);

  const isPro = await hasActiveProSubscription(db, user.id);
  const authResponse = await issueAuthResponse(db, c.env.JWT_SECRET, user, isPro, {
    deviceName: 'Admin panel',
    platform: 'web',
  });

  return c.json({ ...authResponse, turnstileEnforced }, 200);
});

authRoutes.post('/send-verification', async (c) => {
  const input = await parseJsonBody(c, verificationRequestSchema);
  const purpose = input.purpose;

  if (purpose === 'admin_login') {
    assertAllowedAdminOrigin(c);
  }

  const db = createDb(c.env.DB);
  const created = await createAndSendVerificationCode(c.env, db, {
    channel: input.channel,
    target: input.target,
    purpose,
  });

  return c.json(
    {
      sent: true,
      channel: created.channel,
      target: maskVerificationTarget(created.channel, created.target),
      purpose: created.purpose,
      expiresInSeconds: created.expiresInSeconds,
    },
    200
  );
});

authRoutes.post('/verify-code', optionalAuth, async (c) => {
  const input = await parseJsonBody(c, verifyCodeRequestSchema);
  const purpose = input.purpose;
  const db = createDb(c.env.DB);

  await verifyStoredCode(db, {
    channel: input.channel,
    target: input.target,
    purpose,
    code: input.code,
  });

  const normalizedTarget = normalizeVerificationTarget(input.channel, input.target);
  const authenticatedUserId: string | undefined = c.get('userId');
  const userId =
    authenticatedUserId ?? (await findUserIdByVerificationTarget(db, input.channel, normalizedTarget));

  let userUpdated = false;
  if (userId) {
    const nowIso = new Date().toISOString();
    const updated = await db
      .update(schema.users)
      .set(
        input.channel === 'email'
          ? { emailVerified: 1, updatedAt: nowIso }
          : { phoneVerified: 1, updatedAt: nowIso }
      )
      .where(eq(schema.users.id, userId))
      .returning({ id: schema.users.id })
      .get();
    userUpdated = Boolean(updated);
  }

  return c.json(
    {
      verified: true,
      channel: input.channel,
      target: maskVerificationTarget(input.channel, normalizedTarget),
      purpose,
      userUpdated,
    },
    200
  );
});

authRoutes.post('/refresh', async (c) => {
  const input = await parseJsonBody(c, refreshTokenSchema);
  const db = createDb(c.env.DB);
  const oldHash = await sha256Hex(input.refreshToken);
  const nowIso = new Date().toISOString();

  const session = await db
    .select()
    .from(schema.userSessions)
    .where(
      and(
        eq(schema.userSessions.refreshTokenHash, oldHash),
        gt(schema.userSessions.expiresAt, nowIso)
      )
    )
    .get();

  if (!session) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'Sessiya etibarsızdır və ya vaxtı bitib');
  }

  const user = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, session.userId))
    .get();

  if (!user) {
    throw new AppError(401, 'INVALID_REFRESH_TOKEN', 'İstifadəçi tapılmadı');
  }

  // Rotate refresh token in-place with optimistic hash check
  const newRefreshToken = generateSecureToken(32);
  const newRefreshHash = await sha256Hex(newRefreshToken);
  const newExpiresAt = new Date(Date.now() + REFRESH_TOKEN_TTL_MS).toISOString();

  const rotated = await db
    .update(schema.userSessions)
    .set({
      refreshTokenHash: newRefreshHash,
      expiresAt: newExpiresAt,
    })
    .where(
      and(
        eq(schema.userSessions.id, session.id),
        eq(schema.userSessions.refreshTokenHash, oldHash)
      )
    )
    .returning({ id: schema.userSessions.id })
    .get();

  if (!rotated) {
    throw new AppError(401, 'REFRESH_TOKEN_REUSED', 'Refresh token artıq istifadə olunub');
  }

  const accessToken = await signJwt(
    { sub: user.id, studentUid: user.studentUid, role: user.role },
    c.env.JWT_SECRET,
    ACCESS_TOKEN_TTL_SECONDS
  );
  const isPro = await hasActiveProSubscription(db, user.id);

  const response: AuthResponse = {
    user: toUserProfile(user, isPro),
    tokens: {
      accessToken,
      refreshToken: newRefreshToken,
      expiresInSeconds: ACCESS_TOKEN_TTL_SECONDS,
    },
  };

  return c.json(response, 200);
});

authRoutes.get('/me', requireAuth, async (c) => {
  const db = createDb(c.env.DB);
  const userId = c.get('userId');

  const user = await db.select().from(schema.users).where(eq(schema.users.id, userId)).get();
  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'İstifadəçi tapılmadı');
  }

  const isPro = await hasActiveProSubscription(db, user.id);
  return c.json(toUserProfile(user, isPro), 200);
});

authRoutes.patch('/onboarding', requireAuth, async (c) => {
  const input = await parseJsonBody(c, updateOnboardingSchema);
  const db = createDb(c.env.DB);
  const userId = c.get('userId');

  const updateFields: Partial<typeof schema.users.$inferInsert> = {
    updatedAt: new Date().toISOString(),
  };

  if (input.fullName !== undefined) updateFields.fullName = input.fullName;
  if (input.gender !== undefined) updateFields.gender = input.gender;
  if (input.birthYear !== undefined) updateFields.birthYear = input.birthYear;
  if (input.grade !== undefined) updateFields.grade = input.grade;
  if (input.examGroup !== undefined) updateFields.examGroup = input.examGroup;
  if (input.subGroup !== undefined) updateFields.subGroup = input.subGroup;
  if (input.targetScore !== undefined) updateFields.targetScore = input.targetScore;
  if (input.targetMajor !== undefined) updateFields.targetMajor = input.targetMajor;
  if (input.dailyGoalMinutes !== undefined) updateFields.dailyGoalMinutes = input.dailyGoalMinutes;
  if (input.onboardingTutorialWatched !== undefined) {
    updateFields.onboardingTutorialWatched = input.onboardingTutorialWatched ? 1 : 0;
  }

  const updated = await db
    .update(schema.users)
    .set(updateFields)
    .where(eq(schema.users.id, userId))
    .returning()
    .get();

  if (!updated) {
    throw new AppError(404, 'USER_NOT_FOUND', 'İstifadəçi tapılmadı');
  }

  const isPro = await hasActiveProSubscription(db, updated.id);
  return c.json(toUserProfile(updated, isPro), 200);
});
