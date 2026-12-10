import {
  determinePlacementLevel,
  diagnosticAnswerSchema,
  type DiagnosticAnswerResponse,
  type DiagnosticCompleteResponse,
  type DiagnosticQuestionDto,
  diagnosticStartSchema,
  type DiagnosticStartResponse,
  SUBJECT_IDS,
  type SubjectId,
} from '@biliklab/shared';
import { and, asc, eq, inArray, notInArray, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import * as schema from '../db/schema';
import { recordStudyActivity } from '../lib/activity';
import { AppError } from '../lib/errors';
import { evaluatePracticeAnswer, safeParseJson, toQuestionPublicDto } from '../lib/evaluator';
import { getSubjectProfilesForUser } from '../lib/profiles';
import { createDb, type Database } from '../lib/user-mapper';
import { parseJsonBody } from '../lib/validation';
import { requireAuth } from '../middleware/auth';
import type { AppEnv } from '../types/env';

const MAX_DIAGNOSTIC_QUESTIONS = 6;

interface DiagnosticAttemptMeta {
  subjectId?: SubjectId;
  totalQuestions?: number;
}

type DiagnosticQuestionRow = Pick<
  typeof schema.questions.$inferSelect,
  | 'id'
  | 'subjectId'
  | 'topicId'
  | 'passageId'
  | 'grade'
  | 'examStage'
  | 'questionType'
  | 'difficulty'
  | 'diagnosticTier'
  | 'promptMarkdown'
  | 'mediaR2Key'
  | 'optionsJson'
  | 'dimPoints'
>;

function normalizeTier(tier: number | null | undefined): 1 | 2 | 3 {
  if (tier === 1 || tier === 2 || tier === 3) return tier;
  return 2;
}

function toDiagnosticQuestionDto(row: DiagnosticQuestionRow): DiagnosticQuestionDto {
  return {
    ...toQuestionPublicDto(row),
    diagnosticTier: normalizeTier(row.diagnosticTier),
  };
}

function pickByNearestTier(
  candidates: DiagnosticQuestionRow[],
  preferredTier: 1 | 2 | 3
): DiagnosticQuestionRow | null {
  if (candidates.length === 0) return null;
  const sorted = [...candidates].sort((a, b) => {
    const distA = Math.abs(normalizeTier(a.diagnosticTier) - preferredTier);
    const distB = Math.abs(normalizeTier(b.diagnosticTier) - preferredTier);
    if (distA !== distB) return distA - distB;
    return a.id.localeCompare(b.id);
  });
  return sorted[0] ?? null;
}

function isSubjectId(val: unknown): val is SubjectId {
  return typeof val === 'string' && (SUBJECT_IDS as readonly string[]).includes(val);
}

async function detectFoundationBridgeGaps(
  db: Database,
  wrongTopicIds: string[]
): Promise<DiagnosticCompleteResponse['detectedGaps']> {
  if (wrongTopicIds.length === 0) return [];

  const uniqueWrongIds = Array.from(new Set(wrongTopicIds));
  const wrongTopics = await db
    .select({
      id: schema.topics.id,
      titleAz: schema.topics.titleAz,
      foundationGrade: schema.topics.foundationGrade,
      isFoundationBridge: schema.topics.isFoundationBridge,
      prerequisiteTopicIdsJson: schema.topics.prerequisiteTopicIdsJson,
    })
    .from(schema.topics)
    .where(inArray(schema.topics.id, uniqueWrongIds))
    .all();

  const gapsMap = new Map<
    string,
    { topicId: string; titleAz: string; foundationGrade: number }
  >();
  const prereqIds = new Set<string>();

  for (const topic of wrongTopics) {
    if (topic.isFoundationBridge === 1 || topic.foundationGrade <= 8) {
      gapsMap.set(topic.id, {
        topicId: topic.id,
        titleAz: topic.titleAz,
        foundationGrade: topic.foundationGrade,
      });
    }
    const prereqs = safeParseJson<string[]>(topic.prerequisiteTopicIdsJson, []);
    for (const pid of prereqs) {
      if (typeof pid === 'string' && pid.length > 0) {
        prereqIds.add(pid);
      }
    }
  }

  if (prereqIds.size > 0) {
    const prereqTopics = await db
      .select({
        id: schema.topics.id,
        titleAz: schema.topics.titleAz,
        foundationGrade: schema.topics.foundationGrade,
        isFoundationBridge: schema.topics.isFoundationBridge,
        prerequisiteTopicIdsJson: schema.topics.prerequisiteTopicIdsJson,
      })
      .from(schema.topics)
      .where(inArray(schema.topics.id, Array.from(prereqIds)))
      .all();

    const secondaryPrereqIds = new Set<string>();
    for (const pt of prereqTopics) {
      if (pt.isFoundationBridge === 1 || pt.foundationGrade <= 8) {
        gapsMap.set(pt.id, {
          topicId: pt.id,
          titleAz: pt.titleAz,
          foundationGrade: pt.foundationGrade,
        });
      } else {
        // Trace 1 hop further to find underlying 5-8th grade foundation bridge topic
        const nextPrereqs = safeParseJson<string[]>(pt.prerequisiteTopicIdsJson, []);
        for (const npid of nextPrereqs) {
          if (typeof npid === 'string' && npid.length > 0 && !prereqIds.has(npid)) {
            secondaryPrereqIds.add(npid);
          }
        }
      }
    }

    if (secondaryPrereqIds.size > 0) {
      const secondaryTopics = await db
        .select({
          id: schema.topics.id,
          titleAz: schema.topics.titleAz,
          foundationGrade: schema.topics.foundationGrade,
          isFoundationBridge: schema.topics.isFoundationBridge,
        })
        .from(schema.topics)
        .where(inArray(schema.topics.id, Array.from(secondaryPrereqIds)))
        .all();

      for (const st of secondaryTopics) {
        if (st.isFoundationBridge === 1 || st.foundationGrade <= 8) {
          gapsMap.set(st.id, {
            topicId: st.id,
            titleAz: st.titleAz,
            foundationGrade: st.foundationGrade,
          });
        }
      }
    }
  }

  return Array.from(gapsMap.values()).sort((a, b) => a.foundationGrade - b.foundationGrade);
}

export const diagnosticRoutes = new Hono<AppEnv>();

diagnosticRoutes.post('/start', requireAuth, async (c) => {
  const input = await parseJsonBody(c, diagnosticStartSchema);
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const nowIso = new Date().toISOString();

  // Deliberately exclude correctAnswerJson, solutionStepsJson, and distractorNotesJson
  const diagnosticPool = await db
    .select({
      id: schema.questions.id,
      subjectId: schema.questions.subjectId,
      topicId: schema.questions.topicId,
      passageId: schema.questions.passageId,
      grade: schema.questions.grade,
      examStage: schema.questions.examStage,
      questionType: schema.questions.questionType,
      difficulty: schema.questions.difficulty,
      diagnosticTier: schema.questions.diagnosticTier,
      promptMarkdown: schema.questions.promptMarkdown,
      mediaR2Key: schema.questions.mediaR2Key,
      optionsJson: schema.questions.optionsJson,
      dimPoints: schema.questions.dimPoints,
    })
    .from(schema.questions)
    .where(
      and(
        eq(schema.questions.subjectId, input.subjectId),
        eq(schema.questions.isDiagnostic, 1),
        eq(schema.questions.isPublished, 1)
      )
    )
    .orderBy(asc(schema.questions.id))
    .all();

  if (diagnosticPool.length === 0) {
    throw new AppError(
      404,
      'NO_DIAGNOSTIC_QUESTIONS',
      'Bu fənn üçün dərc edilmiş diaqnostika sualı tapılmadı'
    );
  }

  const firstQuestion = pickByNearestTier(diagnosticPool, 2);
  if (!firstQuestion) {
    throw new AppError(
      404,
      'NO_DIAGNOSTIC_QUESTIONS',
      'Bu fənn üçün diaqnostika sualı tapılmadı'
    );
  }

  const totalQuestions = Math.min(MAX_DIAGNOSTIC_QUESTIONS, diagnosticPool.length);
  const attemptId = crypto.randomUUID();
  const initialTier = normalizeTier(firstQuestion.diagnosticTier);

  await db.insert(schema.examAttempts).values({
    id: attemptId,
    userId,
    examId: null,
    mode: 'diagnostic',
    status: 'in_progress',
    startedAt: nowIso,
    subjectScoresJson: JSON.stringify({
      subjectId: input.subjectId,
      totalQuestions,
    } satisfies DiagnosticAttemptMeta),
  });

  const response: DiagnosticStartResponse = {
    attemptId,
    subjectId: input.subjectId,
    totalQuestions,
    currentIndex: 0,
    currentTier: initialTier,
    question: toDiagnosticQuestionDto(firstQuestion),
  };

  return c.json(response, 200);
});

diagnosticRoutes.post('/:attemptId/answer', requireAuth, async (c) => {
  const attemptId = c.req.param('attemptId');
  const input = await parseJsonBody(c, diagnosticAnswerSchema);
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const nowIso = new Date().toISOString();

  const attempt = await db
    .select()
    .from(schema.examAttempts)
    .where(and(eq(schema.examAttempts.id, attemptId), eq(schema.examAttempts.userId, userId)))
    .get();

  if (!attempt || attempt.mode !== 'diagnostic') {
    throw new AppError(404, 'ATTEMPT_NOT_FOUND', 'Diaqnostika cəhdi tapılmadı');
  }

  if (attempt.status !== 'in_progress') {
    throw new AppError(
      400,
      'ATTEMPT_NOT_IN_PROGRESS',
      'Bu diaqnostika cəhdi artıq tamamlanıb və ya ləğv edilib'
    );
  }

  const question = await db
    .select()
    .from(schema.questions)
    .where(and(eq(schema.questions.id, input.questionId), eq(schema.questions.isPublished, 1)))
    .get();

  if (!question) {
    throw new AppError(404, 'QUESTION_NOT_FOUND', 'Sual tapılmadı');
  }

  const meta = safeParseJson<DiagnosticAttemptMeta>(attempt.subjectScoresJson, {});
  const subjectId: SubjectId = isSubjectId(meta.subjectId)
    ? meta.subjectId
    : (question.subjectId as SubjectId);

  if (question.subjectId !== subjectId) {
    throw new AppError(
      400,
      'SUBJECT_MISMATCH',
      'Bu sual seçilmiş diaqnostika fənninə aid deyil'
    );
  }

  const existingAnswer = await db
    .select({ id: schema.attemptAnswers.id })
    .from(schema.attemptAnswers)
    .where(
      and(
        eq(schema.attemptAnswers.attemptId, attemptId),
        eq(schema.attemptAnswers.questionId, question.id)
      )
    )
    .get();

  if (existingAnswer) {
    throw new AppError(409, 'DUPLICATE_ANSWER', 'Bu sual artıq cavablandırılıb');
  }

  const correctAnswer = safeParseJson<unknown>(question.correctAnswerJson, null);
  const solutionSteps = safeParseJson<string[]>(question.solutionStepsJson, []);
  const isCorrect = evaluatePracticeAnswer(question.questionType, input.answer, correctAnswer);

  await db.insert(schema.attemptAnswers).values({
    id: crypto.randomUUID(),
    attemptId,
    userId,
    questionId: question.id,
    topicId: question.topicId,
    userAnswerJson: JSON.stringify(input.answer),
    isCorrect: isCorrect ? 1 : 0,
    timeSpentSeconds: input.timeSpentSeconds,
    usedAiHint: 0,
    answeredAt: nowIso,
  });

  await db
    .update(schema.examAttempts)
    .set({
      correctCount: sql`${schema.examAttempts.correctCount} + ${isCorrect ? 1 : 0}`,
      wrongCount: sql`${schema.examAttempts.wrongCount} + ${isCorrect ? 0 : 1}`,
      durationSeconds: sql`${schema.examAttempts.durationSeconds} + ${input.timeSpentSeconds}`,
    })
    .where(eq(schema.examAttempts.id, attemptId));

  const answeredRows = await db
    .select({ questionId: schema.attemptAnswers.questionId })
    .from(schema.attemptAnswers)
    .where(eq(schema.attemptAnswers.attemptId, attemptId))
    .all();

  const answeredQuestionIds = answeredRows.map((r) => r.questionId);
  const answeredCount = answeredQuestionIds.length;

  const currentTier = normalizeTier(question.diagnosticTier);
  const nextTier = (
    isCorrect ? Math.min(3, currentTier + 1) : Math.max(1, currentTier - 1)
  ) as 1 | 2 | 3;

  const remainingPool = await db
    .select({
      id: schema.questions.id,
      subjectId: schema.questions.subjectId,
      topicId: schema.questions.topicId,
      passageId: schema.questions.passageId,
      grade: schema.questions.grade,
      examStage: schema.questions.examStage,
      questionType: schema.questions.questionType,
      difficulty: schema.questions.difficulty,
      diagnosticTier: schema.questions.diagnosticTier,
      promptMarkdown: schema.questions.promptMarkdown,
      mediaR2Key: schema.questions.mediaR2Key,
      optionsJson: schema.questions.optionsJson,
      dimPoints: schema.questions.dimPoints,
    })
    .from(schema.questions)
    .where(
      and(
        eq(schema.questions.subjectId, subjectId),
        eq(schema.questions.isDiagnostic, 1),
        eq(schema.questions.isPublished, 1),
        answeredQuestionIds.length > 0
          ? notInArray(schema.questions.id, answeredQuestionIds)
          : undefined
      )
    )
    .orderBy(asc(schema.questions.id))
    .all();

  const totalQuestions =
    typeof meta.totalQuestions === 'number' && meta.totalQuestions > 0
      ? Math.min(MAX_DIAGNOSTIC_QUESTIONS, meta.totalQuestions)
      : Math.min(MAX_DIAGNOSTIC_QUESTIONS, answeredCount + remainingPool.length);

  const isCompleteReady = answeredCount >= totalQuestions || remainingPool.length === 0;
  const pickedNext = isCompleteReady ? null : pickByNearestTier(remainingPool, nextTier);

  const response: DiagnosticAnswerResponse = {
    isCorrect,
    solutionSteps,
    answeredCount,
    totalQuestions,
    isCompleteReady: isCompleteReady || pickedNext === null,
    nextTier,
    nextQuestion: pickedNext ? toDiagnosticQuestionDto(pickedNext) : null,
  };

  return c.json(response, 200);
});

diagnosticRoutes.post('/:attemptId/complete', requireAuth, async (c) => {
  const attemptId = c.req.param('attemptId');
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const nowIso = new Date().toISOString();

  const attempt = await db
    .select()
    .from(schema.examAttempts)
    .where(and(eq(schema.examAttempts.id, attemptId), eq(schema.examAttempts.userId, userId)))
    .get();

  if (!attempt || attempt.mode !== 'diagnostic') {
    throw new AppError(404, 'ATTEMPT_NOT_FOUND', 'Diaqnostika cəhdi tapılmadı');
  }

  if (attempt.status !== 'in_progress') {
    throw new AppError(
      400,
      'ATTEMPT_ALREADY_COMPLETED',
      'Bu diaqnostika cəhdi artıq tamamlanıb'
    );
  }

  const answers = await db
    .select({
      questionId: schema.attemptAnswers.questionId,
      topicId: schema.attemptAnswers.topicId,
      isCorrect: schema.attemptAnswers.isCorrect,
      subjectId: schema.questions.subjectId,
    })
    .from(schema.attemptAnswers)
    .innerJoin(schema.questions, eq(schema.attemptAnswers.questionId, schema.questions.id))
    .where(eq(schema.attemptAnswers.attemptId, attemptId))
    .all();

  if (answers.length === 0) {
    throw new AppError(
      400,
      'NO_ANSWERS_RECORDED',
      'Diaqnostikanı tamamlamaq üçün ən azı bir sual cavablandırılmalıdır'
    );
  }

  const meta = safeParseJson<DiagnosticAttemptMeta>(attempt.subjectScoresJson, {});
  const fallbackSubject = answers[0]?.subjectId;
  const subjectId: SubjectId = isSubjectId(meta.subjectId)
    ? meta.subjectId
    : isSubjectId(fallbackSubject)
      ? fallbackSubject
      : 'math';

  const totalAnswered = answers.length;
  const correctCount = answers.filter((a) => a.isCorrect === 1).length;
  const wrongCount = totalAnswered - correctCount;
  const scorePct = Math.round((correctCount / totalAnswered) * 100);
  const placementLevel = determinePlacementLevel(scorePct);

  const wrongTopicIds = answers.filter((a) => a.isCorrect === 0).map((a) => a.topicId);
  const detectedGaps = await detectFoundationBridgeGaps(db, wrongTopicIds);
  const gapTopicIdsJson = JSON.stringify(detectedGaps.map((g) => g.topicId));

  await db
    .insert(schema.userSubjectProfiles)
    .values({
      userId,
      subjectId,
      diagnosticCompleted: 1,
      diagnosticScorePct: scorePct,
      placementLevel,
      detectedGapsJson: gapTopicIdsJson,
      updatedAt: nowIso,
    })
    .onConflictDoUpdate({
      target: [schema.userSubjectProfiles.userId, schema.userSubjectProfiles.subjectId],
      set: {
        diagnosticCompleted: 1,
        diagnosticScorePct: scorePct,
        placementLevel,
        detectedGapsJson: gapTopicIdsJson,
        updatedAt: nowIso,
      },
    });

  const xpEarned = correctCount * 15 + 25;

  await db
    .update(schema.examAttempts)
    .set({
      status: 'completed',
      completedAt: nowIso,
      correctCount,
      wrongCount,
      dimScoreTotal: scorePct,
      xpEarned,
      subjectScoresJson: JSON.stringify({
        subjectId,
        scorePct,
        placementLevel,
      }),
    })
    .where(eq(schema.examAttempts.id, attemptId));

  const studyMinutes =
    attempt.durationSeconds > 0 ? Math.max(1, Math.round(attempt.durationSeconds / 60)) : 0;

  await recordStudyActivity(db, {
    userId,
    xpEarned,
    questionsSolved: totalAnswered,
    correctAnswers: correctCount,
    studyMinutes,
    nowIso,
  });

  const response: DiagnosticCompleteResponse = {
    attemptId,
    subjectId,
    correctCount,
    totalAnswered,
    scorePct,
    placementLevel,
    detectedGaps,
    xpEarned,
  };

  return c.json(response, 200);
});

diagnosticRoutes.get('/profiles', requireAuth, async (c) => {
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const profiles = await getSubjectProfilesForUser(db, userId);
  return c.json(profiles, 200);
});
