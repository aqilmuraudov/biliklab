import {
  type BuraxilisSubjectResult,
  calculateBuraxilisScore,
  type ExamGroup,
  type ExamResultDto,
  type ExamStartResponseDto,
  examSubmitSchema,
  type ExamSummaryDto,
  type QuestionSolutionDto,
  SUBJECT_IDS,
  type SubjectId,
} from '@biliklab/shared';
import { and, asc, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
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
  D1_INSERT_CHUNK_SIZE,
  type TopicMasteryAggregate,
  updateUserTopicMastery,
} from '../lib/mastery';
import { createDb, hasActiveProSubscription } from '../lib/user-mapper';
import { parseJsonBody } from '../lib/validation';
import { requireAuth } from '../middleware/auth';
import type { AppEnv } from '../types/env';

function toExamSummaryDto(row: typeof schema.exams.$inferSelect): ExamSummaryDto {
  return {
    id: row.id,
    titleAz: row.titleAz,
    examStage: row.examStage,
    examGroup: (row.examGroup as ExamGroup | null) ?? null,
    durationMinutes: row.durationMinutes,
    totalQuestions: row.totalQuestions,
    isFree: row.isFree === 1,
  };
}

export const examRoutes = new Hono<AppEnv>();

examRoutes.get('/', async (c) => {
  const db = createDb(c.env.DB);
  const rows = await db
    .select()
    .from(schema.exams)
    .where(eq(schema.exams.isPublished, 1))
    .orderBy(desc(schema.exams.isFree), asc(schema.exams.createdAt))
    .all();

  const exams: ExamSummaryDto[] = rows.map(toExamSummaryDto);
  return c.json(exams, 200);
});

examRoutes.post('/:examId/start', requireAuth, async (c) => {
  const examId = c.req.param('examId');
  const db = createDb(c.env.DB);
  const userId = c.get('userId');

  const examRow = await db
    .select()
    .from(schema.exams)
    .where(and(eq(schema.exams.id, examId), eq(schema.exams.isPublished, 1)))
    .get();

  if (!examRow) {
    throw new AppError(404, 'EXAM_NOT_FOUND', 'Sınaq imtahanı tapılmadı');
  }

  if (examRow.isFree !== 1) {
    const isPro = await hasActiveProSubscription(db, userId);
    if (!isPro) {
      throw new AppError(
        403,
        'PRO_REQUIRED',
        'Bu sınaq BilikLab Pro (5 AZN/ay) abunəliyi tələb edir'
      );
    }
  }

  // Deliberately omit correctAnswerJson, solutionStepsJson, and distractorNotesJson
  const questionRows = await db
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
      pointWeight: schema.examQuestions.pointWeight,
      passageTitleAz: schema.passages.titleAz,
      passageContentMarkdown: schema.passages.contentMarkdown,
    })
    .from(schema.examQuestions)
    .innerJoin(schema.questions, eq(schema.examQuestions.questionId, schema.questions.id))
    .leftJoin(schema.passages, eq(schema.questions.passageId, schema.passages.id))
    .where(and(eq(schema.examQuestions.examId, examId), eq(schema.questions.isPublished, 1)))
    .orderBy(asc(schema.examQuestions.sortOrder))
    .all();

  if (questionRows.length === 0) {
    throw new AppError(404, 'EXAM_HAS_NO_QUESTIONS', 'Bu sınaq üçün dərc edilmiş sual tapılmadı');
  }

  const questions = questionRows.map((row) =>
    toQuestionPublicDto({
      id: row.id,
      subjectId: row.subjectId,
      topicId: row.topicId,
      passageId: row.passageId,
      grade: row.grade,
      examStage: row.examStage,
      questionType: row.questionType,
      difficulty: row.difficulty,
      promptMarkdown: row.passageContentMarkdown
        ? `${row.passageTitleAz ? `${row.passageTitleAz}\n\n` : ''}${row.passageContentMarkdown}\n\n${row.promptMarkdown}`
        : row.promptMarkdown,
      mediaR2Key: row.mediaR2Key,
      optionsJson: row.optionsJson,
      dimPoints: row.pointWeight > 0 ? row.pointWeight : row.dimPoints,
    })
  );

  const attemptId = crypto.randomUUID();
  const startedAtMs = Date.now();
  const startedAt = new Date(startedAtMs).toISOString();
  const expiresAt = new Date(startedAtMs + examRow.durationMinutes * 60 * 1000).toISOString();

  await db.insert(schema.examAttempts).values({
    id: attemptId,
    userId,
    examId: examRow.id,
    mode: 'mock_exam',
    status: 'in_progress',
    startedAt,
  });

  const response: ExamStartResponseDto = {
    attemptId,
    exam: toExamSummaryDto(examRow),
    startedAt,
    expiresAt,
    questions,
  };

  return c.json(response, 200);
});

examRoutes.post('/attempts/:attemptId/submit', requireAuth, async (c) => {
  const attemptId = c.req.param('attemptId');
  const input = await parseJsonBody(c, examSubmitSchema);
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const nowIso = new Date().toISOString();

  const attempt = await db
    .select()
    .from(schema.examAttempts)
    .where(and(eq(schema.examAttempts.id, attemptId), eq(schema.examAttempts.userId, userId)))
    .get();

  if (!attempt || attempt.mode !== 'mock_exam' || !attempt.examId) {
    throw new AppError(404, 'ATTEMPT_NOT_FOUND', 'Sınaq cəhdi tapılmadı');
  }

  if (attempt.status !== 'in_progress') {
    throw new AppError(409, 'ALREADY_SUBMITTED', 'Bu sınaq cəhdi artıq təhvil verilib');
  }

  const examQuestionRows = await db
    .select({
      questionId: schema.questions.id,
      subjectId: schema.examQuestions.subjectId,
      topicId: schema.questions.topicId,
      questionType: schema.questions.questionType,
      correctAnswerJson: schema.questions.correctAnswerJson,
      solutionStepsJson: schema.questions.solutionStepsJson,
      distractorNotesJson: schema.questions.distractorNotesJson,
      dimPoints: schema.questions.dimPoints,
      pointWeight: schema.examQuestions.pointWeight,
    })
    .from(schema.examQuestions)
    .innerJoin(schema.questions, eq(schema.examQuestions.questionId, schema.questions.id))
    .where(and(eq(schema.examQuestions.examId, attempt.examId), eq(schema.questions.isPublished, 1)))
    .orderBy(asc(schema.examQuestions.sortOrder))
    .all();

  if (examQuestionRows.length === 0) {
    throw new AppError(404, 'EXAM_HAS_NO_QUESTIONS', 'Sınaq sualları tapılmadı');
  }

  const examQuestionIds = new Set(examQuestionRows.map((q) => q.questionId));
  const submittedAnswerMap = new Map<
    string,
    { answer: unknown; timeSpentSeconds: number }
  >();

  for (const ans of input.answers) {
    if (submittedAnswerMap.has(ans.questionId)) {
      throw new AppError(
        400,
        'DUPLICATE_QUESTION',
        'Eyni sual bir sınaq göndərişində birdən çox ola bilməz'
      );
    }
    if (!examQuestionIds.has(ans.questionId)) {
      throw new AppError(
        400,
        'INVALID_EXAM_QUESTION',
        'Göndərilən suallardan biri bu sınağa aid deyil'
      );
    }
    submittedAnswerMap.set(ans.questionId, {
      answer: ans.answer,
      timeSpentSeconds: ans.timeSpentSeconds,
    });
  }

  let correctCount = 0;
  let wrongCount = 0;
  let blankCount = 0;

  const subjectPoints = new Map<SubjectId, { earnedPoints: number; maxPoints: number }>();
  for (const sid of SUBJECT_IDS) {
    subjectPoints.set(sid, { earnedPoints: 0, maxPoints: 0 });
  }

  const solutions: QuestionSolutionDto[] = [];
  const answerRowsToInsert: (typeof schema.attemptAnswers.$inferInsert)[] = [];
  const topicAggregates = new Map<string, TopicMasteryAggregate>();

  for (const q of examQuestionRows) {
    const submitted = submittedAnswerMap.get(q.questionId);
    const rawAnswer = submitted?.answer ?? null;
    const blank = isBlankAnswer(rawAnswer);

    const correctAnswer = safeParseJson<unknown>(q.correctAnswerJson, null);
    const solutionSteps = safeParseJson<string[]>(q.solutionStepsJson, []);
    const distractorNotes = safeParseJson<Record<string, string> | null>(
      q.distractorNotesJson,
      null
    );

    const isCorrect = blank
      ? false
      : evaluatePracticeAnswer(q.questionType, rawAnswer, correctAnswer);

    if (blank) {
      blankCount += 1;
    } else if (isCorrect) {
      correctCount += 1;
    } else {
      wrongCount += 1;
    }

    const weight = q.pointWeight > 0 ? q.pointWeight : q.dimPoints;
    const subjectId = q.subjectId as SubjectId;
    const subjAgg = subjectPoints.get(subjectId);
    if (subjAgg) {
      subjAgg.maxPoints += weight;
      if (isCorrect) {
        subjAgg.earnedPoints += weight;
      }
    }

    solutions.push({
      questionId: q.questionId,
      isCorrect,
      correctAnswer,
      solutionSteps,
      distractorNotes,
    });

    answerRowsToInsert.push({
      id: crypto.randomUUID(),
      attemptId,
      userId,
      questionId: q.questionId,
      topicId: q.topicId,
      userAnswerJson: blank ? null : JSON.stringify(rawAnswer),
      isCorrect: isCorrect ? 1 : 0,
      timeSpentSeconds: submitted?.timeSpentSeconds ?? 0,
      usedAiHint: 0,
      answeredAt: nowIso,
    });

    const existingTopicAgg = topicAggregates.get(q.topicId);
    if (existingTopicAgg) {
      existingTopicAgg.total += 1;
      if (isCorrect) existingTopicAgg.correct += 1;
    } else {
      topicAggregates.set(q.topicId, {
        subjectId: q.subjectId,
        total: 1,
        correct: isCorrect ? 1 : 0,
      });
    }
  }

  const buraxilisInputs: BuraxilisSubjectResult[] = SUBJECT_IDS.map((subjectId) => {
    const pts = subjectPoints.get(subjectId);
    return {
      subjectId,
      earnedPoints: pts?.earnedPoints ?? 0,
      maxPoints: pts?.maxPoints ?? 0,
    };
  });

  const { totalScore: dimScoreTotal, subjectScores } = calculateBuraxilisScore(buraxilisInputs);
  const xpEarned = correctCount * 15 + 25;

  // Claim attempt atomically BEFORE inserting answer rows so a concurrent second submit writes nothing
  const claimed = await db
    .update(schema.examAttempts)
    .set({
      status: 'completed',
      completedAt: nowIso,
      durationSeconds: input.durationSeconds,
      correctCount,
      wrongCount,
      blankCount,
      dimScoreTotal,
      subjectScoresJson: JSON.stringify(subjectScores),
      xpEarned,
    })
    .where(and(eq(schema.examAttempts.id, attemptId), eq(schema.examAttempts.status, 'in_progress')))
    .returning({ id: schema.examAttempts.id })
    .get();

  if (!claimed) {
    throw new AppError(409, 'ALREADY_SUBMITTED', 'Bu sınaq cəhdi artıq təhvil verilib');
  }

  for (let i = 0; i < answerRowsToInsert.length; i += D1_INSERT_CHUNK_SIZE) {
    const chunk = answerRowsToInsert.slice(i, i + D1_INSERT_CHUNK_SIZE);
    await db.insert(schema.attemptAnswers).values(chunk);
  }

  await updateUserTopicMastery(db, userId, topicAggregates, nowIso);

  const studyMinutes =
    input.durationSeconds > 0 ? Math.max(1, Math.round(input.durationSeconds / 60)) : 0;

  await recordStudyActivity(db, {
    userId,
    xpEarned,
    questionsSolved: examQuestionRows.length,
    correctAnswers: correctCount,
    studyMinutes,
    nowIso,
  });

  const result: ExamResultDto = {
    attemptId,
    examId: attempt.examId,
    dimScoreTotal,
    subjectScores,
    correctCount,
    wrongCount,
    blankCount,
    durationSeconds: input.durationSeconds,
    xpEarned,
    solutions,
  };

  return c.json(result, 200);
});
