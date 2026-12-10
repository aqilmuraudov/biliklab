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
  assertRealAzPhone,
  assertRealEmail,
  assertStrongPassword,
  assertValidFullName,
} from '../lib/registration-guard';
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
const GOOGLE_OAUTH_STATE_TTL_SECONDS = 600;
const GOOGLE_OAUTH_OTC_TTL_SECONDS = 120;
const DEFAULT_GOOGLE_REDIRECT = 'biliklab://auth-callback';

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

const googleExchangeSchema = z.object({
  code: z.string().min(16),
  platform: z.enum(['ios', 'android', 'web']).optional(),
  deviceName: z.string().max(100).optional(),
  fullName: z.string().trim().min(2).max(80).optional(),
  gender: z.enum(['male', 'female']).optional(),
  birthYear: z.number().int().min(1990).max(2020).optional(),
  grade: z.union([z.literal(9), z.literal(10), z.literal(11)]).optional(),
  examGroup: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).optional(),
  targetScore: z.number().int().min(100).max(300).optional(),
  dailyGoalMinutes: z.number().int().min(10).max(240).optional(),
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

function resolveAllowedOAuthRedirect(rawRedirect: string | undefined, environment: string): string {
  const candidate = rawRedirect?.trim();
  if (!candidate) {
    return DEFAULT_GOOGLE_REDIRECT;
  }
  if (candidate === DEFAULT_GOOGLE_REDIRECT) {
    return candidate;
  }

  let parsed: URL;
  try {
    parsed = new URL(candidate);
  } catch {
    throw new AppError(400, 'INVALID_REDIRECT_URI', 'İcazə verilməyən yönləndirmə ünvanı');
  }

  if (parsed.protocol === 'https:' && parsed.hostname === 'biliklab.pages.dev') {
    return parsed.toString();
  }

  if (environment !== 'production' && parsed.protocol === 'exp:') {
    return parsed.toString();
  }

  throw new AppError(400, 'INVALID_REDIRECT_URI', 'İcazə verilməyən yönləndirmə ünvanı');
}

function appendQueryParams(baseUrl: string, params: Record<string, string>): string {
  const url = new URL(baseUrl);
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return url.toString();
}

function getGoogleOAuthConfig(env: AppEnv['Bindings']): { clientId: string; clientSecret: string } {
  const clientId = env.GOOGLE_CLIENT_ID?.trim();
  const clientSecret = env.GOOGLE_CLIENT_SECRET?.trim();
  if (!clientId || !clientSecret) {
    throw new AppError(
      503,
      'GOOGLE_AUTH_NOT_CONFIGURED',
      'Google ilə giriş hələ aktivləşdirilməyib'
    );
  }
  return { clientId, clientSecret };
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

  const normalizedFullName = assertValidFullName(input.fullName);
  assertStrongPassword(input.password, input.confirmPassword);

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

  const normalizedEmail = input.email ? await assertRealEmail(input.email) : null;
  const normalizedPhone = input.phone ? assertRealAzPhone(input.phone) : null;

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

  const verificationChannel: VerificationChannel = normalizedEmail ? 'email' : 'whatsapp';
  const verificationTarget = normalizedEmail ?? normalizedPhone!;
  await verifyStoredCode(db, {
    channel: verificationChannel,
    target: verificationTarget,
    purpose: 'register',
    code: input.verificationCode,
  });

  const userId = crypto.randomUUID();
  const studentUid = await allocateUniqueStudentUid(db);
  const passwordHash = await hashSecret(input.password);
  const nowIso = new Date().toISOString();

  await db.insert(schema.users).values({
    id: userId,
    studentUid,
    email: normalizedEmail,
    phone: normalizedPhone,
    emailVerified: normalizedEmail ? 1 : 0,
    phoneVerified: normalizedPhone && !normalizedEmail ? 1 : 0,
    passwordHash,
    authProvider: normalizedEmail ? 'email' : 'phone',
    fullName: normalizedFullName,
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
  const normalizedTarget = normalizeVerificationTarget(input.channel, input.target);

  if (purpose === 'register') {
    if (input.channel === 'email') {
      await assertRealEmail(normalizedTarget);
      const existingEmailUser = await findUserIdByVerificationTarget(db, 'email', normalizedTarget);
      if (existingEmailUser) {
        throw new AppError(409, 'EMAIL_ALREADY_EXISTS', 'Bu e-poçt ünvanı artıq qeydiyyatdan keçib');
      }
    } else {
      const validPhone = assertRealAzPhone(normalizedTarget);
      const existingPhoneUser = await findUserIdByVerificationTarget(db, 'whatsapp', validPhone);
      if (existingPhoneUser) {
        throw new AppError(409, 'PHONE_ALREADY_EXISTS', 'Bu telefon nömrəsi artıq qeydiyyatdan keçib');
      }
    }
  }

  const created = await createAndSendVerificationCode(c.env, db, {
    channel: input.channel,
    target: normalizedTarget,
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

authRoutes.get('/google/status', (c) => {
  const configured = Boolean(
    c.env.GOOGLE_CLIENT_ID?.trim() && c.env.GOOGLE_CLIENT_SECRET?.trim()
  );
  return c.json({ configured }, 200);
});

authRoutes.get('/google/start', async (c) => {
  const redirect = resolveAllowedOAuthRedirect(c.req.query('redirect'), c.env.ENVIRONMENT);
  const { clientId } = getGoogleOAuthConfig(c.env);

  const state = generateSecureToken(24);
  await c.env.KV.put(`oauth:google:state:${state}`, JSON.stringify({ redirect }), {
    expirationTtl: GOOGLE_OAUTH_STATE_TTL_SECONDS,
  });

  const callbackUri = new URL('/api/v1/auth/google/callback', c.req.url).toString();
  const authUrl = new URL('https://accounts.google.com/o/oauth2/v2/auth');
  authUrl.searchParams.set('client_id', clientId);
  authUrl.searchParams.set('redirect_uri', callbackUri);
  authUrl.searchParams.set('response_type', 'code');
  authUrl.searchParams.set('scope', 'openid email profile');
  authUrl.searchParams.set('state', state);
  authUrl.searchParams.set('prompt', 'select_account');

  return c.redirect(authUrl.toString(), 302);
});

authRoutes.get('/google/callback', async (c) => {
  const code = c.req.query('code');
  const state = c.req.query('state');
  const oauthError = c.req.query('error');

  if (!state) {
    return c.text('OAuth state parametri çatışmır.', 400);
  }

  const stateKey = `oauth:google:state:${state}`;
  const rawState = await c.env.KV.get(stateKey);
  await c.env.KV.delete(stateKey);

  if (!rawState) {
    return c.text('OAuth sessiyası etibarsızdır və ya vaxtı bitib.', 400);
  }

  let redirect: string;
  try {
    const parsed = JSON.parse(rawState) as { redirect?: string };
    redirect = resolveAllowedOAuthRedirect(parsed.redirect, c.env.ENVIRONMENT);
  } catch {
    return c.text('OAuth sessiya məlumatı zədələnib.', 400);
  }

  if (oauthError || !code) {
    return c.redirect(appendQueryParams(redirect, { error: 'google_cancelled' }), 302);
  }

  const { clientId, clientSecret } = getGoogleOAuthConfig(c.env);
  const callbackUri = new URL('/api/v1/auth/google/callback', c.req.url).toString();

  let accessToken: string | undefined;
  try {
    const tokenResponse = await fetch('https://oauth2.googleapis.com/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: new URLSearchParams({
        client_id: clientId,
        client_secret: clientSecret,
        code,
        redirect_uri: callbackUri,
        grant_type: 'authorization_code',
      }).toString(),
    });

    if (!tokenResponse.ok) {
      console.error('Google token exchange failed:', tokenResponse.status);
      return c.redirect(appendQueryParams(redirect, { error: 'google_token_failed' }), 302);
    }

    const tokenPayload = (await tokenResponse.json()) as { access_token?: string };
    accessToken = tokenPayload.access_token;
  } catch (err) {
    console.error('Google token exchange error:', err);
    return c.redirect(appendQueryParams(redirect, { error: 'google_token_failed' }), 302);
  }

  if (!accessToken) {
    return c.redirect(appendQueryParams(redirect, { error: 'google_token_failed' }), 302);
  }

  let userinfo: {
    email?: string;
    email_verified?: boolean;
    name?: string;
    picture?: string;
  };
  try {
    const userinfoResponse = await fetch('https://openidconnect.googleapis.com/v1/userinfo', {
      headers: { Authorization: `Bearer ${accessToken}` },
    });
    if (!userinfoResponse.ok) {
      console.error('Google userinfo failed:', userinfoResponse.status);
      return c.redirect(appendQueryParams(redirect, { error: 'google_userinfo_failed' }), 302);
    }
    userinfo = (await userinfoResponse.json()) as typeof userinfo;
  } catch (err) {
    console.error('Google userinfo error:', err);
    return c.redirect(appendQueryParams(redirect, { error: 'google_userinfo_failed' }), 302);
  }

  if (!userinfo.email || userinfo.email_verified !== true) {
    return c.redirect(appendQueryParams(redirect, { error: 'google_email_unverified' }), 302);
  }

  const email = userinfo.email.trim().toLowerCase();
  const db = createDb(c.env.DB);
  const existingUser = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.email, email))
    .get();

  let userId: string;
  let isNewUser = false;

  if (existingUser) {
    userId = existingUser.id;
    if (existingUser.emailVerified !== 1) {
      await db
        .update(schema.users)
        .set({ emailVerified: 1, updatedAt: new Date().toISOString() })
        .where(eq(schema.users.id, existingUser.id));
    }
  } else {
    isNewUser = true;
    userId = crypto.randomUUID();
    const studentUid = await allocateUniqueStudentUid(db);
    const nowIso = new Date().toISOString();
    const fallbackName = email.split('@')[0] || 'BilikLab';
    const fullName = (userinfo.name?.trim() || fallbackName).slice(0, 80);

    await db.insert(schema.users).values({
      id: userId,
      studentUid,
      email,
      phone: null,
      emailVerified: 1,
      phoneVerified: 0,
      passwordHash: null,
      authProvider: 'google',
      fullName,
      avatarUrl: userinfo.picture ?? null,
      role: 'student',
      createdAt: nowIso,
      updatedAt: nowIso,
    });
  }

  const otc = generateSecureToken(24);
  const otcHash = await sha256Hex(otc);
  await c.env.KV.put(
    `oauth:google:otc:${otcHash}`,
    JSON.stringify({ userId, isNewUser }),
    { expirationTtl: GOOGLE_OAUTH_OTC_TTL_SECONDS }
  );

  return c.redirect(
    appendQueryParams(redirect, {
      code: otc,
      isNew: isNewUser ? '1' : '0',
    }),
    302
  );
});

authRoutes.post('/google/exchange', async (c) => {
  const input = await parseJsonBody(c, googleExchangeSchema);
  const otcHash = await sha256Hex(input.code);
  const otcKey = `oauth:google:otc:${otcHash}`;

  const rawOtc = await c.env.KV.get(otcKey);
  if (!rawOtc) {
    throw new AppError(401, 'INVALID_OAUTH_CODE', 'OAuth kodu etibarsızdır və ya vaxtı bitib');
  }
  await c.env.KV.delete(otcKey);

  let otcPayload: { userId: string; isNewUser: boolean };
  try {
    otcPayload = JSON.parse(rawOtc) as { userId: string; isNewUser: boolean };
  } catch {
    throw new AppError(401, 'INVALID_OAUTH_CODE', 'OAuth kodu etibarsızdır');
  }

  const db = createDb(c.env.DB);
  let user = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, otcPayload.userId))
    .get();

  if (!user) {
    throw new AppError(401, 'INVALID_OAUTH_CODE', 'İstifadəçi tapılmadı');
  }

  if (otcPayload.isNewUser) {
    const updateFields: Partial<typeof schema.users.$inferInsert> = {};
    if (input.fullName !== undefined) {
      updateFields.fullName = assertValidFullName(input.fullName);
    }
    if (input.gender !== undefined) updateFields.gender = input.gender;
    if (input.birthYear !== undefined) updateFields.birthYear = input.birthYear;
    if (input.grade !== undefined) updateFields.grade = input.grade;
    if (input.examGroup !== undefined) updateFields.examGroup = input.examGroup;
    if (input.targetScore !== undefined) updateFields.targetScore = input.targetScore;
    if (input.dailyGoalMinutes !== undefined) updateFields.dailyGoalMinutes = input.dailyGoalMinutes;

    if (Object.keys(updateFields).length > 0) {
      updateFields.updatedAt = new Date().toISOString();
      const updated = await db
        .update(schema.users)
        .set(updateFields)
        .where(eq(schema.users.id, user.id))
        .returning()
        .get();
      if (updated) {
        user = updated;
      }
    }
  }

  const isPro = await hasActiveProSubscription(db, user.id);
  const authResponse = await issueAuthResponse(db, c.env.JWT_SECRET, user, isPro, {
    platform: input.platform,
    deviceName: input.deviceName,
  });

  return c.json(authResponse, 200);
});
