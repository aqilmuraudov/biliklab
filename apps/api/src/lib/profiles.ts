import {
  type PlacementLevel,
  SUBJECT_IDS,
  type SubjectDiagnosticProfileDto,
  type SubjectId,
} from '@biliklab/shared';
import { eq } from 'drizzle-orm';
import * as schema from '../db/schema';
import { safeParseJson } from './evaluator';
import type { Database } from './user-mapper';

export async function getSubjectProfilesForUser(
  db: Database,
  userId: string
): Promise<SubjectDiagnosticProfileDto[]> {
  const rows = await db
    .select()
    .from(schema.userSubjectProfiles)
    .where(eq(schema.userSubjectProfiles.userId, userId))
    .all();

  const rowMap = new Map(rows.map((r) => [r.subjectId as SubjectId, r]));

  return SUBJECT_IDS.map((subjectId) => {
    const row = rowMap.get(subjectId);
    if (!row) {
      return {
        subjectId,
        diagnosticCompleted: false,
        diagnosticScorePct: null,
        placementLevel: 'standard',
        detectedGapTopicIds: [],
        updatedAt: null,
      };
    }

    return {
      subjectId,
      diagnosticCompleted: row.diagnosticCompleted === 1,
      diagnosticScorePct: row.diagnosticScorePct,
      placementLevel: row.placementLevel as PlacementLevel,
      detectedGapTopicIds: safeParseJson<string[]>(row.detectedGapsJson, []),
      updatedAt: row.updatedAt,
    };
  });
}
