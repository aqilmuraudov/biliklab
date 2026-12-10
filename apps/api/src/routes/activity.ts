import {
  type ActivityHistoryDto,
  activityHistoryQuerySchema,
  AZ_SHORT_MONTHS,
  AZ_SHORT_WEEKDAYS,
  type DayActivityDto,
} from '@biliklab/shared';
import { and, eq, gte, lte } from 'drizzle-orm';
import { Hono } from 'hono';
import * as schema from '../db/schema';
import {
  buildZeroFilledDailyRange,
  computeActivityTotals,
  emptyDayActivity,
  formatUtcDateString,
  getBakuDateString,
  getBakuNowDate,
  parseYmdToUtcMs,
} from '../lib/activity';
import { AppError } from '../lib/errors';
import { createDb } from '../lib/user-mapper';
import { requireAuth } from '../middleware/auth';
import type { AppEnv } from '../types/env';

export const activityRoutes = new Hono<AppEnv>();

activityRoutes.get('/history', requireAuth, async (c) => {
  const parsed = activityHistoryQuerySchema.safeParse({
    range: c.req.query('range') || undefined,
  });

  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      firstIssue?.message ?? 'Sorğu parametrləri yanlışdır',
      parsed.error.flatten()
    );
  }

  const { range } = parsed.data;
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const todayBaku = getBakuDateString(0);

  let from = todayBaku;
  const to = todayBaku;
  let prevFrom = todayBaku;
  let prevTo = todayBaku;
  const monthEntries: Array<{ ym: string; date: string; label: string }> = [];

  if (range === 'week') {
    from = getBakuDateString(6);
    prevFrom = getBakuDateString(13);
    prevTo = getBakuDateString(7);
  } else if (range === 'month') {
    from = getBakuDateString(29);
    prevFrom = getBakuDateString(59);
    prevTo = getBakuDateString(30);
  } else {
    // 12 calendar months including current Asia/Baku month
    const bakuNow = getBakuNowDate();
    const curYear = bakuNow.getUTCFullYear();
    const curMonth = bakuNow.getUTCMonth(); // 0..11

    const startMonthDate = new Date(Date.UTC(curYear, curMonth - 11, 1));
    from = formatUtcDateString(startMonthDate);

    const prevStartDate = new Date(Date.UTC(curYear, curMonth - 23, 1));
    const prevEndDate = new Date(Date.UTC(curYear, curMonth - 11, 0));
    prevFrom = formatUtcDateString(prevStartDate);
    prevTo = formatUtcDateString(prevEndDate);

    for (let i = 11; i >= 0; i--) {
      const mDate = new Date(Date.UTC(curYear, curMonth - i, 1));
      const y = mDate.getUTCFullYear();
      const m = mDate.getUTCMonth();
      const ym = `${y}-${String(m + 1).padStart(2, '0')}`;
      monthEntries.push({
        ym,
        date: `${ym}-01`,
        label: AZ_SHORT_MONTHS[m] ?? ym,
      });
    }
  }

  const rows = await db
    .select()
    .from(schema.dailyActivity)
    .where(
      and(
        eq(schema.dailyActivity.userId, userId),
        gte(schema.dailyActivity.activityDate, prevFrom),
        lte(schema.dailyActivity.activityDate, to)
      )
    )
    .all();

  const currentDayRows: DayActivityDto[] = [];
  const previousDayRows: DayActivityDto[] = [];
  const currentByDate = new Map<string, DayActivityDto>();

  for (const row of rows) {
    const dto: DayActivityDto = {
      date: row.activityDate,
      studyMinutes: row.studyMinutes,
      questionsSolved: row.questionsSolved,
      correctAnswers: row.correctAnswers,
      lessonsCompleted: row.lessonsCompleted,
      xpEarned: row.xpEarned,
    };

    if (row.activityDate >= from && row.activityDate <= to) {
      currentDayRows.push(dto);
      currentByDate.set(row.activityDate, dto);
    } else if (row.activityDate >= prevFrom && row.activityDate <= prevTo) {
      previousDayRows.push(dto);
    }
  }

  let buckets: ActivityHistoryDto['buckets'] = [];

  if (range === 'week') {
    const days = buildZeroFilledDailyRange(7, 0, currentByDate);
    buckets = days.map((day) => {
      const ms = parseYmdToUtcMs(day.date);
      const weekdayIdx = ms !== null ? new Date(ms).getUTCDay() : 0;
      return {
        ...day,
        label: AZ_SHORT_WEEKDAYS[weekdayIdx] ?? day.date,
      };
    });
  } else if (range === 'month') {
    const days = buildZeroFilledDailyRange(30, 0, currentByDate);
    buckets = days.map((day) => {
      const ms = parseYmdToUtcMs(day.date);
      if (ms === null) {
        return { ...day, label: day.date };
      }
      const d = new Date(ms);
      const dayNum = d.getUTCDate();
      const monthLabel = AZ_SHORT_MONTHS[d.getUTCMonth()] ?? '';
      return {
        ...day,
        label: `${dayNum} ${monthLabel}`,
      };
    });
  } else {
    const byMonth = new Map<string, DayActivityDto>();
    for (const entry of monthEntries) {
      byMonth.set(entry.ym, emptyDayActivity(entry.date));
    }
    for (const day of currentDayRows) {
      const ym = day.date.slice(0, 7);
      const agg = byMonth.get(ym);
      if (agg) {
        agg.studyMinutes += day.studyMinutes;
        agg.questionsSolved += day.questionsSolved;
        agg.correctAnswers += day.correctAnswers;
        agg.lessonsCompleted += day.lessonsCompleted;
        agg.xpEarned += day.xpEarned;
      }
    }
    buckets = monthEntries.map((entry) => ({
      ...(byMonth.get(entry.ym) ?? emptyDayActivity(entry.date)),
      label: entry.label,
    }));
  }

  const response: ActivityHistoryDto = {
    range,
    from,
    to,
    buckets,
    totals: computeActivityTotals(currentDayRows),
    previousTotals: computeActivityTotals(previousDayRows),
  };

  return c.json(response, 200);
});
