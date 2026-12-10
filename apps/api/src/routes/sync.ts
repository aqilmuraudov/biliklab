import {
  type ExamGroup,
  type LessonCardDto,
  type OfflineBundleDto,
  type SubjectId,
  type SubjectSummary,
  type TopicSummary,
  type UnitWithTopics,
} from '@biliklab/shared';
import { asc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import * as schema from '../db/schema';
import { safeParseJson } from '../lib/evaluator';
import { createDb } from '../lib/user-mapper';
import type { AppEnv } from '../types/env';

const CONTENT_VERSION = '2026.04.1';

export const syncRoutes = new Hono<AppEnv>();

syncRoutes.get('/bundle', async (c) => {
  const db = createDb(c.env.DB);

  const [subjectRows, unitRows, topicRows, cardRows] = await Promise.all([
    db
      .select()
      .from(schema.subjects)
      .where(eq(schema.subjects.isActive, 1))
      .orderBy(asc(schema.subjects.sortOrder))
      .all(),
    db
      .select()
      .from(schema.units)
      .where(eq(schema.units.isPublished, 1))
      .orderBy(asc(schema.units.sortOrder))
      .all(),
    db
      .select()
      .from(schema.topics)
      .where(eq(schema.topics.isPublished, 1))
      .orderBy(asc(schema.topics.sortOrder))
      .all(),
    db
      .select({
        id: schema.lessonCards.id,
        topicId: schema.lessonCards.topicId,
        cardType: schema.lessonCards.cardType,
        titleAz: schema.lessonCards.titleAz,
        bodyMarkdown: schema.lessonCards.bodyMarkdown,
        latexFormulasJson: schema.lessonCards.latexFormulasJson,
        checkpointJson: schema.lessonCards.checkpointJson,
        mediaR2Key: schema.lessonCards.mediaR2Key,
        audioR2Key: schema.lessonCards.audioR2Key,
        sortOrder: schema.lessonCards.sortOrder,
      })
      .from(schema.lessonCards)
      .innerJoin(schema.topics, eq(schema.lessonCards.topicId, schema.topics.id))
      .where(eq(schema.topics.isPublished, 1))
      .orderBy(asc(schema.lessonCards.sortOrder))
      .all(),
  ]);

  const subjects: SubjectSummary[] = subjectRows.map((row) => ({
    id: row.id as SubjectId,
    nameAz: row.nameAz,
    shortNameAz: row.shortNameAz,
    iconName: row.iconName,
    accentHex: row.accentHex,
    examStage: row.examStage,
    applicableGroups: safeParseJson<ExamGroup[]>(row.applicableGroupsJson, [1, 2, 3, 4, 5]),
  }));

  const topicsByUnit = new Map<string, TopicSummary[]>();
  for (const row of topicRows) {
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
    };

    const list = topicsByUnit.get(row.unitId);
    if (list) {
      list.push(topicDto);
    } else {
      topicsByUnit.set(row.unitId, [topicDto]);
    }
  }

  const roadmaps: Record<SubjectId, UnitWithTopics[]> = {
    math: [],
    az_lang: [],
    english: [],
  };

  for (const unit of unitRows) {
    const subjectId = unit.subjectId as SubjectId;
    if (!(subjectId in roadmaps)) continue;

    roadmaps[subjectId].push({
      id: unit.id,
      subjectId,
      grade: unit.grade as 0 | 9 | 10 | 11,
      titleAz: unit.titleAz,
      descriptionAz: unit.descriptionAz,
      sortOrder: unit.sortOrder,
      topics: topicsByUnit.get(unit.id) ?? [],
    });
  }

  const lessonCardsByTopic: Record<string, LessonCardDto[]> = {};
  for (const row of cardRows) {
    const cardDto: LessonCardDto = {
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
    };

    const existing = lessonCardsByTopic[row.topicId];
    if (existing) {
      existing.push(cardDto);
    } else {
      lessonCardsByTopic[row.topicId] = [cardDto];
    }
  }

  const bundle: OfflineBundleDto = {
    contentVersion: CONTENT_VERSION,
    generatedAt: new Date().toISOString(),
    subjects,
    roadmaps,
    lessonCardsByTopic,
  };

  c.header('Cache-Control', 'public, max-age=300');
  return c.json(bundle, 200);
});
