import {
  type BillingStatusDto,
  createCheckoutSchema,
  redeemPromoSchema,
  SUBSCRIPTION_PRICE_QEPIK,
} from '@biliklab/shared';
import { and, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import * as schema from '../db/schema';
import { AppError } from '../lib/errors';
import { createDb, type Database, getActiveProSubscription } from '../lib/user-mapper';
import { parseJsonBody } from '../lib/validation';
import { requireAuth } from '../middleware/auth';
import type { AppEnv } from '../types/env';

const VALID_BETA_PROMO_CODES = new Set([
  'BILIKLAB2026',
  'OFISBETA',
  'PRO30',
  'BETA5AZN',
]);

const THIRTY_DAYS_MS = 30 * 24 * 60 * 60 * 1000;
const YEARLY_PRICE_QEPIK = 4800;

async function getActiveBillingStatus(db: Database, userId: string): Promise<BillingStatusDto> {
  const activeSub = await getActiveProSubscription(db, userId);

  if (!activeSub) {
    return {
      isPro: false,
      plan: 'free',
      status: 'none',
      priceQepik: SUBSCRIPTION_PRICE_QEPIK,
      expiresAt: null,
      provider: null,
    };
  }

  return {
    isPro: activeSub.plan === 'pro_monthly' || activeSub.plan === 'pro_yearly',
    plan: activeSub.plan,
    status: activeSub.status,
    priceQepik:
      activeSub.priceQepik > 0 ? activeSub.priceQepik : SUBSCRIPTION_PRICE_QEPIK,
    expiresAt: activeSub.expiresAt,
    provider: activeSub.provider,
  };
}

export const billingRoutes = new Hono<AppEnv>();

billingRoutes.get('/status', requireAuth, async (c) => {
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const status = await getActiveBillingStatus(db, userId);
  return c.json(status, 200);
});

billingRoutes.post('/promo/redeem', requireAuth, async (c) => {
  const input = await parseJsonBody(c, redeemPromoSchema);
  const normalizedCode = input.code.trim().toUpperCase();

  if (!VALID_BETA_PROMO_CODES.has(normalizedCode)) {
    throw new AppError(400, 'INVALID_PROMO_CODE', 'Promo kod yanlışdır və ya vaxtı bitib');
  }

  const db = createDb(c.env.DB);
  const userId = c.get('userId');

  const priorRedemption = await db
    .select({ code: schema.promoRedemptions.code })
    .from(schema.promoRedemptions)
    .where(
      and(
        eq(schema.promoRedemptions.userId, userId),
        eq(schema.promoRedemptions.code, normalizedCode)
      )
    )
    .get();

  if (priorRedemption) {
    throw new AppError(
      409,
      'PROMO_ALREADY_REDEEMED',
      'Bu promo koddan artıq istifadə etmisiniz'
    );
  }

  const existing = await getActiveBillingStatus(db, userId);
  if (existing.isPro) {
    return c.json(
      {
        ...existing,
        alreadyActive: true,
        billing: existing,
        messageAz: 'BilikLab Pro abunəliyiniz artıq aktivdir.',
      },
      200
    );
  }

  const nowMs = Date.now();
  const startsAt = new Date(nowMs).toISOString();
  const expiresAt = new Date(nowMs + THIRTY_DAYS_MS).toISOString();

  // Record redemption with PK (user_id, code) first to prevent concurrent double-redeem
  try {
    await db.insert(schema.promoRedemptions).values({
      userId,
      code: normalizedCode,
      redeemedAt: startsAt,
    });
  } catch {
    throw new AppError(
      409,
      'PROMO_ALREADY_REDEEMED',
      'Bu promo koddan artıq istifadə etmisiniz'
    );
  }

  await db.insert(schema.subscriptions).values({
    id: crypto.randomUUID(),
    userId,
    plan: 'pro_monthly',
    status: 'active',
    provider: 'promo',
    externalRef: normalizedCode,
    priceQepik: 0,
    startsAt,
    expiresAt,
    createdAt: startsAt,
  });

  const billing: BillingStatusDto = {
    isPro: true,
    plan: 'pro_monthly',
    status: 'active',
    priceQepik: SUBSCRIPTION_PRICE_QEPIK,
    expiresAt,
    provider: 'promo',
  };

  return c.json(
    {
      activated: true,
      messageAz: 'BilikLab Pro 30 günlük aktivləşdirildi!',
      billing,
    },
    200
  );
});

billingRoutes.post('/checkout', requireAuth, async (c) => {
  const input = await parseJsonBody(c, createCheckoutSchema);
  const priceQepik =
    input.plan === 'pro_yearly' ? YEARLY_PRICE_QEPIK : SUBSCRIPTION_PRICE_QEPIK;

  return c.json(
    {
      checkoutId: crypto.randomUUID(),
      plan: input.plan,
      provider: input.provider,
      priceQepik,
      currency: 'AZN',
      status: 'pending_payment',
      noteAz: 'Onlayn ödəniş inteqrasiyası tezliklə aktivləşəcək. Promo kodunuz varsa, onu tətbiq edə bilərsiniz.',
    },
    200
  );
});
