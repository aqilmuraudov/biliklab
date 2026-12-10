import type { Grade, QuestionOption, QuestionPublicDto, QuestionType, SubjectId } from '@biliklab/shared';
import type * as schema from '../db/schema';

export function safeParseJson<T>(raw: string | null | undefined, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function isBlankAnswer(answer: unknown): boolean {
  if (answer === null || answer === undefined) return true;
  if (typeof answer === 'string' && answer.trim() === '') return true;
  if (Array.isArray(answer) && answer.length === 0) return true;
  return false;
}

export function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function evaluatePracticeAnswer(
  questionType: QuestionType,
  userAnswer: unknown,
  correctAnswer: unknown
): boolean {
  if (questionType === 'mcq') {
    const expectedKey =
      isRecord(correctAnswer) && typeof correctAnswer.key === 'string'
        ? correctAnswer.key.trim().toUpperCase()
        : null;
    if (!expectedKey) return false;

    const givenKey =
      typeof userAnswer === 'string'
        ? userAnswer.trim().toUpperCase()
        : isRecord(userAnswer) && typeof userAnswer.key === 'string'
          ? userAnswer.key.trim().toUpperCase()
          : null;

    return givenKey !== null && givenKey === expectedKey;
  }

  if (questionType === 'open_numeric') {
    if (!isRecord(correctAnswer) || typeof correctAnswer.value !== 'number') {
      return false;
    }
    const tolerance =
      typeof correctAnswer.tolerance === 'number' ? correctAnswer.tolerance : 0.01;

    let numericGiven: number | null = null;
    if (typeof userAnswer === 'number') {
      numericGiven = userAnswer;
    } else if (typeof userAnswer === 'string') {
      const parsed = Number(userAnswer.replace(',', '.').trim());
      if (Number.isFinite(parsed)) numericGiven = parsed;
    } else if (isRecord(userAnswer) && typeof userAnswer.value === 'number') {
      numericGiven = userAnswer.value;
    } else if (isRecord(userAnswer) && typeof userAnswer.value === 'string') {
      const parsed = Number(userAnswer.value.replace(',', '.').trim());
      if (Number.isFinite(parsed)) numericGiven = parsed;
    }

    if (numericGiven === null || !Number.isFinite(numericGiven)) {
      return false;
    }

    return Math.abs(numericGiven - correctAnswer.value) <= tolerance;
  }

  if (questionType === 'matching') {
    const expectedPairs =
      isRecord(correctAnswer) && isRecord(correctAnswer.pairs)
        ? correctAnswer.pairs
        : isRecord(correctAnswer)
          ? correctAnswer
          : null;
    if (!expectedPairs) return false;

    const givenPairs =
      isRecord(userAnswer) && isRecord(userAnswer.pairs)
        ? userAnswer.pairs
        : isRecord(userAnswer)
          ? userAnswer
          : null;
    if (!givenPairs) return false;

    const expectedKeys = Object.keys(expectedPairs);
    if (expectedKeys.length === 0 || Object.keys(givenPairs).length !== expectedKeys.length) {
      return false;
    }

    return expectedKeys.every((key) => {
      const expectedVal = String(expectedPairs[key] ?? '').trim().toLowerCase();
      const givenVal = String(givenPairs[key] ?? '').trim().toLowerCase();
      return expectedVal !== '' && expectedVal === givenVal;
    });
  }

  if (questionType === 'open_multi') {
    const expectedArr =
      isRecord(correctAnswer) && Array.isArray(correctAnswer.values)
        ? correctAnswer.values.map((v) => String(v).trim().toLowerCase()).sort()
        : Array.isArray(correctAnswer)
          ? correctAnswer.map((v) => String(v).trim().toLowerCase()).sort()
          : null;
    if (!expectedArr) return false;

    const givenArr =
      isRecord(userAnswer) && Array.isArray(userAnswer.values)
        ? userAnswer.values.map((v) => String(v).trim().toLowerCase()).sort()
        : Array.isArray(userAnswer)
          ? userAnswer.map((v) => String(v).trim().toLowerCase()).sort()
          : null;
    if (!givenArr || givenArr.length !== expectedArr.length) return false;

    return expectedArr.every((val, idx) => val === givenArr[idx]);
  }

  // open_structured
  const expectedText =
    typeof correctAnswer === 'string'
      ? correctAnswer.trim().toLowerCase()
      : isRecord(correctAnswer) && typeof correctAnswer.text === 'string'
        ? correctAnswer.text.trim().toLowerCase()
        : JSON.stringify(correctAnswer);
  const givenText =
    typeof userAnswer === 'string'
      ? userAnswer.trim().toLowerCase()
      : isRecord(userAnswer) && typeof userAnswer.text === 'string'
        ? userAnswer.text.trim().toLowerCase()
        : JSON.stringify(userAnswer);

  return givenText === expectedText;
}

export type PublicQuestionRow = Pick<
  typeof schema.questions.$inferSelect,
  | 'id'
  | 'subjectId'
  | 'topicId'
  | 'passageId'
  | 'grade'
  | 'examStage'
  | 'questionType'
  | 'difficulty'
  | 'promptMarkdown'
  | 'mediaR2Key'
  | 'optionsJson'
  | 'dimPoints'
>;

export function toQuestionPublicDto(row: PublicQuestionRow): QuestionPublicDto {
  return {
    id: row.id,
    subjectId: row.subjectId as SubjectId,
    topicId: row.topicId,
    passageId: row.passageId,
    grade: row.grade as Grade,
    examStage: row.examStage,
    questionType: row.questionType,
    difficulty: (row.difficulty as 1 | 2 | 3) ?? 2,
    promptMarkdown: row.promptMarkdown,
    mediaR2Key: row.mediaR2Key,
    options: safeParseJson<QuestionOption[] | null>(row.optionsJson, null),
    dimPoints: row.dimPoints,
  };
}
