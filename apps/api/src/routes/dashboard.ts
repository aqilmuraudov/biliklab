import {
  type BuraxilisSubjectResult,
  calculateBuraxilisScore,
  computeStudyBalanceZone,
  type DashboardSummaryDto,
  type DayActivityDto,
  DEFAULT_DAILY_GOAL_MINUTES,
  type ExamGroup,
  getStudyBalanceBounds,
  type Grade,
  SUBJECT_IDS,
  SUBJECT_META,
  type SubjectId,
  type ScorePathDto,
  type ScorePathRowDto,
  type SubjectReadinessDto,
  type TodayFocusDto,
  type TodayOverviewDto,
  type TodayRecommendationDto,
  type WeakTopicRadarItem,
} from '@biliklab/shared';
import { and, asc, eq, gte, inArray, sql } from 'drizzle-orm';
import { Hono } from 'hono';
import * as schema from '../db/schema';
import {
  buildZeroFilledDailyRange,
  computeDaysUntilExam,
  emptyDayActivity,
  getBakuDateString,
} from '../lib/activity';
import { AppError } from '../lib/errors';
import { getSubjectProfilesForUser } from '../lib/profiles';
import { createDb } from '../lib/user-mapper';
import { requireAuth } from '../middleware/auth';
import type { AppEnv } from '../types/env';

export const dashboardRoutes = new Hono<AppEnv>();

dashboardRoutes.get('/today', requireAuth, async (c) => {
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const nowIso = new Date().toISOString();
  const todayBaku = getBakuDateString(0);
  const yesterdayBaku = getBakuDateString(1);
  const weekStartBaku = getBakuDateString(6);

  const user = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .get();

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'İstifadəçi tapılmadı');
  }

  const [subjectProfiles, masteryRows, publishedTopics, weekActivityRows] = await Promise.all([
    getSubjectProfilesForUser(db, userId),
    db
      .select({
        topicId: schema.userTopicMastery.topicId,
        subjectId: schema.userTopicMastery.subjectId,
        lessonCompleted: schema.userTopicMastery.lessonCompleted,
        questionsAttempted: schema.userTopicMastery.questionsAttempted,
        questionsCorrect: schema.userTopicMastery.questionsCorrect,
        masteryScore: schema.userTopicMastery.masteryScore,
        nextReviewAt: schema.userTopicMastery.nextReviewAt,
        titleAz: schema.topics.titleAz,
        isPublished: schema.topics.isPublished,
      })
      .from(schema.userTopicMastery)
      .innerJoin(schema.topics, eq(schema.userTopicMastery.topicId, schema.topics.id))
      .where(eq(schema.userTopicMastery.userId, userId))
      .all(),
    db
      .select({
        id: schema.topics.id,
        subjectId: schema.topics.subjectId,
        titleAz: schema.topics.titleAz,
        estimatedMinutes: schema.topics.estimatedMinutes,
      })
      .from(schema.topics)
      .innerJoin(schema.units, eq(schema.topics.unitId, schema.units.id))
      .where(and(eq(schema.topics.isPublished, 1), eq(schema.units.isPublished, 1)))
      .orderBy(asc(schema.units.sortOrder), asc(schema.topics.sortOrder))
      .all(),
    db
      .select()
      .from(schema.dailyActivity)
      .where(
        and(
          eq(schema.dailyActivity.userId, userId),
          gte(schema.dailyActivity.activityDate, weekStartBaku)
        )
      )
      .all(),
  ]);

  const weekMap = new Map<string, DayActivityDto>(
    weekActivityRows.map((row) => [
      row.activityDate,
      {
        date: row.activityDate,
        studyMinutes: row.studyMinutes,
        questionsSolved: row.questionsSolved,
        correctAnswers: row.correctAnswers,
        lessonsCompleted: row.lessonsCompleted,
        xpEarned: row.xpEarned,
      },
    ])
  );

  const week = buildZeroFilledDailyRange(7, 0, weekMap);
  const today = week[week.length - 1] ?? emptyDayActivity(todayBaku);

  const dailyGoalMinutes =
    user.dailyGoalMinutes > 0 ? user.dailyGoalMinutes : DEFAULT_DAILY_GOAL_MINUTES;
  const { recommendedMinMinutes, recommendedMaxMinutes } =
    getStudyBalanceBounds(dailyGoalMinutes);
  const zone = computeStudyBalanceZone(
    today.studyMinutes,
    recommendedMinMinutes,
    recommendedMaxMinutes
  );
  const last7TotalMinutes = week.reduce((sum, day) => sum + day.studyMinutes, 0);
  const last7AvgMinutes = Math.round(last7TotalMinutes / 7);

  const profileMap = new Map(subjectProfiles.map((p) => [p.subjectId, p]));
  const masteryByTopic = new Map(masteryRows.map((m) => [m.topicId, m]));

  const topicsBySubject = new Map<SubjectId, typeof publishedTopics>();
  for (const sid of SUBJECT_IDS) {
    topicsBySubject.set(sid, []);
  }
  for (const topic of publishedTopics) {
    const sid = topic.subjectId as SubjectId;
    topicsBySubject.get(sid)?.push(topic);
  }

  /**
   * Subject readiness formula (fixes the attempted-only average bug):
   * - A subject with 0 started topics AND no completed diagnostic returns `null` (no data yet).
   * - Otherwise, readiness averages across ALL published topics in the subject (`topicsTotal`),
   *   where started topics contribute their `masteryScore` (0..100) and unstarted topics
   *   contribute `prior` (`diagnosticScorePct` if diagnostic was completed, else `0`).
   *   Thus mastering 1 of 6 topics at 100% without a diagnostic yields ~17%, not 100%.
   */
  const subjects: SubjectReadinessDto[] = SUBJECT_IDS.map((subjectId) => {
    const subjectTopics = topicsBySubject.get(subjectId) ?? [];
    const topicsTotal = subjectTopics.length;
    const profile = profileMap.get(subjectId);
    const hasSubjectDiagnostic = Boolean(
      profile?.diagnosticCompleted && profile.diagnosticScorePct !== null
    );

    let topicsStarted = 0;
    let sumStartedMastery = 0;

    for (const topic of subjectTopics) {
      const m = masteryByTopic.get(topic.id);
      if (m && (m.questionsAttempted > 0 || m.lessonCompleted === 1 || m.masteryScore > 0)) {
        topicsStarted += 1;
        sumStartedMastery += m.masteryScore;
      }
    }

    if (topicsStarted === 0 && !hasSubjectDiagnostic) {
      return {
        subjectId,
        readinessPct: null,
        topicsStarted: 0,
        topicsTotal,
      };
    }

    const prior = hasSubjectDiagnostic ? (profile?.diagnosticScorePct ?? 0) : 0;
    const weightedPct =
      topicsTotal > 0
        ? (sumStartedMastery + Math.max(0, topicsTotal - topicsStarted) * prior) / topicsTotal
        : prior;

    return {
      subjectId,
      readinessPct: Math.round(Math.max(0, Math.min(100, weightedPct))),
      topicsStarted,
      topicsTotal,
    };
  });

  const hasDiagnostic = subjectProfiles.some((p) => p.diagnosticCompleted);
  const hasAnySubjectData = subjects.some((s) => s.readinessPct !== null);

  const predictedScore = hasAnySubjectData
    ? calculateBuraxilisScore(
        subjects.map((s) => ({
          subjectId: s.subjectId,
          earnedPoints: s.readinessPct ?? 0,
          maxPoints: 100,
        }))
      ).totalScore
    : null;

  /**
   * Dürüst bal simulyasiyası: readiness formulası mövzu ustalığının fənn üzrə
   * ortalamasıdır, ona görə bir mövzunun tam bilinməsi ümumi bala
   * `(100 - cari töhfə) / mövzu sayı` qədər əlavə edir. Hər mövzu üçün bu rəqəm
   * ayrıca hesablanır — şişirdilmiş "+14 bal" yoxdur.
   */
  const priorBySubject = new Map<SubjectId, number>();
  for (const sid of SUBJECT_IDS) {
    const profile = profileMap.get(sid);
    const hasDiagnostic = Boolean(profile?.diagnosticCompleted && profile.diagnosticScorePct !== null);
    priorBySubject.set(sid, hasDiagnostic ? (profile?.diagnosticScorePct ?? 0) : 0);
  }

  const scorePathRows: ScorePathRowDto[] =
    predictedScore === null
      ? []
      : publishedTopics
          .map((topic) => {
            const sid = topic.subjectId as SubjectId;
            const topicsTotal = (topicsBySubject.get(sid) ?? []).length;
            if (topicsTotal === 0) return null;

            const mastery = masteryByTopic.get(topic.id);
            const started = Boolean(
              mastery &&
                (mastery.questionsAttempted > 0 ||
                  mastery.lessonCompleted === 1 ||
                  mastery.masteryScore > 0)
            );
            const current = started
              ? Math.max(0, Math.min(100, mastery?.masteryScore ?? 0))
              : (priorBySubject.get(sid) ?? 0);
            const gain = Math.max(0, (100 - current) / topicsTotal);
            if (gain < 0.5) return null;

            return {
              topicId: topic.id,
              topicTitleAz: topic.titleAz,
              subjectId: sid,
              masteryScore: Math.round(current),
              gainPoints: Number(gain.toFixed(1)),
              estimatedMinutes: topic.estimatedMinutes,
              lessonCompleted: mastery?.lessonCompleted === 1,
            } satisfies ScorePathRowDto;
          })
          .filter((row): row is ScorePathRowDto => row !== null)
          .sort((a, b) => b.gainPoints - a.gainPoints)
          .slice(0, 6);

  const potentialGain =
    scorePathRows.length > 0
      ? Number(scorePathRows.reduce((sum, row) => sum + row.gainPoints, 0).toFixed(1))
      : null;
  const scorePath: ScorePathDto | null =
    predictedScore === null
      ? null
      : {
          predictedScore,
          targetScore: user.targetScore,
          gapPoints: Math.max(0, Math.round(user.targetScore - predictedScore)),
          rows: scorePathRows,
          potentialScore:
            potentialGain === null ? predictedScore : Math.min(300, Number((predictedScore + potentialGain).toFixed(1))),
          potentialGain,
          note: 'Hər mövzu fənn üzrə ortalamaya bərabər çəkidə düşür, ona görə bir mövzu bir neçə bal verir.',
        };

  /**
   * "Hədəfə gedən ən qısa yol": proqnoz baldan birbaşa bugünkü məşqə aparan
   * tək mövzu. Prioritet: açıq səhvlər → mövzu dəqiqliyi → ustalıq → açılmamış mövzu.
   */
  const openMistakeRows = await db
    .select({
      topicId: schema.mistakeDiagnoses.topicId,
      count: sql<number>`count(*)`,
    })
    .from(schema.mistakeDiagnoses)
    .where(
      and(
        eq(schema.mistakeDiagnoses.userId, userId),
        inArray(schema.mistakeDiagnoses.status, ['probe', 'explained'])
      )
    )
    .groupBy(schema.mistakeDiagnoses.topicId)
    .all();

  const openMistakesByTopic = new Map(
    openMistakeRows.map((row) => [row.topicId, Number(row.count ?? 0)])
  );

  let focusTopic: (typeof publishedTopics)[number] | null = null;
  let focusReason = '';
  let focusQuestionCount = 3;

  const topicWithMistakes = publishedTopics
    .filter((topic) => (openMistakesByTopic.get(topic.id) ?? 0) > 0)
    .sort((a, b) => (openMistakesByTopic.get(b.id) ?? 0) - (openMistakesByTopic.get(a.id) ?? 0))[0];

  if (topicWithMistakes) {
    const count = openMistakesByTopic.get(topicWithMistakes.id) ?? 0;
    focusTopic = topicWithMistakes;
    focusQuestionCount = Math.min(5, Math.max(3, count + 1));
    focusReason = `${count} səhv cavabın bu mövzudadır. Həmin addımları bir də işləyək.`;
  }

  if (!focusTopic) {
    const weakAccuracy = publishedTopics
      .map((topic) => ({ topic, mastery: masteryByTopic.get(topic.id) }))
      .filter(
        (row) =>
          row.mastery !== undefined &&
          row.mastery.questionsAttempted >= 3 &&
          row.mastery.questionsCorrect / row.mastery.questionsAttempted < 0.7
      )
      .sort(
        (a, b) =>
          a.mastery!.questionsCorrect / a.mastery!.questionsAttempted -
          b.mastery!.questionsCorrect / b.mastery!.questionsAttempted
      )[0];

    if (weakAccuracy) {
      const mastery = weakAccuracy.mastery!;
      focusTopic = weakAccuracy.topic;
      focusReason = `Bu mövzuda ${mastery.questionsAttempted} sualdan ${mastery.questionsCorrect} düzgün cavab.`;
    }
  }

  if (!focusTopic) {
    const lowMastery = publishedTopics
      .map((topic) => ({ topic, mastery: masteryByTopic.get(topic.id) }))
      .filter(
        (row) =>
          row.mastery !== undefined &&
          row.mastery.questionsAttempted > 0 &&
          row.mastery.masteryScore < 60
      )
      .sort((a, b) => a.mastery!.masteryScore - b.mastery!.masteryScore)[0];

    if (lowMastery) {
      focusTopic = lowMastery.topic;
      focusReason = `Ustalıq ${Math.round(lowMastery.mastery!.masteryScore)}%. Bir neçə sualla yuxarı qalxır.`;
    }
  }

  if (!focusTopic) {
    const unseen = publishedTopics.find((topic) => {
      const mastery = masteryByTopic.get(topic.id);
      return !mastery || (mastery.lessonCompleted !== 1 && mastery.questionsAttempted === 0);
    });
    if (unseen) {
      focusTopic = unseen;
      focusReason = 'Bu mövzu hələ açılmayıb. İlk addım buradadır.';
    }
  }

  const focus: TodayFocusDto | null =
    focusTopic && zone !== 'overload'
      ? {
          topicId: focusTopic.id,
          topicTitleAz: focusTopic.titleAz,
          subjectId: focusTopic.subjectId as SubjectId,
          questionCount: focusQuestionCount,
          estimatedMinutes: focusQuestionCount * 2,
          reason: focusReason,
          gapPoints:
            predictedScore !== null
              ? Math.max(0, Math.round(user.targetScore - predictedScore))
              : null,
        }
      : null;

  // Build 1..3 prioritized recommendations from real user state
  const recommendations: TodayRecommendationDto[] = [];  const recommendedTopicIds = new Set<string>();

  if (zone === 'overload') {
    recommendations.push({
      kind: 'rest',
      title: 'Bu gün kifayət qədər çalışdın',
      subtitle: 'Dincəlmək də hazırlığın bir hissəsidir',
      subjectId: null,
      topicId: null,
      estimatedMinutes: 0,
    });
  }

  if (!hasDiagnostic && recommendations.length < 3) {
    const diagSubject = SUBJECT_IDS[0];
    recommendations.push({
      kind: 'diagnostic',
      title: `${SUBJECT_META[diagSubject].nameAz} diaqnostikası`,
      subtitle: 'Səviyyəni müəyyən et · 5 dəq',
      subjectId: diagSubject,
      topicId: null,
      estimatedMinutes: 5,
    });
  }

  // Due spaced-repetition reviews or weak topics (< 60 mastery)
  const reviewCandidates = masteryRows
    .filter(
      (m) =>
        m.isPublished === 1 &&
        ((m.nextReviewAt !== null && m.nextReviewAt <= nowIso) || m.masteryScore < 60)
    )
    .sort((a, b) => {
      const aDue = a.nextReviewAt !== null && a.nextReviewAt <= nowIso ? 0 : 1;
      const bDue = b.nextReviewAt !== null && b.nextReviewAt <= nowIso ? 0 : 1;
      if (aDue !== bDue) return aDue - bDue;
      return a.masteryScore - b.masteryScore;
    });

  for (const candidate of reviewCandidates) {
    if (recommendations.length >= 3) break;
    if (recommendedTopicIds.has(candidate.topicId)) continue;
    recommendedTopicIds.add(candidate.topicId);
    recommendations.push({
      kind: 'review',
      title: candidate.titleAz,
      subtitle: 'Təkrar sessiyası · 5 dəq',
      subjectId: candidate.subjectId as SubjectId,
      topicId: candidate.topicId,
      estimatedMinutes: 5,
    });
  }

  // Next uncompleted lesson in roadmap order for the weakest subject
  if (recommendations.length < 3) {
    const subjectsByWeakness = [...subjects].sort((a, b) => {
      if (a.readinessPct === null && b.readinessPct === null) return 0;
      if (a.readinessPct === null) return 1;
      if (b.readinessPct === null) return -1;
      return a.readinessPct - b.readinessPct;
    });

    for (const subj of subjectsByWeakness) {
      if (recommendations.length >= 3) break;
      const subjectTopics = topicsBySubject.get(subj.subjectId) ?? [];
      const nextTopic = subjectTopics.find((t) => {
        if (recommendedTopicIds.has(t.id)) return false;
        const m = masteryByTopic.get(t.id);
        return !m || m.lessonCompleted !== 1;
      });

      if (nextTopic) {
        recommendedTopicIds.add(nextTopic.id);
        recommendations.push({
          kind: 'lesson',
          title: nextTopic.titleAz,
          subtitle: `Mikro-dərs · ${nextTopic.estimatedMinutes} dəq`,
          subjectId: nextTopic.subjectId as SubjectId,
          topicId: nextTopic.id,
          estimatedMinutes: nextTopic.estimatedMinutes,
        });
        break;
      }
    }
  }

  // Remaining diagnostic subjects if slots remain
  if (recommendations.length < 3) {
    for (const sid of SUBJECT_IDS) {
      if (recommendations.length >= 3) break;
      const alreadyDiag = recommendations.some(
        (r) => r.kind === 'diagnostic' && r.subjectId === sid
      );
      const profile = profileMap.get(sid);
      if (!alreadyDiag && !profile?.diagnosticCompleted) {
        recommendations.push({
          kind: 'diagnostic',
          title: `${SUBJECT_META[sid].nameAz} diaqnostikası`,
          subtitle: 'Səviyyəni müəyyən et · 5 dəq',
          subjectId: sid,
          topicId: null,
          estimatedMinutes: 5,
        });
      }
    }
  }

  // Fallback gentle practice/exam recommendation if fewer than 3 items
  if (recommendations.length < 3 && zone !== 'overload') {
    recommendations.push({
      kind: 'practice',
      title: 'Gündəlik qarışıq məşq',
      subtitle: '3 fəndən seçilmiş suallar · 10 dəq',
      subjectId: null,
      topicId: null,
      estimatedMinutes: 10,
    });
  }

  if (recommendations.length < 3 && zone !== 'overload') {
    recommendations.push({
      kind: 'exam',
      title: 'Buraxılış sınaq imtahanı',
      subtitle: 'Bilgini imtahan şəraitində yoxla · 30 dəq',
      subjectId: null,
      topicId: null,
      estimatedMinutes: 30,
    });
  }

  const firstName = user.fullName.trim().split(/\s+/)[0] || user.fullName.trim();
  const activeStreakDays =
    user.lastActiveDate === todayBaku || user.lastActiveDate === yesterdayBaku
      ? user.streakDays
      : 0;

  const overview: TodayOverviewDto = {
    date: todayBaku,
    firstName,
    streakDays: activeStreakDays,
    daysUntilExam: computeDaysUntilExam(c.env.EXAM_DATE, todayBaku),
    today,
    dailyGoalMinutes,
    zone,
    balance: {
      last7AvgMinutes,
      recommendedMinMinutes,
      recommendedMaxMinutes,
    },
    hasDiagnostic,
    predictedScore,
    targetScore: user.targetScore,
    subjects,
    recommendations: recommendations.slice(0, 3),
    week,
    focus,
    scorePath,
  };

  return c.json(overview, 200);
});

dashboardRoutes.get('/summary', requireAuth, async (c) => {
  const db = createDb(c.env.DB);
  const userId = c.get('userId');
  const todayBaku = getBakuDateString(0);

  const user = await db
    .select()
    .from(schema.users)
    .where(eq(schema.users.id, userId))
    .get();

  if (!user) {
    throw new AppError(404, 'USER_NOT_FOUND', 'İstifadəçi tapılmadı');
  }

  const [subjectProfiles, masteryRows, todayActivity] = await Promise.all([
    getSubjectProfilesForUser(db, userId),
    db
      .select({
        topicId: schema.topics.id,
        titleAz: schema.topics.titleAz,
        subjectId: schema.topics.subjectId,
        masteryScore: schema.userTopicMastery.masteryScore,
        questionsAttempted: schema.userTopicMastery.questionsAttempted,
        questionsCorrect: schema.userTopicMastery.questionsCorrect,
      })
      .from(schema.userTopicMastery)
      .innerJoin(schema.topics, eq(schema.userTopicMastery.topicId, schema.topics.id))
      .where(eq(schema.userTopicMastery.userId, userId))
      .orderBy(asc(schema.userTopicMastery.masteryScore))
      .all(),
    db
      .select()
      .from(schema.dailyActivity)
      .where(
        and(
          eq(schema.dailyActivity.userId, userId),
          eq(schema.dailyActivity.activityDate, todayBaku)
        )
      )
      .get(),
  ]);

  const profileMap = new Map(subjectProfiles.map((p) => [p.subjectId, p]));
  const masteryBySubject = new Map<SubjectId, number[]>();

  for (const row of masteryRows) {
    const sid = row.subjectId as SubjectId;
    const list = masteryBySubject.get(sid);
    if (list) {
      list.push(row.masteryScore);
    } else {
      masteryBySubject.set(sid, [row.masteryScore]);
    }
  }

  const buraxilisInputs: BuraxilisSubjectResult[] = SUBJECT_IDS.map((subjectId) => {
    const scores = masteryBySubject.get(subjectId);
    if (scores && scores.length > 0) {
      const avg = scores.reduce((sum, val) => sum + val, 0) / scores.length;
      return { subjectId, earnedPoints: avg, maxPoints: 100 };
    }
    const profile = profileMap.get(subjectId);
    return {
      subjectId,
      earnedPoints: profile?.diagnosticScorePct ?? 0,
      maxPoints: 100,
    };
  });

  const { totalScore, subjectScores } = calculateBuraxilisScore(buraxilisInputs);

  const weakTopics: WeakTopicRadarItem[] = masteryRows
    .filter((row) => row.masteryScore < 60)
    .slice(0, 10)
    .map((row) => ({
      topicId: row.topicId,
      titleAz: row.titleAz,
      subjectId: row.subjectId as SubjectId,
      masteryScore: row.masteryScore,
      questionsAttempted: row.questionsAttempted,
      questionsCorrect: row.questionsCorrect,
    }));

  const summary: DashboardSummaryDto = {
    studentUid: user.studentUid,
    fullName: user.fullName,
    grade: user.grade as Grade,
    examGroup: user.examGroup as ExamGroup,
    targetScore: user.targetScore,
    streakDays: user.streakDays,
    totalXp: user.totalXp,
    predictedBuraxilisScore: totalScore,
    subjectScores,
    todayStudyMinutes: todayActivity?.studyMinutes ?? 0,
    todayQuestionsSolved: todayActivity?.questionsSolved ?? 0,
    weakTopics,
    subjectProfiles,
  };

  return c.json(summary, 200);
});
