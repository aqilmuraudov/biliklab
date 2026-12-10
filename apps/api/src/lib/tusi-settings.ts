export interface TusiSettingsRevision {
  revision: number;
  teachingGuidance: string;
  changedAt: string | null;
}

export const defaultTusiSettings: TusiSettingsRevision = {
  revision: 0,
  teachingGuidance: '',
  changedAt: null,
};

const revisionFields = 'revision, teaching_guidance AS teachingGuidance, changed_at AS changedAt';

export async function readTusiSettingsHistory(db: D1Database) {
  const result = await db.prepare(
    `SELECT ${revisionFields} FROM tusi_settings_revisions ORDER BY revision DESC LIMIT 20`,
  ).all<TusiSettingsRevision>();
  return result.results;
}

export async function readTusiSettings(db: D1Database) {
  return await db.prepare(
    `SELECT ${revisionFields} FROM tusi_settings_revisions ORDER BY revision DESC LIMIT 1`,
  ).first<TusiSettingsRevision>() ?? defaultTusiSettings;
}

export function appendTusiSettings(db: D1Database, guidance: string, changedBy: string, expectedRevision: number) {
  return db.prepare(`
    INSERT INTO tusi_settings_revisions (teaching_guidance, changed_by)
    SELECT ?, ? WHERE (SELECT COALESCE(MAX(revision), 0) FROM tusi_settings_revisions) = ?
    RETURNING ${revisionFields}
  `).bind(guidance, changedBy, expectedRevision).first<TusiSettingsRevision>();
}
