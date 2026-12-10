import { createMiddleware } from 'hono/factory';
import { AppError } from '../lib/errors';
import type { AppEnv } from '../types/env';

export interface RateLimitOptions {
  keyPrefix: string;
  limit: number;
  windowSeconds: number;
}

interface RateLimitBucket {
  count: number;
  resetAt: number;
}

export function rateLimit(options: RateLimitOptions) {
  return createMiddleware<AppEnv>(async (c, next) => {
    const clientIp = c.req.header('cf-connecting-ip')?.trim() || 'local';
    const key = `rl:${options.keyPrefix}:${clientIp}`;
    const now = Date.now();
    const windowMs = options.windowSeconds * 1000;

    let exceeded = false;

    try {
      const raw = await c.env.KV.get(key);
      let bucket: RateLimitBucket | null = null;

      if (raw) {
        try {
          const parsed = JSON.parse(raw) as Partial<RateLimitBucket>;
          if (
            typeof parsed.count === 'number' &&
            typeof parsed.resetAt === 'number' &&
            parsed.resetAt > now
          ) {
            bucket = { count: parsed.count, resetAt: parsed.resetAt };
          }
        } catch {
          bucket = null;
        }
      }

      if (!bucket) {
        bucket = { count: 1, resetAt: now + windowMs };
      } else {
        bucket = { count: bucket.count + 1, resetAt: bucket.resetAt };
      }

      if (bucket.count > options.limit) {
        exceeded = true;
      } else {
        // Cloudflare KV requires expirationTtl >= 60 seconds
        const remainingSeconds = Math.ceil((bucket.resetAt - now) / 1000);
        const expirationTtl = Math.max(60, remainingSeconds);
        await c.env.KV.put(key, JSON.stringify(bucket), { expirationTtl });
      }
    } catch (err) {
      // Fail open gracefully if KV is unavailable or errors in local dev
      console.warn('Rate limit KV error (failing open):', err);
    }

    if (exceeded) {
      throw new AppError(
        429,
        'RATE_LIMITED',
        'Çox sorğu göndərdiniz. Bir az sonra yenidən yoxlayın.'
      );
    }

    await next();
  });
}
