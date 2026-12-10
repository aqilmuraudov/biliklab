import {
  type ExamGroup,
  SUB_GROUPS,
  type SubGroup,
  type UniversityMajorDto,
} from '@biliklab/shared';
import { and, desc, eq, lte, type SQL } from 'drizzle-orm';
import { Hono } from 'hono';
import * as schema from '../db/schema';
import { AppError } from '../lib/errors';
import { createDb } from '../lib/user-mapper';
import type { AppEnv } from '../types/env';

export const majorsRoutes = new Hono<AppEnv>();

majorsRoutes.get('/', async (c) => {
  const examGroupRaw = c.req.query('examGroup');
  const subGroupRaw = c.req.query('subGroup');
  const maxScoreRaw = c.req.query('maxScore');

  const conditions: SQL[] = [];

  if (examGroupRaw !== undefined && examGroupRaw !== '') {
    const parsedGroup = Number(examGroupRaw);
    if (!Number.isInteger(parsedGroup) || parsedGroup < 1 || parsedGroup > 5) {
      throw new AppError(400, 'INVALID_EXAM_GROUP', 'İmtahan qrupu 1 ilə 5 arasında olmalıdır');
    }
    conditions.push(eq(schema.universityMajors.examGroup, parsedGroup));
  }

  if (subGroupRaw !== undefined && subGroupRaw !== '') {
    const normalizedSubGroup = subGroupRaw.trim().toUpperCase();
    if (!(SUB_GROUPS as readonly string[]).includes(normalizedSubGroup)) {
      throw new AppError(400, 'INVALID_SUB_GROUP', 'Yanlış alt qrup parametri');
    }
    conditions.push(eq(schema.universityMajors.subGroup, normalizedSubGroup as SubGroup));
  }

  if (maxScoreRaw !== undefined && maxScoreRaw !== '') {
    const parsedScore = Number(maxScoreRaw);
    if (!Number.isFinite(parsedScore) || parsedScore < 0 || parsedScore > 700) {
      throw new AppError(400, 'INVALID_MAX_SCORE', 'Maksimum bal 0 ilə 700 arasında olmalıdır');
    }
    conditions.push(lte(schema.universityMajors.lastYearMinScore, parsedScore));
  }

  const db = createDb(c.env.DB);
  const baseQuery = db.select().from(schema.universityMajors);
  const rows = await (conditions.length > 0 ? baseQuery.where(and(...conditions)) : baseQuery)
    .orderBy(desc(schema.universityMajors.lastYearMinScore))
    .all();

  const majors: UniversityMajorDto[] = rows.map((row) => ({
    id: row.id,
    universityAz: row.universityAz,
    majorAz: row.majorAz,
    examGroup: row.examGroup as ExamGroup,
    subGroup: (row.subGroup as SubGroup | null) ?? null,
    tuitionType: row.tuitionType,
    lastYearMinScore: row.lastYearMinScore,
    academicYear: row.academicYear,
  }));

  return c.json(majors, 200);
});
