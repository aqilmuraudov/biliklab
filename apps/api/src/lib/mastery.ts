import { updateTopicMasterySm2 } from '@biliklab/shared';
import { and, eq, inArray } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { Database } from './user-mapper';

export const D1_INSERT_CHUNK_SIZE = 8;
export const D1_IN_ARRAY_CHUNK_SIZE = 50;

export interface TopicMasteryAggregate {
  subjectId: string;
  total: number;
  correct: number;
}

/**
 * Updates SM-2 spaced-repetition mastery rows in D1 for each topic aggregate.
 */
export async function updateUserTopicMastery(
  db: Database,
  userId: string,
  topicAggregates: Map<string, TopicMasteryAggregate>,
  nowIso: string
): Promise<void> {
  const topicIds = Array.from(topicAggregates.keys());
  if (topicIds.length === 0) return;

  const existingMasteryRows: (typeof schema.userTopicMastery.$inferSelect)[] = [];
  for (let i = 0; i < topicIds.length; i += D1_IN_ARRAY_CHUNK_SIZE) {
    const chunk = topicIds.slice(i, i + D1_IN_ARRAY_CHUNK_SIZE);
    const rows = await db
      .select()
      .from(schema.userTopicMastery)
      .where(
        and(
          eq(schema.userTopicMastery.userId, userId),
          inArray(schema.userTopicMastery.topicId, chunk)
        )
      )
      .all();
    existingMasteryRows.push(...rows);
  }

  const masteryMap = new Map(existingMasteryRows.map((m) => [m.topicId, m]));

  for (const [topicId, agg] of topicAggregates.entries()) {
    if (agg.total <= 0) continue;

    const existing = masteryMap.get(topicId);
    const sessionAccuracyPct = Math.round((agg.correct / agg.total) * 100);
    const sm2 = updateTopicMasterySm2({
      currentMastery: existing?.masteryScore ?? 0,
      currentEaseFactor: existing?.easeFactor ?? 2.5,
      currentIntervalDays: existing?.intervalDays ?? 1,
      sessionAccuracyPct,
    });

    const nextReviewAt = new Date(
      Date.now() + sm2.intervalDays * 24 * 60 * 60 * 1000
    ).toISOString();

    const nextAttempted = (existing?.questionsAttempted ?? 0) + agg.total;
    const nextCorrect = (existing?.questionsCorrect ?? 0) + agg.correct;

    await db
      .insert(schema.userTopicMastery)
      .values({
        userId,
        topicId,
        subjectId: agg.subjectId,
        lessonCompleted: existing?.lessonCompleted ?? 0,
        cardsReadCount: existing?.cardsReadCount ?? 0,
        questionsAttempted: nextAttempted,
        questionsCorrect: nextCorrect,
        masteryScore: sm2.masteryScore,
        easeFactor: sm2.easeFactor,
        intervalDays: sm2.intervalDays,
        nextReviewAt,
        updatedAt: nowIso,
      })
      .onConflictDoUpdate({
        target: [schema.userTopicMastery.userId, schema.userTopicMastery.topicId],
        set: {
          questionsAttempted: nextAttempted,
          questionsCorrect: nextCorrect,
          masteryScore: sm2.masteryScore,
          easeFactor: sm2.easeFactor,
          intervalDays: sm2.intervalDays,
          nextReviewAt,
          updatedAt: nowIso,
        },
      });
  }
}
