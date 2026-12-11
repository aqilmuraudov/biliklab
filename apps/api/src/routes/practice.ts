import {
  type PracticeAttemptResultDto,
  practiceAttemptSubmitSchema,
  type PracticeSessionQuestionDto,
  type PracticeSessionResponseDto,
  type QuestionSolutionDto,
  SUBJECT_IDS,
  type SubjectId,
} from '@biliklab/shared';
import { and, asc, desc, eq, inArray, type SQL } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import * as schema from '../db/schema';
import { recordStudyActivity } from '../lib/activity';
import { AppError } from '../lib/errors';
import {
  evaluatePracticeAnswer,
  isBlankAnswer,
  safeParseJson,
  toQuestionPublicDto,
} from '../lib/evaluator';
import {
  D1_IN_ARRAY_CHUNK_SIZE,
  D1_INSERT_CHUNK_SIZE,
  type TopicMasteryAggregate,
  updateUserTopicMastery,
} from '../lib/mastery';
import { createDb, hasActiveProSubscription } from '../lib/user-mapper';
import { findProOnlyQuestionIds } from '../lib/question-access';
import { parseJsonBody } from '../lib/validation';
import { optionalAuth, requireAuth } from '../middleware/auth';
import type { AppEnv } from '../types/env';

const practiceSessionQuerySchema = z.object({
  mode: z.enum(['daily', 'weak', 'topic']).default('daily'),
  subjectId: z.enum(['all', ...SUBJECT_IDS]).default('all'),
  topicId: z.string().trim().min(1).optional(),
  limit: z.coerce.number().int().min(1).max(30).default(10),
  includeOpen: z.enum(['0', '1']).default('0'),
});

function shuffleInPlace<T>(items: T[]): T[] {
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    const tmp = copy[i];
    copy[i] = copy[j];
    copy[j] = tmp;
  }
  return copy;
}

function orderUnseenFirst<T extends { id: string }>(
  items: T[],
  seenRecencyIndex: Map<string, number>
): T[] {
  const unseen: T[] = [];
  const seen: T[] = [];
  for (const item of items) {
    if (seenRecencyIndex.has(item.id)) {
      seen.push(item);
    } else {
      unseen.push(item);
    }
  }
  // Larger recency index = older attempt, so show oldest-seen first among already seen questions
  seen.sort(
    (a, b) => (seenRecencyIndex.get(b.id) ?? 0) - (seenRecencyIndex.get(a.id) ?? 0)
  );
  return [...shuffleInPlace(unseen), ...seen];
}

export const practiceRoutes = new Hono<AppEnv>();

practiceRoutes.get('/session', optionalAuth, async (c) => {
  const rawQuery = {
    mode: c.req.query('mode') || undefined,
    subjectId: c.req.query('subjectId') || undefined,
    topicId: c.req.query('topicId') || undefined,
    limit: c.req.query('limit') || undefined,
    includeOpen: c.req.query('includeOpen') || undefined,
  };

  const parsed = practiceSessionQuerySchema.safeParse(rawQuery);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      firstIssue?.message ?? 'Sorğu parametrləri yanlışdır',
      parsed.error.flatten()
    );
  }

  const { mode, subjectId, topicId, limit, includeOpen } = parsed.data;
  if (mode === 'topic' && !topicId) {
    throw new AppError(400, 'TOPIC_ID_REQUIRED', 'Mövzu rejimi üçün topicId tələb olunur');
  }

  const db = createDb(c.env.DB);
  const userId = c.get('userId') as string | undefined;

  const allowedTypes: Array<'mcq' | 'open_numeric'> =
    includeOpen === '1' ? ['mcq', 'open_numeric'] : ['mcq'];

  const conditions: SQL[] = [
    eq(schema.questions.isPublished, 1),
    eq(schema.topics.isPublished, 1),
    inArray(schema.questions.questionType, allowedTypes),
  ];

  if (subjectId !== 'all') {
    conditions.push(eq(schema.questions.subjectId, subjectId));
  }

  if (mode === 'topic' && topicId) {
    conditions.push(eq(schema.questions.topicId, topicId));
  }

  // Deliberately omit correctAnswerJson, solutionStepsJson, and distractorNotesJson
  const allCandidateRows = await db
    .select({
      id: schema.questions.id,
      subjectId: schema.questions.subjectId,
      topicId: schema.questions.topicId,
      passageId: schema.questions.passageId,
      grade: schema.questions.grade,
      examStage: schema.questions.examStage,
      questionType: schema.questions.questionType,
      difficulty: schema.questions.difficulty,
      promptMarkdown: schema.questions.promptMarkdown,
      mediaR2Key: schema.questions.mediaR2Key,
      optionsJson: schema.questions.optionsJson,
      dimPoints: schema.questions.dimPoints,
      topicTitleAz: schema.topics.titleAz,
      dimFrequency: schema.topics.dimFrequency,
      passageTitleAz: schema.passages.titleAz,
      passageContentMarkdown: schema.passages.contentMarkdown,
    })
    .from(schema.questions)
    .innerJoin(schema.topics, eq(schema.questions.topicId, schema.topics.id))
    .leftJoin(schema.passages, eq(schema.questions.passageId, schema.passages.id))
    .where(and(...conditions))
    .all();

  // Pulsuz istifadəçiyə yalnız yoxlaya biləcəyi suallar verilir (bax lib/question-access.ts).
  const isPro = userId ? await hasActiveProSubscription(db, userId) : false;
  const proOnly = isPro ? new Set<string>() : await findProOnlyQuestionIds(db, allCandidateRows.map((r) => r.id));
  const candidateRows = allCandidateRows.filter((r) => !proOnly.has(r.id));

  const seenRecencyIndex = new Map<string, number>();
  let weakTopicMastery = new Map<string, number>();

  if (userId && candidateRows.length > 0) {
    const recentAnswers = await db
      .select({ questionId: schema.attemptAnswers.questionId })
      .from(schema.attemptAnswers)
      .where(eq(schema.attemptAnswers.userId, userId))
      .orderBy(desc(schema.attemptAnswers.answeredAt))
      .limit(200)
      .all();

    recentAnswers.forEach((row, index) => {
      if (!seenRecencyIndex.has(row.questionId)) {
        seenRecencyIndex.set(row.questionId, index);
      }
    });

    if (mode === 'weak') {
      const masteryRows = await db
        .select({
          topicId: schema.userTopicMastery.topicId,
          masteryScore: schema.userTopicMastery.masteryScore,
        })
        .from(schema.userTopicMastery)
        .where(eq(schema.userTopicMastery.userId, userId))
        .orderBy(asc(schema.userTopicMastery.masteryScore))
        .all();

      weakTopicMastery = new Map(
        masteryRows.filter((m) => m.masteryScore < 65).map((m) => [m.topicId, m.masteryScore])
      );
    }
  }

  let selectedRows: typeof candidateRows = [];

  if (mode === 'topic') {
    selectedRows = orderUnseenFirst(candidateRows, seenRecencyIndex).slice(0, limit);
  } else if (mode === 'weak') {
    const weakRows = candidateRows.filter((q) => weakTopicMastery.has(q.topicId));
    // Group weak questions by ascending masteryScore tier, ordering unseen-first within each tier
    const weakByScore = new Map<number, typeof candidateRows>();
    for (const row of weakRows) {
      const score = weakTopicMastery.get(row.topicId) ?? 0;
      const list = weakByScore.get(score);
      if (list) {
        list.push(row);
      } else {
        weakByScore.set(score, [row]);
      }
    }
    const orderedWeak: typeof candidateRows = [];
    const sortedScores = Array.from(weakByScore.keys()).sort((a, b) => a - b);
    for (const score of sortedScores) {
      const group = weakByScore.get(score) ?? [];
      orderedWeak.push(...orderUnseenFirst(group, seenRecencyIndex));
    }

    const highYieldFallback = orderUnseenFirst(
      candidateRows.filter((q) => !weakTopicMastery.has(q.topicId) && q.dimFrequency === 3),
      seenRecencyIndex
    );
    const otherFallback = orderUnseenFirst(
      candidateRows.filter((q) => !weakTopicMastery.has(q.topicId) && q.dimFrequency !== 3),
      seenRecencyIndex
    );

    selectedRows = [...orderedWeak, ...highYieldFallback, ...otherFallback].slice(0, limit);
  } else if (subjectId === 'all') {
    const buckets = SUBJECT_IDS.map((sid) =>
      orderUnseenFirst(
        candidateRows.filter((q) => q.subjectId === sid),
        seenRecencyIndex
      )
    );
    let idx = 0;
    while (selectedRows.length < limit) {
      let addedInRound = false;
      for (const bucket of buckets) {
        if (idx < bucket.length && selectedRows.length < limit) {
          selectedRows.push(bucket[idx]);
          addedInRound = true;
        }
      }
      if (!addedInRound) break;
      idx += 1;
    }
  } else {
    selectedRows = orderUnseenFirst(candidateRows, seenRecencyIndex).slice(0, limit);
  }

  const questions: PracticeSessionQuestionDto[] = selectedRows.map((row) => ({
    ...toQuestionPublicDto({
      ...row,
      promptMarkdown: row.passageContentMarkdown
        ? `${row.passageTitleAz ? `${row.passageTitleAz}\n\n` : ''}${row.passageContentMarkdown}\n\n${row.promptMarkdown}`
        : row.promptMarkdown,
    }),
    topicTitleAz: row.topicTitleAz,
  }));

  const response: PracticeSessionResponseDto = {
    mode,
    subjectFilter: subjectId as 'all' | SubjectId,
    totalAvailable: candidateRows.length,
    questions,
  };

  return c.json(response, 200);
});

practiceRoutes.post('/attempts/submit', requireAuth, async (c) => {
  const input = await parseJsonBody(c, practiceAttemptSubmitSchema);
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const nowIso = new Date().toISOString();

  const questionIds = input.answers.map((a) => a.questionId);
  const uniqueQuestionIds = Array.from(new Set(questionIds));
  if (uniqueQuestionIds.length !== questionIds.length) {
    throw new AppError(
      400,
      'DUPLICATE_QUESTION',
      'Eyni sual bir göndərişdə birdən çox ola bilməz'
    );
  }

  const questionRows: (typeof schema.questions.$inferSelect)[] = [];
  for (let i = 0; i < uniqueQuestionIds.length; i += D1_IN_ARRAY_CHUNK_SIZE) {
    const chunk = uniqueQuestionIds.slice(i, i + D1_IN_ARRAY_CHUNK_SIZE);
    const rows = await db
      .select()
      .from(schema.questions)
      .where(and(inArray(schema.questions.id, chunk), eq(schema.questions.isPublished, 1)))
      .all();
    questionRows.push(...rows);
  }

  const questionMap = new Map(questionRows.map((q) => [q.id, q]));
  if (questionMap.size !== uniqueQuestionIds.length) {
    throw new AppError(404, 'QUESTION_NOT_FOUND', 'Göndərilən suallardan biri tapılmadı');
  }

  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;

  const solutions: QuestionSolutionDto[] = [];
  const answerRowsToInsert: (typeof schema.attemptAnswers.$inferInsert)[] = [];
  const topicAggregates = new Map<string, TopicMasteryAggregate>();
  const unaidedCorrectTopicIds = new Set<string>();

  const attemptId = crypto.randomUUID();

  for (const submitted of input.answers) {
    const question = questionMap.get(submitted.questionId);
    if (!question) {
      throw new AppError(404, 'QUESTION_NOT_FOUND', 'Sual tapılmadı');
    }

    const correctAnswer = safeParseJson<unknown>(question.correctAnswerJson, null);
    const solutionSteps = safeParseJson<string[]>(question.solutionStepsJson, []);
    const distractorNotes = safeParseJson<Record<string, string> | null>(
      question.distractorNotesJson,
      null
    );

    const blank = isBlankAnswer(submitted.answer);
    const isCorrect = blank
      ? false
      : evaluatePracticeAnswer(question.questionType, submitted.answer, correctAnswer);

    if (blank) {
      blankCount += 1;
    } else if (isCorrect) {
      correctCount += 1;
      if (!submitted.usedAiHint) {
        unaidedCorrectTopicIds.add(question.topicId);
      }
    } else {
      wrongCount += 1;
    }

    solutions.push({
      questionId: question.id,
      isCorrect,
      correctAnswer,
      solutionSteps,
      distractorNotes,
    });

    answerRowsToInsert.push({
      id: crypto.randomUUID(),
      attemptId,
      userId,
      questionId: question.id,
      topicId: question.topicId,
      userAnswerJson: blank ? null : JSON.stringify(submitted.answer),
      isCorrect: isCorrect ? 1 : 0,
      timeSpentSeconds: submitted.timeSpentSeconds,
      usedAiHint: submitted.usedAiHint ? 1 : 0,
      answeredAt: nowIso,
    });

    const existingAgg = topicAggregates.get(question.topicId);
    if (existingAgg) {
      existingAgg.total += 1;
      if (isCorrect) existingAgg.correct += 1;
    } else {
      topicAggregates.set(question.topicId, {
        subjectId: question.subjectId,
        total: 1,
        correct: isCorrect ? 1 : 0,
      });
    }
  }

  const totalQuestions = input.answers.length;
  const accuracyPct = totalQuestions > 0 ? Math.round((correctCount / totalQuestions) * 100) : 0;
  const xpEarned = correctCount * 12 + totalQuestions * 2;

  await db.insert(schema.examAttempts).values({
    id: attemptId,
    userId,
    examId: null,
    mode: input.mode,
    status: 'completed',
    startedAt: nowIso,
    completedAt: nowIso,
    durationSeconds: input.durationSeconds,
    correctCount,
    wrongCount,
    blankCount,
    dimScoreTotal: accuracyPct,
    xpEarned,
  });

  for (let i = 0; i < answerRowsToInsert.length; i += D1_INSERT_CHUNK_SIZE) {
    const chunk = answerRowsToInsert.slice(i, i + D1_INSERT_CHUNK_SIZE);
    await db.insert(schema.attemptAnswers).values(chunk);
  }

  await updateUserTopicMastery(db, userId, topicAggregates, nowIso);

  /**
   * "Səhvimi tap" qeydləri köməksiz düzgün cavabdan sonra bağlanır — İnkişaf
   * ekranındakı "köhnə səhvləri özün həll etdin" göstəricisi buradan qidalanır.
   */
  if (unaidedCorrectTopicIds.size > 0) {
    await db
      .update(schema.mistakeDiagnoses)
      .set({ status: 'resolved', resolvedAt: nowIso })
      .where(
        and(
          eq(schema.mistakeDiagnoses.userId, userId),
          inArray(schema.mistakeDiagnoses.topicId, [...unaidedCorrectTopicIds]),
          inArray(schema.mistakeDiagnoses.status, ['probe', 'explained'])
        )
      );
  }

  const studyMinutes =
    input.durationSeconds > 0 ? Math.max(1, Math.round(input.durationSeconds / 60)) : 0;

  const activityRes = await recordStudyActivity(db, {
    userId,
    xpEarned,
    questionsSolved: totalQuestions,
    correctAnswers: correctCount,
    studyMinutes,
    nowIso,
  });

  const result: PracticeAttemptResultDto = {
    attemptId,
    correctCount,
    wrongCount,
    blankCount,
    accuracyPct,
    xpEarned,
    streakDays: activityRes.streakDays,
    solutions,
  };

  return c.json(result, 200);
});
