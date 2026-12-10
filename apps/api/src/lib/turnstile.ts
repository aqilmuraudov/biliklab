import type { Context } from 'hono';
import { createMiddleware } from 'hono/factory';
import type { AppEnv, Env } from '../types/env';
import { AppError } from './errors';

const TURNSTILE_VERIFY_ENDPOINT = 'https://challenges.cloudflare.com/turnstile/v0/siteverify';
const MAX_TURNSTILE_TOKEN_LENGTH = 4_096;

export interface TurnstileVerifyOptions {
  /**
   * When `true`, a missing `TURNSTILE_SECRET_KEY` is treated as a verification failure
   * instead of a graceful "not configured" pass. Strict flows (admin login) use this so an
   * unprovisioned secret can never silently disable the bot check once it is required.
   */
  requireSecret?: boolean;
}

export interface TurnstileVerifyResult {
  ok: boolean;
  reason?: string;
}

/**
 * Turnstile is only enforced once the secret exists in the Worker environment.
 * Callers expose this flag to the client (`turnstileEnforced`) so the admin panel knows
 * whether it must render the widget.
 */
export function isTurnstileEnforced(env: Env): boolean {
  return Boolean(env.TURNSTILE_SECRET_KEY?.trim());
}

/**
 * Resolves the caller IP for Turnstile `remoteip` and for brute-force bucket keys.
 */
export function resolveClientIp(c: Context<AppEnv>): string | undefined {
  const connectingIp = c.req.header('cf-connecting-ip')?.trim();
  if (connectingIp) {
    return connectingIp;
  }

  const forwarded = c.req.header('x-forwarded-for')?.split(',')[0]?.trim();
  return forwarded && forwarded.length > 0 ? forwarded : undefined;
}

/**
 * Verifies a Cloudflare Turnstile token against `siteverify`.
 *
 * - Secret not provisioned: returns `{ ok: true, reason: 'not_configured' }` so DB-backed
 *   login keeps working, unless the caller opted into `requireSecret`.
 * - Secret provisioned: the token becomes mandatory and is verified server-side (fail closed
 *   on missing token, provider error, or network failure).
 */
export async function verifyTurnstileToken(
  token: string | undefined,
  secret: string | undefined,
  remoteIp?: string,
  options: TurnstileVerifyOptions = {}
): Promise<TurnstileVerifyResult> {
  const secretKey = secret?.trim();
  if (!secretKey) {
    return options.requireSecret
      ? { ok: false, reason: 'secret_not_configured' }
      : { ok: true, reason: 'not_configured' };
  }

  const response = token?.trim();
  if (!response) {
    return { ok: false, reason: 'missing_token' };
  }
  if (response.length > MAX_TURNSTILE_TOKEN_LENGTH) {
    return { ok: false, reason: 'invalid_token' };
  }

  const form = new URLSearchParams();
  form.set('secret', secretKey);
  form.set('response', response);
  if (remoteIp) {
    form.set('remoteip', remoteIp);
  }

  try {
    const res = await fetch(TURNSTILE_VERIFY_ENDPOINT, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: form.toString(),
    });

    if (!res.ok) {
      console.error('Turnstile siteverify returned non-OK status:', res.status);
      return { ok: false, reason: 'verify_unavailable' };
    }

    const payload = (await res.json()) as {
      success?: boolean;
      'error-codes'?: string[];
    };

    if (payload.success === true) {
      return { ok: true };
    }

    return {
      ok: false,
      reason: payload['error-codes']?.[0] ?? 'verification_failed',
    };
  } catch (err) {
    console.error('Turnstile siteverify request failed:', err);
    return { ok: false, reason: 'verify_unreachable' };
  }
}

function normalizeOrigin(value: string): string {
  return value.trim().replace(/\/+$/, '').toLowerCase();
}

/**
 * Parses `ADMIN_ALLOWED_ORIGINS` (comma separated). Empty means "not configured yet".
 */
export function getAllowedAdminOrigins(env: Env): string[] {
  const raw = env.ADMIN_ALLOWED_ORIGINS?.trim();
  if (!raw) {
    return [];
  }

  return raw
    .split(',')
    .map((item) => normalizeOrigin(item))
    .filter((item) => item.length > 0);
}

/**
 * Origin gate for every admin surface. Once `ADMIN_ALLOWED_ORIGINS` is configured, a request
 * without an `Origin` header (or from an unknown origin) is rejected with 403 ORIGIN_FORBIDDEN.
 */
export function assertAllowedAdminOrigin(c: Context<AppEnv>): void {
  const allowed = getAllowedAdminOrigins(c.env);
  if (allowed.length === 0 || allowed.includes('*')) {
    return;
  }

  const origin = c.req.header('Origin');
  const normalized = origin ? normalizeOrigin(origin) : '';
  if (!normalized || !allowed.includes(normalized)) {
    throw new AppError(
      403,
      'ORIGIN_FORBIDDEN',
      'Bu mənbədən admin girişi icazəli deyil'
    );
  }
}

/**
 * Hono middleware form of {@link assertAllowedAdminOrigin}.
 */
export const requireAllowedAdminOrigin = createMiddleware<AppEnv>(async (c, next) => {
  assertAllowedAdminOrigin(c);
  await next();
});
