import type { ExamGroup, Gender, Grade, SubGroup, UserProfile } from '@biliklab/shared';
import { and, desc, eq, gt, inArray } from 'drizzle-orm';
import { drizzle } from 'drizzle-orm/d1';
import * as schema from '../db/schema';

export type Database = ReturnType<typeof createDb>;

export function createDb(d1: D1Database) {
  return drizzle(d1, { schema });
}

export type UserRow = typeof schema.users.$inferSelect;
export type SubscriptionRow = typeof schema.subscriptions.$inferSelect;

/**
 * Shared Pro subscription lookup rule:
 * counts `pro_monthly` or `pro_yearly` with status `active` OR `grace_period` and unexpired `expiresAt`.
 */
export async function getActiveProSubscription(
  db: Database,
  userId: string
): Promise<SubscriptionRow | undefined> {
  const nowIso = new Date().toISOString();
  return db
    .select()
    .from(schema.subscriptions)
    .where(
      and(
        eq(schema.subscriptions.userId, userId),
        inArray(schema.subscriptions.plan, ['pro_monthly', 'pro_yearly']),
        inArray(schema.subscriptions.status, ['active', 'grace_period']),
        gt(schema.subscriptions.expiresAt, nowIso)
      )
    )
    .orderBy(desc(schema.subscriptions.expiresAt), desc(schema.subscriptions.createdAt))
    .limit(1)
    .get();
}

export async function hasActiveProSubscription(db: Database, userId: string): Promise<boolean> {
  const activeSub = await getActiveProSubscription(db, userId);
  return Boolean(activeSub);
}

export function toUserProfile(row: UserRow, isPro: boolean): UserProfile {
  return {
    id: row.id,
    studentUid: row.studentUid,
    email: row.email,
    phone: row.phone,
    fullName: row.fullName,
    avatarUrl: row.avatarUrl,
    gender: (row.gender as Gender | null) ?? null,
    birthYear: row.birthYear ?? null,
    grade: row.grade as Grade,
    examGroup: row.examGroup as ExamGroup,
    subGroup: (row.subGroup as SubGroup | null) ?? null,
    targetScore: row.targetScore,
    targetMajor: row.targetMajor,
    dailyGoalMinutes: row.dailyGoalMinutes,
    onboardingTutorialWatched: row.onboardingTutorialWatched === 1,
    profileSetupRequired: row.profileSetupComplete === 0,
    streakDays: row.streakDays,
    longestStreak: row.longestStreak,
    totalXp: row.totalXp,
    lastActiveDate: row.lastActiveDate,
    role: row.role,
    isPro,
    createdAt: row.createdAt,
  };
}
