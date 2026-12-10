import {
  type ExamGroup,
  type LessonCardDto,
  type QuestionSolutionDto,
  type SubjectId,
  subjectIdParamSchema,
  type SubjectSummary,
  type TopicCompleteResponseDto,
  type TopicSummary,
  type UnitWithTopics,
} from '@biliklab/shared';
import { and, asc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import { z } from 'zod';
import * as schema from '../db/schema';
import { recordStudyActivity } from '../lib/activity';
import { AppError } from '../lib/errors';
import { evaluatePracticeAnswer, safeParseJson, toQuestionPublicDto } from '../lib/evaluator';
import { createDb, hasActiveProSubscription } from '../lib/user-mapper';
import { findProOnlyQuestionIds } from '../lib/question-access';
import { parseJsonBody } from '../lib/validation';
import { optionalAuth, requireAuth } from '../middleware/auth';
import type { AppEnv } from '../types/env';

const checkQuestionSchema = z.object({
  answer: z.unknown().refine((val) => val !== undefined && val !== null, {
    message: 'Cavab göndərilməlidir',
  }),
});

export const curriculumRoutes = new Hono<AppEnv>();

curriculumRoutes.get('/subjects', async (c) => {
  const db = createDb(c.env.DB);
  const rows = await db
    .select()
    .from(schema.subjects)
    .where(eq(schema.subjects.isActive, 1))
    .orderBy(asc(schema.subjects.sortOrder))
    .all();

  const subjects: SubjectSummary[] = rows.map((row) => ({
    id: row.id as SubjectId,
    nameAz: row.nameAz,
    shortNameAz: row.shortNameAz,
    iconName: row.iconName,
    accentHex: row.accentHex,
    examStage: row.examStage,
    applicableGroups: safeParseJson<ExamGroup[]>(row.applicableGroupsJson, [1, 2, 3, 4, 5]),
  }));

  return c.json(subjects, 200);
});

curriculumRoutes.get('/subjects/:subjectId/roadmap', optionalAuth, async (c) => {
  const parsedParam = subjectIdParamSchema.safeParse({
    subjectId: c.req.param('subjectId'),
  });
  if (!parsedParam.success) {
    throw new AppError(400, 'INVALID_SUBJECT_ID', 'Yanlış fənn identifikatoru');
  }

  const { subjectId } = parsedParam.data;
  const userId = c.get('userId') as string | undefined;
  const db = createDb(c.env.DB);

  const subject = await db
    .select({ id: schema.subjects.id })
    .from(schema.subjects)
    .where(and(eq(schema.subjects.id, subjectId), eq(schema.subjects.isActive, 1)))
    .get();

  if (!subject) {
    throw new AppError(404, 'SUBJECT_NOT_FOUND', 'Fənn tapılmadı');
  }

  const [unitRows, topicRows, masteryRows] = await Promise.all([
    db
      .select()
      .from(schema.units)
      .where(and(eq(schema.units.subjectId, subjectId), eq(schema.units.isPublished, 1)))
      .orderBy(asc(schema.units.sortOrder))
      .all(),
    db
      .select()
      .from(schema.topics)
      .where(and(eq(schema.topics.subjectId, subjectId), eq(schema.topics.isPublished, 1)))
      .orderBy(asc(schema.topics.sortOrder))
      .all(),
    userId
      ? db
          .select({
            topicId: schema.userTopicMastery.topicId,
            masteryScore: schema.userTopicMastery.masteryScore,
            lessonCompleted: schema.userTopicMastery.lessonCompleted,
          })
          .from(schema.userTopicMastery)
          .where(
            and(
              eq(schema.userTopicMastery.userId, userId),
              eq(schema.userTopicMastery.subjectId, subjectId)
            )
          )
          .all()
      : Promise.resolve([]),
  ]);

  const masteryByTopic = new Map(masteryRows.map((m) => [m.topicId, m]));

  const topicsByUnit = new Map<string, TopicSummary[]>();
  for (const row of topicRows) {
    const mastery = masteryByTopic.get(row.id);
    const topicDto: TopicSummary = {
      id: row.id,
      unitId: row.unitId,
      subjectId: row.subjectId as SubjectId,
      titleAz: row.titleAz,
      slug: row.slug,
      summaryAz: row.summaryAz,
      foundationGrade: row.foundationGrade,
      isFoundationBridge: row.isFoundationBridge === 1,
      prerequisiteTopicIds: safeParseJson<string[]>(row.prerequisiteTopicIdsJson, []),
      difficulty: (row.difficulty as 1 | 2 | 3) ?? 1,
      estimatedMinutes: row.estimatedMinutes,
      dimFrequency: (row.dimFrequency as 1 | 2 | 3) ?? 2,
      isFreePreview: row.isFreePreview === 1,
      sortOrder: row.sortOrder,
      ...(userId
        ? {
            masteryScore: mastery?.masteryScore ?? 0,
            lessonCompleted: mastery?.lessonCompleted === 1,
          }
        : {}),
    };

    const existingList = topicsByUnit.get(row.unitId);
    if (existingList) {
      existingList.push(topicDto);
    } else {
      topicsByUnit.set(row.unitId, [topicDto]);
    }
  }

  const roadmap: UnitWithTopics[] = unitRows.map((unit) => ({
    id: unit.id,
    subjectId: unit.subjectId as SubjectId,
    grade: unit.grade as 0 | 9 | 10 | 11,
    titleAz: unit.titleAz,
    descriptionAz: unit.descriptionAz,
    sortOrder: unit.sortOrder,
    topics: topicsByUnit.get(unit.id) ?? [],
  }));

  return c.json(roadmap, 200);
});

curriculumRoutes.get('/topics/:topicId/cards', async (c) => {
  const topicId = c.req.param('topicId');
  const db = createDb(c.env.DB);

  const topic = await db
    .select({ id: schema.topics.id })
    .from(schema.topics)
    .where(and(eq(schema.topics.id, topicId), eq(schema.topics.isPublished, 1)))
    .get();

  if (!topic) {
    throw new AppError(404, 'TOPIC_NOT_FOUND', 'Mövzu tapılmadı');
  }

  const cardRows = await db
    .select()
    .from(schema.lessonCards)
    .where(eq(schema.lessonCards.topicId, topicId))
    .orderBy(asc(schema.lessonCards.sortOrder))
    .all();

  const cards: LessonCardDto[] = cardRows.map((row) => ({
    id: row.id,
    topicId: row.topicId,
    cardType: row.cardType,
    titleAz: row.titleAz,
    bodyMarkdown: row.bodyMarkdown,
    latexFormulas: safeParseJson<string[]>(row.latexFormulasJson, []),
    checkpoint: safeParseJson<LessonCardDto['checkpoint']>(row.checkpointJson, null),
    mediaR2Key: row.mediaR2Key,
    audioR2Key: row.audioR2Key,
    sortOrder: row.sortOrder,
  }));

  return c.json(cards, 200);
});

curriculumRoutes.get('/topics/:topicId/questions', async (c) => {
  const topicId = c.req.param('topicId');
  const db = createDb(c.env.DB);

  const topic = await db
    .select({ id: schema.topics.id })
    .from(schema.topics)
    .where(and(eq(schema.topics.id, topicId), eq(schema.topics.isPublished, 1)))
    .get();

  if (!topic) {
    throw new AppError(404, 'TOPIC_NOT_FOUND', 'Mövzu tapılmadı');
  }

  // Deliberately omit correctAnswerJson, solutionStepsJson, and distractorNotesJson
  const rows = await db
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
    })
    .from(schema.questions)
    .where(and(eq(schema.questions.topicId, topicId), eq(schema.questions.isPublished, 1)))
    .orderBy(asc(schema.questions.difficulty), asc(schema.questions.id))
    .all();

  const questions = rows.map(toQuestionPublicDto);

  return c.json(questions, 200);
});

curriculumRoutes.post('/topics/:topicId/complete', requireAuth, async (c) => {
  const topicId = c.req.param('topicId');
  const userId = c.get('userId');
  const db = createDb(c.env.DB);
  const nowIso = new Date().toISOString();

  const topic = await db
    .select({
      id: schema.topics.id,
      subjectId: schema.topics.subjectId,
      estimatedMinutes: schema.topics.estimatedMinutes,
    })
    .from(schema.topics)
    .where(and(eq(schema.topics.id, topicId), eq(schema.topics.isPublished, 1)))
    .get();

  if (!topic) {
    throw new AppError(404, 'TOPIC_NOT_FOUND', 'Mövzu tapılmadı');
  }

  const existing = await db
    .select({
      lessonCompleted: schema.userTopicMastery.lessonCompleted,
      masteryScore: schema.userTopicMastery.masteryScore,
    })
    .from(schema.userTopicMastery)
    .where(
      and(
        eq(schema.userTopicMastery.userId, userId),
        eq(schema.userTopicMastery.topicId, topicId)
      )
    )
    .get();

  const nextMasteryScore = Math.max(existing?.masteryScore ?? 0, 45);
  const alreadyCompleted = existing?.lessonCompleted === 1;
  const xpEarned = alreadyCompleted ? 0 : 20;

  await db
    .insert(schema.userTopicMastery)
    .values({
      userId,
      topicId,
      subjectId: topic.subjectId,
      lessonCompleted: 1,
      masteryScore: nextMasteryScore,
      updatedAt: nowIso,
    })
    .onConflictDoUpdate({
      target: [schema.userTopicMastery.userId, schema.userTopicMastery.topicId],
      set: {
        lessonCompleted: 1,
        masteryScore: nextMasteryScore,
        updatedAt: nowIso,
      },
    });

  let streakDays = 0;
  if (!alreadyCompleted) {
    const activityRes = await recordStudyActivity(db, {
      userId,
      xpEarned,
      questionsSolved: 0,
      correctAnswers: 0,
      lessonsCompleted: 1,
      studyMinutes: Math.max(2, Math.round(topic.estimatedMinutes / 2)),
      nowIso,
    });
    streakDays = activityRes.streakDays;
  } else {
    const userRow = await db
      .select({ streakDays: schema.users.streakDays })
      .from(schema.users)
      .where(eq(schema.users.id, userId))
      .get();
    streakDays = userRow?.streakDays ?? 0;
  }

  const response: TopicCompleteResponseDto = {
    topicId: topic.id,
    lessonCompleted: true,
    masteryScore: nextMasteryScore,
    xpEarned,
    streakDays,
  };

  return c.json(response, 200);
});

curriculumRoutes.post('/questions/:questionId/check', requireAuth, async (c) => {
  const questionId = c.req.param('questionId');
  const userId = c.get('userId');
  const input = await parseJsonBody(c, checkQuestionSchema);
  const db = createDb(c.env.DB);

  const question = await db
    .select()
    .from(schema.questions)
    .where(and(eq(schema.questions.id, questionId), eq(schema.questions.isPublished, 1)))
    .get();

  if (!question) {
    throw new AppError(404, 'QUESTION_NOT_FOUND', 'Sual tapılmadı');
  }

  const proOnly = await findProOnlyQuestionIds(db, [questionId]);
  if (proOnly.has(questionId) && !(await hasActiveProSubscription(db, userId))) {
    throw new AppError(403, 'PRO_REQUIRED', 'Bu sual yalnız BilikLab Pro abunəçiləri üçündür');
  }

  const correctAnswer = safeParseJson<unknown>(question.correctAnswerJson, null);
  const solutionSteps = safeParseJson<string[]>(question.solutionStepsJson, []);
  const distractorNotes = safeParseJson<Record<string, string> | null>(
    question.distractorNotesJson,
    null
  );

  const isCorrect = evaluatePracticeAnswer(
    question.questionType,
    input.answer,
    correctAnswer
  );

  const result: QuestionSolutionDto = {
    questionId: question.id,
    isCorrect,
    correctAnswer,
    solutionSteps,
    distractorNotes,
  };

  return c.json(result, 200);
});
