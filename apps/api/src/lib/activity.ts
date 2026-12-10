import type { ActivityTotalsDto, DayActivityDto } from '@biliklab/shared';
import { eq, sql } from 'drizzle-orm';
import * as schema from '../db/schema';
import { AppError } from './errors';
import type { Database } from './user-mapper';

const BAKU_OFFSET_MS = 4 * 60 * 60 * 1000;
const DAY_MS = 24 * 60 * 60 * 1000;

/**
 * Returns a Date shifted by Asia/Baku (+04:00) so `getUTC*()` reflects Baku wall-clock fields.
 */
export function getBakuNowDate(nowMs = Date.now()): Date {
  return new Date(nowMs + BAKU_OFFSET_MS);
}

/**
 * Formats a UTC-shifted Date as YYYY-MM-DD.
 */
export function formatUtcDateString(date: Date): string {
  return date.toISOString().slice(0, 10);
}

/**
 * Returns YYYY-MM-DD in Asia/Baku (UTC+4, no DST).
 */
export function getBakuDateString(daysAgo = 0): string {
  const bakuMs = Date.now() + BAKU_OFFSET_MS - daysAgo * DAY_MS;
  return new Date(bakuMs).toISOString().slice(0, 10);
}

/**
 * Parses a strict YYYY-MM-DD string into UTC midnight milliseconds, or null if invalid.
 */
export function parseYmdToUtcMs(ymd: string): number | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) {
    return null;
  }
  const [yStr, mStr, dStr] = ymd.split('-');
  const y = Number(yStr);
  const m = Number(mStr);
  const d = Number(dStr);
  const ms = Date.UTC(y, m - 1, d);
  const check = new Date(ms);
  if (
    check.getUTCFullYear() !== y ||
    check.getUTCMonth() !== m - 1 ||
    check.getUTCDate() !== d
  ) {
    return null;
  }
  return ms;
}

/**
 * Computes non-negative calendar days remaining until EXAM_DATE (YYYY-MM-DD) in Asia/Baku.
 */
export function computeDaysUntilExam(
  examDateRaw: string | undefined,
  todayBaku: string
): number | null {
  const trimmed = examDateRaw?.trim();
  if (!trimmed) return null;

  const examMs = parseYmdToUtcMs(trimmed);
  const todayMs = parseYmdToUtcMs(todayBaku);
  if (examMs === null || todayMs === null) {
    return null;
  }

  const diffDays = Math.round((examMs - todayMs) / DAY_MS);
  return diffDays >= 0 ? diffDays : null;
}

export function emptyDayActivity(date: string): DayActivityDto {
  return {
    date,
    studyMinutes: 0,
    questionsSolved: 0,
    correctAnswers: 0,
    lessonsCompleted: 0,
    xpEarned: 0,
  };
}

/**
 * Builds a chronological zero-filled array of `daysCount` days ending at `endDaysAgo`.
 */
export function buildZeroFilledDailyRange(
  daysCount: number,
  endDaysAgo: number,
  rowsByDate: Map<string, DayActivityDto>
): DayActivityDto[] {
  const out: DayActivityDto[] = [];
  for (let offset = daysCount - 1; offset >= 0; offset--) {
    const date = getBakuDateString(endDaysAgo + offset);
    out.push(rowsByDate.get(date) ?? emptyDayActivity(date));
  }
  return out;
}

export function computeActivityTotals(rows: DayActivityDto[]): ActivityTotalsDto {
  let studyMinutes = 0;
  let questionsSolved = 0;
  let correctAnswers = 0;
  let lessonsCompleted = 0;
  let xpEarned = 0;
  let activeDays = 0;

  for (const row of rows) {
    studyMinutes += row.studyMinutes;
    questionsSolved += row.questionsSolved;
    correctAnswers += row.correctAnswers;
    lessonsCompleted += row.lessonsCompleted;
    xpEarned += row.xpEarned;
    if (
      row.studyMinutes > 0 ||
      row.questionsSolved > 0 ||
      row.lessonsCompleted > 0 ||
      row.xpEarned > 0
    ) {
      activeDays += 1;
    }
  }

  return {
    studyMinutes,
    questionsSolved,
    correctAnswers,
    lessonsCompleted,
    xpEarned,
    activeDays,
    accuracyPct:
      questionsSolved > 0 ? Math.round((correctAnswers / questionsSolved) * 100) : null,
  };
}

export interface RecordStudyActivityInput {
  userId: string;
  xpEarned: number;
  questionsSolved: number;
  correctAnswers: number;
  studyMinutes: number;
  lessonsCompleted?: number;
  nowIso?: string;
}

export interface RecordStudyActivityResult {
  streakDays: number;
  longestStreak: number;
  totalXp: number;
  activityDate: string;
}

/**
 * Atomically updates user XP/streak (Asia/Baku date) and daily_activity aggregates.
 */
export async function recordStudyActivity(
  db: Database,
  input: RecordStudyActivityInput
): Promise<RecordStudyActivityResult> {
  const nowIso = input.nowIso ?? new Date().toISOString();
  const todayBaku = getBakuDateString(0);
  const yesterdayBaku = getBakuDateString(1);

  const user = await db
    .select({
      id: schema.users.id,
      streakDays: schema.users.streakDays,
      longestStreak: schema.users.longestStreak,
      totalXp: schema.users.totalXp,
      lastActiveDate: schema.users.lastActiveDate,
    })
    .from(schema.users)
    .where(eq(schema.users.id, input.userId))
    .get();

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'İstifadəçi tapılmadı');
  }

  let nextStreak: number;
  if (user.lastActiveDate === todayBaku) {
    nextStreak = Math.max(1, user.streakDays);
  } else if (user.lastActiveDate === yesterdayBaku) {
    nextStreak = user.streakDays + 1;
  } else {
    nextStreak = 1;
  }

  const nextLongestStreak = Math.max(user.longestStreak, nextStreak);
  const nextTotalXp = user.totalXp + input.xpEarned;
  const lessonsCompleted = input.lessonsCompleted ?? 0;

  await db
    .update(schema.users)
    .set({
      totalXp: nextTotalXp,
      streakDays: nextStreak,
      longestStreak: nextLongestStreak,
      lastActiveDate: todayBaku,
      updatedAt: nowIso,
    })
    .where(eq(schema.users.id, input.userId));

  await db
    .insert(schema.dailyActivity)
    .values({
      userId: input.userId,
      activityDate: todayBaku,
      studyMinutes: input.studyMinutes,
      questionsSolved: input.questionsSolved,
      correctAnswers: input.correctAnswers,
      lessonsCompleted,
      xpEarned: input.xpEarned,
    })
    .onConflictDoUpdate({
      target: [schema.dailyActivity.userId, schema.dailyActivity.activityDate],
      set: {
        studyMinutes: sql`${schema.dailyActivity.studyMinutes} + ${input.studyMinutes}`,
        questionsSolved: sql`${schema.dailyActivity.questionsSolved} + ${input.questionsSolved}`,
        correctAnswers: sql`${schema.dailyActivity.correctAnswers} + ${input.correctAnswers}`,
        lessonsCompleted: sql`${schema.dailyActivity.lessonsCompleted} + ${lessonsCompleted}`,
        xpEarned: sql`${schema.dailyActivity.xpEarned} + ${input.xpEarned}`,
      },
    });

  return {
    streakDays: nextStreak,
    longestStreak: nextLongestStreak,
    totalXp: nextTotalXp,
    activityDate: todayBaku,
  };
}
