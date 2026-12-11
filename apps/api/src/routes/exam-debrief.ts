import type {
  ExamAttemptSummaryDto,
  ExamDebriefDto,
  ExamDebriefInsightDto,
  ExamDebriefQuestionDto,
  ExamDebriefTopicDto,
  SubjectId,
} from '@biliklab/shared';
import { and, asc, desc, eq } from 'drizzle-orm';
import { Hono } from 'hono';
import * as schema from '../db/schema';
import { AppError } from '../lib/errors';
import { safeParseJson } from '../lib/evaluator';
import { buildExamDebriefPrompt } from '../lib/tusi-coach';
import { extractJsonObject, tusiChat } from '../lib/tusi-llm';
import { createDb } from '../lib/user-mapper';
import { requireAuth } from '../middleware/auth';
import type { AppEnv } from '../types/env';

/**
 * İmtahan debriefi — hər sınaqdan sonra "nə baş verdi və növbəti dəfə nə et"
 * sualına konkret cavab. Rəqəmlər `attempt_answers`-dən (vaxt, düzgünlük) gəlir;
 * model yalnız şərh yazır, hesablamanı özü aparmır. Model əlçatmazsa qaydaya
 * əsaslanan dürüst mətn qaytarılır.
 */
export const examDebriefRoutes = new Hono<AppEnv>();

/** Qaydaya əsaslanan ehtiyat təhlil — model olmadan da mətn mənalıdır. */
function buildRuleInsight(input: {
  total: number;
  correct: number;
  blank: number;
  avgSecondsPerQuestion: number;
  topics: ExamDebriefTopicDto[];
}): ExamDebriefInsightDto {
  const accuracy = input.total > 0 ? input.correct / input.total : 0;
  const weakest = input.topics[0] ?? null;
  const slowestTopic =
    [...input.topics]
      .filter((topic) => topic.total > 0 && topic.avgSeconds > 0)
      .sort((a, b) => b.avgSeconds - a.avgSeconds)[0] ?? null;

  const headline =
    accuracy >= 0.85
      ? `Sınaq güclü keçdi: ${input.total} sualdan ${input.correct} düzgün.`
      : accuracy >= 0.5
        ? `Yarıdan çoxu düzgün, itki ${weakest ? `«${weakest.topicTitleAz}» mövzusunda` : 'bir neçə sualda'} cəmləşib.`
        : `Sınaq çətin keçdi. Ən böyük itki ${weakest ? `«${weakest.topicTitleAz}» mövzusundadır` : 'sualın yarısındadır'}.`;

  const blankRate = input.total > 0 ? input.blank / input.total : 0;
  const pattern =
    blankRate >= 0.15
      ? `${input.blank} sual boş qaldı. Buraxılışda səhv cavab bal itirmir, ona görə boş buraxmaq əvəzinə ən inandığın variantı seç.`
      : slowestTopic && slowestTopic.avgSeconds > Math.max(60, input.avgSecondsPerQuestion * 1.4)
        ? `«${slowestTopic.topicTitleAz}» suallarında orta hesabla ${slowestTopic.avgSeconds} saniyə çəkdin, ümumi orta ${input.avgSecondsPerQuestion} saniyədir. Vaxt itkisi buradadır.`
        : weakest && weakest.accuracyPct < 100
          ? `«${weakest.topicTitleAz}» mövzusunda ${weakest.correct}/${weakest.total} düzgün cavab.`
          : 'Bütün suallar düzgün. İndi məqsəd eyni nəticəni daha az vaxtda almaqdır.';

  const nextStep = weakest && weakest.accuracyPct < 100 ? weakest : slowestTopic;

  return {
    headline,
    pattern,
    nextStepTopicId: nextStep?.topicId ?? null,
    nextStepTitleAz: nextStep?.topicTitleAz ?? null,
    nextStepSubjectId: nextStep?.subjectId ?? null,
    action: nextStep
      ? `«${nextStep.topicTitleAz}» üzrə 5 sual çalış və hər suala təxminən ${Math.max(45, input.avgSecondsPerQuestion)} saniyə ver.`
      : 'Növbəti sınaqda vaxtı suallara bərabər böl.',
    source: 'rule',
  };
}

examDebriefRoutes.get('/history', requireAuth, async (c) => {
  const db = createDb(c.env.DB);
  const userId = c.get('userId');

  const rows = await db
    .select({
      attemptId: schema.examAttempts.id,
      examId: schema.examAttempts.examId,
      examTitleAz: schema.exams.titleAz,
      completedAt: schema.examAttempts.completedAt,
      dimScoreTotal: schema.examAttempts.dimScoreTotal,
      correctCount: schema.examAttempts.correctCount,
      wrongCount: schema.examAttempts.wrongCount,
      blankCount: schema.examAttempts.blankCount,
      durationSeconds: schema.examAttempts.durationSeconds,
    })
    .from(schema.examAttempts)
    .leftJoin(schema.exams, eq(schema.examAttempts.examId, schema.exams.id))
    .where(and(eq(schema.examAttempts.userId, userId), eq(schema.examAttempts.status, 'completed')))
    .orderBy(desc(schema.examAttempts.completedAt))
    .limit(20)
    .all();

  const attempts: ExamAttemptSummaryDto[] = rows.map((row) => ({
    attemptId: row.attemptId,
    examId: row.examId ?? '',
    examTitleAz: row.examTitleAz ?? 'Sınaq imtahanı',
    completedAt: row.completedAt,
    dimScoreTotal: row.dimScoreTotal ?? 0,
    correctCount: row.correctCount,
    wrongCount: row.wrongCount,
    blankCount: row.blankCount,
    durationSeconds: row.durationSeconds,
  }));

  return c.json(attempts, 200);
});

examDebriefRoutes.get('/attempts/:attemptId/debrief', requireAuth, async (c) => {
  const attemptId = c.req.param('attemptId');
  const db = createDb(c.env.DB);
  const userId = c.get('userId');

  const cacheKey = `exam-debrief:v2:${attemptId}`;
  const cached = await c.env.KV.get(cacheKey);
  if (cached) {
    try {
      return c.json(JSON.parse(cached) as ExamDebriefDto, 200);
    } catch {
      // Keş pozulubsa aşağıda yenidən hesablanır.
    }
  }

  const attempt = await db
    .select()
    .from(schema.examAttempts)
    .where(
      and(
        eq(schema.examAttempts.id, attemptId),
        eq(schema.examAttempts.userId, userId),
        eq(schema.examAttempts.status, 'completed')
      )
    )
    .get();

  if (!attempt) {
    throw new AppError(404, 'ATTEMPT_NOT_FOUND', 'Sınaq nəticəsi tapılmadı');
  }

  const examRow = attempt.examId
    ? await db
        .select({ titleAz: schema.exams.titleAz })
        .from(schema.exams)
        .where(eq(schema.exams.id, attempt.examId))
        .get()
    : null;

  const answerRows = await db
    .select({
      questionId: schema.attemptAnswers.questionId,
      topicId: schema.attemptAnswers.topicId,
      isCorrect: schema.attemptAnswers.isCorrect,
      timeSpentSeconds: schema.attemptAnswers.timeSpentSeconds,
      userAnswerJson: schema.attemptAnswers.userAnswerJson,
      dimPoints: schema.questions.dimPoints,
      topicTitleAz: schema.topics.titleAz,
      subjectId: schema.questions.subjectId,
    })
    .from(schema.attemptAnswers)
    .innerJoin(schema.questions, eq(schema.attemptAnswers.questionId, schema.questions.id))
    .innerJoin(schema.topics, eq(schema.attemptAnswers.topicId, schema.topics.id))
    .where(eq(schema.attemptAnswers.attemptId, attemptId))
    .orderBy(asc(schema.attemptAnswers.answeredAt))
    .all();

  const total = answerRows.length;
  const blankCount = answerRows.filter((row) => row.userAnswerJson === null).length;
  const spentSeconds = answerRows.reduce((sum, row) => sum + row.timeSpentSeconds, 0);
  const durationSeconds = attempt.durationSeconds > 0 ? attempt.durationSeconds : spentSeconds;

  const topicAgg = new Map<
    string,
    {
      topicId: string;
      topicTitleAz: string;
      subjectId: SubjectId;
      total: number;
      correct: number;
      seconds: number;
      lostPoints: number;
    }
  >();

  for (const row of answerRows) {
    const existing = topicAgg.get(row.topicId) ?? {
      topicId: row.topicId,
      topicTitleAz: row.topicTitleAz,
      subjectId: row.subjectId as SubjectId,
      total: 0,
      correct: 0,
      seconds: 0,
      lostPoints: 0,
    };
    existing.total += 1;
    existing.seconds += row.timeSpentSeconds;
    if (row.isCorrect === 1) {
      existing.correct += 1;
    } else {
      existing.lostPoints += row.dimPoints > 0 ? row.dimPoints : 1;
    }
    topicAgg.set(row.topicId, existing);
  }

  const topics: ExamDebriefTopicDto[] = [...topicAgg.values()]
    .map((agg) => ({
      topicId: agg.topicId,
      topicTitleAz: agg.topicTitleAz,
      subjectId: agg.subjectId,
      total: agg.total,
      correct: agg.correct,
      accuracyPct: agg.total > 0 ? Math.round((agg.correct / agg.total) * 100) : 0,
      avgSeconds: agg.total > 0 ? Math.round(agg.seconds / agg.total) : 0,
      lostPoints: Number(agg.lostPoints.toFixed(1)),
    }))
    .sort((a, b) => a.accuracyPct - b.accuracyPct || b.lostPoints - a.lostPoints);

  const avgSecondsPerQuestion = total > 0 ? Math.round(durationSeconds / total) : 0;

  const slowest: ExamDebriefQuestionDto[] = [...answerRows]
    .filter((row) => row.timeSpentSeconds > 0)
    .sort((a, b) => b.timeSpentSeconds - a.timeSpentSeconds)
    .slice(0, 3)
    .map((row) => ({
      questionId: row.questionId,
      topicTitleAz: row.topicTitleAz,
      seconds: row.timeSpentSeconds,
      isCorrect: row.isCorrect === 1,
    }));

  const subjectScores = safeParseJson<Record<SubjectId, number>>(attempt.subjectScoresJson, {
    math: 0,
    az_lang: 0,
    english: 0,
  }) ?? { math: 0, az_lang: 0, english: 0 };
  const dimScoreTotal = attempt.dimScoreTotal ?? 0;

  let insight = buildRuleInsight({
    total,
    correct: attempt.correctCount,
    blank: blankCount,
    avgSecondsPerQuestion,
    topics,
  });

  if (total > 0) {
    const prompt = buildExamDebriefPrompt({
      examTitle: examRow?.titleAz ?? 'Sınaq imtahanı',
      total,
      correct: attempt.correctCount,
      wrong: attempt.wrongCount,
      blank: blankCount,
      score: Math.round(dimScoreTotal),
      durationMinutes: Math.round(durationSeconds / 60),
      topics: topics.map((topic) => ({
        id: topic.topicId,
        title: topic.topicTitleAz,
        total: topic.total,
        correct: topic.correct,
        avgSeconds: topic.avgSeconds,
        lostPoints: topic.lostPoints,
      })),
      slowest: slowest.map((item) => ({
        title: item.topicTitleAz,
        seconds: item.seconds,
        isCorrect: item.isCorrect,
      })),
    });

    const aiResult = await tusiChat(c.env, {
      messages: [{ role: 'user', content: prompt }],
      json: true,
      temperature: 0.3,
      maxTokens: 500,
      timeoutMs: 20_000,
    });
    const parsed = extractJsonObject<{
      headline?: string;
      pattern?: string;
      nextStepTopicId?: string;
      action?: string;
    }>(aiResult?.text);

    // Rəqəmsiz, ümumi motivasiya cümləsi faydalı deyil — belə halda qayda mətni qalır.
    if (parsed?.headline?.trim() && /\d/.test(parsed.headline) && parsed?.pattern?.trim()) {
      const nextTopic = topics.find((topic) => topic.topicId === parsed.nextStepTopicId) ?? null;
      insight = {
        headline: parsed.headline.trim(),
        pattern: parsed.pattern.trim(),
        nextStepTopicId: nextTopic?.topicId ?? insight.nextStepTopicId,
        nextStepTitleAz: nextTopic?.topicTitleAz ?? insight.nextStepTitleAz,
        nextStepSubjectId: nextTopic?.subjectId ?? insight.nextStepSubjectId,
        action: parsed.action?.trim() || insight.action,
        source: 'ai',
      };
    }
  }

  const dto: ExamDebriefDto = {
    attemptId,
    examId: attempt.examId ?? '',
    examTitleAz: examRow?.titleAz ?? 'Sınaq imtahanı',
    completedAt: attempt.completedAt,
    dimScoreTotal,
    subjectScores,
    correctCount: attempt.correctCount,
    wrongCount: attempt.wrongCount,
    blankCount,
    durationSeconds,
    avgSecondsPerQuestion,
    topics,
    slowest,
    insight,
    generatedAt: new Date().toISOString(),
  };

  await c.env.KV.put(cacheKey, JSON.stringify(dto), { expirationTtl: 60 * 60 * 24 * 7 });
  return c.json(dto, 200);
});
