import { and, eq, inArray } from 'drizzle-orm';
import * as schema from '../db/schema';
import type { Database } from './user-mapper';

/**
 * Sual girişi qaydası (yeganə mənbə — həm `/practice/session`, həm `/questions/:id/check` istifadə edir):
 * Sual "yalnız Pro"dur, əgər
 *   1) ən azı bir dərc olunmuş imtahana bağlıdır,
 *   2) bağlı olduğu BÜTÜN dərc olunmuş imtahanlar pulludur,
 *   3) diaqnostika sualı deyil (diaqnostika hamıya açıqdır).
 * Pulsuz istifadəçiyə belə suallar məşqdə verilmir və yoxlanmır — beləliklə ikisi heç vaxt ziddiyyət yaratmır.
 */
export async function findProOnlyQuestionIds(db: Database, questionIds: string[]): Promise<Set<string>> {
  if (questionIds.length === 0) return new Set();

  const links = await db
    .select({
      questionId: schema.examQuestions.questionId,
      isFree: schema.exams.isFree,
      isDiagnostic: schema.questions.isDiagnostic,
    })
    .from(schema.examQuestions)
    .innerJoin(schema.exams, eq(schema.examQuestions.examId, schema.exams.id))
    .innerJoin(schema.questions, eq(schema.examQuestions.questionId, schema.questions.id))
    .where(and(inArray(schema.examQuestions.questionId, questionIds), eq(schema.exams.isPublished, 1)))
    .all();

  const hasFreeLink = new Set<string>();
  const proCandidates = new Set<string>();
  for (const link of links) {
    if (link.isDiagnostic === 1) continue;
    if (link.isFree === 1) hasFreeLink.add(link.questionId);
    else proCandidates.add(link.questionId);
  }
  for (const id of hasFreeLink) proCandidates.delete(id);
  return proCandidates;
}
