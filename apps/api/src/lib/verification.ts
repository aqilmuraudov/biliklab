import type { VerificationChannel, VerificationPurpose } from '@biliklab/shared';
import { and, desc, eq, gt, isNull } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { Env } from '../types/env';
import { constantTimeStringEqual, generateOtp6, sha256Hex } from './crypto';
import { AppError } from './errors';
import type { Database } from './user-mapper';

/** Verification code lifetime (10 minutes). */
export const VERIFICATION_CODE_TTL_SECONDS = 600;
const COOLDOWN_SECONDS = 60;
const HOURLY_LIMIT = 5;
const HOURLY_TTL_SECONDS = 3_600;
const MAX_VERIFICATION_ATTEMPTS = 5;

const DEFAULT_MAIL_FROM = 'noreply@maplayworks.cv';
const MAIL_SUBJECT = 'Tusi təsdiq kodu';
const WHATSAPP_GRAPH_VERSION = 'v21.0';

const EMAIL_TARGET_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const PHONE_TARGET_REGEX = /^\+?\d{9,15}$/;
const OTP_CODE_REGEX = /^\d{6}$/;

const PURPOSE_LABELS: Record<VerificationPurpose, string> = {
  register: 'Qeydiyyat',
  login: 'Giriş',
  admin_login: 'Admin girişi',
};

export interface VerificationTarget {
  channel: VerificationChannel;
  target: string;
  purpose: VerificationPurpose;
}

export interface CreatedVerificationCode {
  channel: VerificationChannel;
  target: string;
  purpose: VerificationPurpose;
  expiresAt: string;
  expiresInSeconds: number;
}

/**
 * Normalizes and validates the delivery target so the same value is used to store,
 * hash, deliver and later compare a code.
 */
export function normalizeVerificationTarget(
  channel: VerificationChannel,
  target: string
): string {
  const trimmed = target.trim();

  if (channel === 'email') {
    const normalized = trimmed.toLowerCase();
    if (!EMAIL_TARGET_REGEX.test(normalized)) {
      throw new AppError(400, 'INVALID_EMAIL_TARGET', 'E-poçt ünvanı düzgün deyil');
    }
    return normalized;
  }

  const digits = trimmed.replace(/[\s()-]/g, '');
  if (!PHONE_TARGET_REGEX.test(digits)) {
    throw new AppError(
      400,
      'INVALID_PHONE_TARGET',
      'WhatsApp nömrəsi beynəlxalq formatda olmalıdır (+994XXXXXXXXX)'
    );
  }
  return digits.startsWith('+') ? digits : `+${digits}`;
}

/**
 * Masks a target for API responses so the raw address/number is never echoed back.
 */
export function maskVerificationTarget(
  channel: VerificationChannel,
  target: string
): string {
  if (channel === 'email') {
    const [name = '', domain = ''] = target.split('@');
    if (!domain) {
      return '***';
    }
    const visible = name.slice(0, 2);
    return `${visible}${'*'.repeat(Math.max(1, name.length - visible.length))}@${domain}`;
  }

  if (target.length <= 6) {
    return `${target.slice(0, 2)}***`;
  }
  return `${target.slice(0, 4)}***${target.slice(-2)}`;
}

function codeHashInput(code: string, target: string, purpose: VerificationPurpose): string {
  return `${code}:${target}:${purpose}`;
}

function cooldownKey(channel: VerificationChannel, target: string): string {
  return `otp:cooldown:${channel}:${target}`;
}

function hourlyKey(channel: VerificationChannel, target: string): string {
  return `otp:hourly:${channel}:${target}`;
}

interface RateLimitSnapshot {
  cooldownActive: boolean;
  hourlyCount: number;
}

/**
 * Reads the per-target cooldown and hourly counters. KV failures fail open on reads so a
 * transient KV issue cannot block login; brute force is still bounded by the DB attempt counter.
 */
async function readRateLimitSnapshot(
  env: Env,
  channel: VerificationChannel,
  target: string
): Promise<RateLimitSnapshot> {
  try {
    const [cooldown, hourly] = await Promise.all([
      env.KV.get(cooldownKey(channel, target)),
      env.KV.get(hourlyKey(channel, target)),
    ]);
    const hourlyCount = Number.parseInt(hourly ?? '0', 10);
    return {
      cooldownActive: cooldown !== null,
      hourlyCount: Number.isFinite(hourlyCount) && hourlyCount > 0 ? hourlyCount : 0,
    };
  } catch (err) {
    console.warn('Verification rate-limit read failed (failing open):', err);
    return { cooldownActive: false, hourlyCount: 0 };
  }
}

async function registerSuccessfulSend(
  env: Env,
  channel: VerificationChannel,
  target: string,
  hourlyCount: number
): Promise<void> {
  try {
    await Promise.all([
      env.KV.put(cooldownKey(channel, target), new Date().toISOString(), {
        expirationTtl: COOLDOWN_SECONDS,
      }),
      env.KV.put(hourlyKey(channel, target), String(hourlyCount + 1), {
        expirationTtl: HOURLY_TTL_SECONDS,
      }),
    ]);
  } catch (err) {
    console.warn('Verification rate-limit write failed (failing open):', err);
  }
}

async function sendVerificationEmail(
  env: Env,
  to: string,
  code: string,
  purpose: VerificationPurpose
): Promise<void> {
  const apiUrl = env.MAIL_API_URL?.trim();
  const apiKey = env.MAIL_API_KEY?.trim();

  if (!apiUrl || !apiKey) {
    throw new AppError(
      503,
      'EMAIL_DELIVERY_NOT_CONFIGURED',
      'E-poçt göndərmə servisi hələ qoşulmayıb (MAIL_API_URL/MAIL_API_KEY).'
    );
  }

  const from = env.MAIL_FROM?.trim() || DEFAULT_MAIL_FROM;
  const purposeLabel = PURPOSE_LABELS[purpose];
  const text = [
    `Tusi təsdiq kodu: ${code}`,
    '',
    `Məqsəd: ${purposeLabel}`,
    `Kod ${VERIFICATION_CODE_TTL_SECONDS / 60} dəqiqə etibarlıdır.`,
    'Bu kodu heç kimlə paylaşmayın. Kodu siz istəməmisinizsə, bu məktubu nəzərə almayın.',
  ].join('\n');

  const html = [
    '<div style="font-family:Inter,Arial,sans-serif;line-height:1.6;color:#191B22">',
    '<p style="margin:0 0 8px">Tusi təsdiq kodu:</p>',
    `<p style="font-size:28px;font-weight:700;letter-spacing:6px;margin:0 0 16px;color:#006C49">${code}</p>`,
    `<p style="margin:0 0 4px">Məqsəd: ${purposeLabel}</p>`,
    `<p style="margin:0 0 4px">Kod ${VERIFICATION_CODE_TTL_SECONDS / 60} dəqiqə etibarlıdır.</p>`,
    '<p style="margin:0;color:#4B5563">Bu kodu heç kimlə paylaşmayın. Kodu siz istəməmisinizsə, bu məktubu nəzərə almayın.</p>',
    '</div>',
  ].join('');

  let response: Response;
  try {
    response = await fetch(apiUrl, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject: MAIL_SUBJECT,
        text,
        html,
      }),
    });
  } catch (err) {
    console.error('Mail provider request failed:', err);
    throw new AppError(
      502,
      'EMAIL_DELIVERY_FAILED',
      'E-poçt göndərilə bilmədi. Bir az sonra yenidən cəhd edin.'
    );
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('Mail provider rejected the message:', response.status, detail.slice(0, 300));
    throw new AppError(
      502,
      'EMAIL_DELIVERY_FAILED',
      'E-poçt göndərilə bilmədi. Bir az sonra yenidən cəhd edin.'
    );
  }
}

async function sendVerificationWhatsApp(
  env: Env,
  to: string,
  code: string,
  purpose: VerificationPurpose
): Promise<void> {
  const accessToken = env.WHATSAPP_ACCESS_TOKEN?.trim();
  const phoneNumberId = env.WHATSAPP_PHONE_NUMBER_ID?.trim();

  if (!accessToken || !phoneNumberId) {
    throw new AppError(503, 'WHATSAPP_NOT_CONFIGURED', 'WhatsApp təsdiq servisi hələ qoşulmayıb.');
  }

  const endpoint = `https://graph.facebook.com/${WHATSAPP_GRAPH_VERSION}/${phoneNumberId}/messages`;
  const purposeLabel = PURPOSE_LABELS[purpose];
  const body = [
    `Tusi təsdiq kodu: ${code}`,
    '',
    `Məqsəd: ${purposeLabel}. Kod ${VERIFICATION_CODE_TTL_SECONDS / 60} dəqiqə etibarlıdır.`,
    'Kodu heç kimlə paylaşmayın.',
  ].join('\n');

  let response: Response;
  try {
    response = await fetch(endpoint, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        messaging_product: 'whatsapp',
        recipient_type: 'individual',
        to: to.replace(/^\+/, ''),
        type: 'text',
        text: { preview_url: false, body },
      }),
    });
  } catch (err) {
    console.error('WhatsApp Cloud API request failed:', err);
    throw new AppError(
      502,
      'WHATSAPP_DELIVERY_FAILED',
      'WhatsApp mesajı göndərilə bilmədi. Bir az sonra yenidən cəhd edin.'
    );
  }

  if (!response.ok) {
    const detail = await response.text().catch(() => '');
    console.error('WhatsApp Cloud API rejected the message:', response.status, detail.slice(0, 300));
    throw new AppError(
      502,
      'WHATSAPP_DELIVERY_FAILED',
      'WhatsApp mesajı göndərilə bilmədi. Bir az sonra yenidən cəhd edin.'
    );
  }
}

/**
 * Generates a 6-digit code, stores only its SHA-256 hash and delivers it over the requested
 * channel. The plaintext code never leaves this function: no response body, no logs, no cache.
 *
 * Delivery failures delete the just-stored row and surface an honest 503/502 so the caller can
 * never pretend a code was sent.
 */
export async function createAndSendVerificationCode(
  env: Env,
  db: Database,
  params: VerificationTarget
): Promise<CreatedVerificationCode> {
  const target = normalizeVerificationTarget(params.channel, params.target);
  const { channel, purpose } = params;

  const snapshot = await readRateLimitSnapshot(env, channel, target);
  if (snapshot.cooldownActive) {
    throw new AppError(
      429,
      'VERIFICATION_RATE_LIMITED',
      'Təsdiq kodu yalnız 60 saniyədən bir göndərilə bilər. Bir az sonra yenidən cəhd edin.'
    );
  }
  if (snapshot.hourlyCount >= HOURLY_LIMIT) {
    throw new AppError(
      429,
      'VERIFICATION_RATE_LIMITED',
      'Bu ünvana son 1 saat ərzində 5 kod göndərilib. Bir saat sonra yenidən cəhd edin.'
    );
  }

  const code = generateOtp6();
  const codeHash = await sha256Hex(codeHashInput(code, target, purpose));
  const expiresAt = new Date(Date.now() + VERIFICATION_CODE_TTL_SECONDS * 1000).toISOString();
  const id = crypto.randomUUID();

  await db.insert(schema.authVerificationCodes).values({
    id,
    channel,
    target,
    purpose,
    codeHash,
    attempts: 0,
    expiresAt,
    consumedAt: null,
  });

  try {
    if (channel === 'email') {
      await sendVerificationEmail(env, target, code, purpose);
    } else {
      await sendVerificationWhatsApp(env, target, code, purpose);
    }
  } catch (err) {
    try {
      await db
        .delete(schema.authVerificationCodes)
        .where(eq(schema.authVerificationCodes.id, id));
    } catch (cleanupErr) {
      console.error('Failed to roll back unsent verification code:', cleanupErr);
    }
    throw err;
  }

  await registerSuccessfulSend(env, channel, target, snapshot.hourlyCount);

  return {
    channel,
    target,
    purpose,
    expiresAt,
    expiresInSeconds: VERIFICATION_CODE_TTL_SECONDS,
  };
}

/**
 * Verifies a submitted code against the newest unconsumed, unexpired row for
 * `(channel, target, purpose)`. Mismatches increment `attempts`; 5 attempts lock the row.
 */
export async function verifyStoredCode(
  db: Database,
  params: VerificationTarget & { code: string }
): Promise<boolean> {
  const target = normalizeVerificationTarget(params.channel, params.target);
  const code = params.code.trim();

  if (!OTP_CODE_REGEX.test(code)) {
    throw new AppError(400, 'INVALID_VERIFICATION_CODE', 'Təsdiq kodu 6 rəqəmdən ibarət olmalıdır');
  }

  const nowIso = new Date().toISOString();
  const row = await db
    .select({
      id: schema.authVerificationCodes.id,
      codeHash: schema.authVerificationCodes.codeHash,
      attempts: schema.authVerificationCodes.attempts,
    })
    .from(schema.authVerificationCodes)
    .where(
      and(
        eq(schema.authVerificationCodes.channel, params.channel),
        eq(schema.authVerificationCodes.target, target),
        eq(schema.authVerificationCodes.purpose, params.purpose),
        isNull(schema.authVerificationCodes.consumedAt),
        gt(schema.authVerificationCodes.expiresAt, nowIso)
      )
    )
    .orderBy(desc(schema.authVerificationCodes.expiresAt))
    .limit(1)
    .get();

  if (!row) {
    throw new AppError(
      400,
      'CODE_EXPIRED_OR_INVALID',
      'Kodun vaxtı bitib və ya kod tapılmadı. Yeni kod istəyin.'
    );
  }

  if (row.attempts >= MAX_VERIFICATION_ATTEMPTS) {
    throw new AppError(
      429,
      'CODE_TOO_MANY_ATTEMPTS',
      'Bu kod üçün cəhd limiti bitdi. Yeni kod istəyin.'
    );
  }

  const expectedHash = await sha256Hex(codeHashInput(code, target, params.purpose));
  if (!constantTimeStringEqual(expectedHash, row.codeHash)) {
    await db
      .update(schema.authVerificationCodes)
      .set({ attempts: row.attempts + 1 })
      .where(eq(schema.authVerificationCodes.id, row.id));

    throw new AppError(400, 'INVALID_VERIFICATION_CODE', 'Təsdiq kodu yanlışdır');
  }

  await db
    .update(schema.authVerificationCodes)
    .set({ consumedAt: nowIso })
    .where(
      and(
        eq(schema.authVerificationCodes.id, row.id),
        isNull(schema.authVerificationCodes.consumedAt)
      )
    );

  return true;
}
