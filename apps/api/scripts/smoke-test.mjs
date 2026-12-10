import assert from 'node:assert/strict';
import crypto from 'node:crypto';

const API_URL = (process.env.API_URL || 'http://127.0.0.1:8799').replace(/\/+$/, '');
const runId = crypto.randomUUID().slice(0, 8);

let passed = 0;

async function request(path, options = {}) {
  const headers = {
    ...(options.body ? { 'Content-Type': 'application/json' } : {}),
    ...(options.token ? { Authorization: `Bearer ${options.token}` } : {}),
    ...(options.headers || {}),
  };

  const res = await fetch(`${API_URL}${path}`, {
    method: options.method || 'GET',
    headers,
    body: options.body ? JSON.stringify(options.body) : undefined,
  });

  const text = await res.text();
  let json = null;
  try {
    json = text ? JSON.parse(text) : null;
  } catch {
    json = text;
  }

  return { status: res.status, data: json, headers: res.headers };
}

async function step(name, fn) {
  process.stdout.write(`• ${name} ... `);
  try {
    await fn();
    passed += 1;
    console.log('OK');
  } catch (err) {
    console.log('FAIL');
    console.error(`\n[FAILED] ${name}:`, err);
    process.exit(1);
  }
}

function assertDayActivityShape(day) {
  assert.equal(typeof day.date, 'string');
  assert.match(day.date, /^\d{4}-\d{2}-\d{2}$/);
  assert.equal(typeof day.studyMinutes, 'number');
  assert.equal(typeof day.questionsSolved, 'number');
  assert.equal(typeof day.correctAnswers, 'number');
  assert.equal(typeof day.lessonsCompleted, 'number');
  assert.equal(typeof day.xpEarned, 'number');
}

function assertTotalsShape(totals) {
  assert.equal(typeof totals.studyMinutes, 'number');
  assert.equal(typeof totals.questionsSolved, 'number');
  assert.equal(typeof totals.correctAnswers, 'number');
  assert.equal(typeof totals.lessonsCompleted, 'number');
  assert.equal(typeof totals.xpEarned, 'number');
  assert.equal(typeof totals.activeDays, 'number');
  assert.ok(totals.accuracyPct === null || typeof totals.accuracyPct === 'number');
}

async function main() {
  console.log(`\nBilikLab API Smoke Test -> ${API_URL} (runId=${runId})\n`);

  // 1. Health
  await step('1. GET /health', async () => {
    const res = await request('/health');
    assert.equal(res.status, 200);
    assert.equal(res.data?.ok, true);
    assert.equal(res.data?.db, 'connected');
  });

  // 2. Curriculum (subjects, roadmap, cards, questions + /check auth gate)
  await step('2. Curriculum subjects, roadmap, cards, questions & unauth /check 401', async () => {
    const subjects = await request('/api/v1/curriculum/subjects');
    assert.equal(subjects.status, 200);
    assert.equal(Array.isArray(subjects.data), true);
    assert.equal(subjects.data.length, 3);

    const roadmap = await request('/api/v1/curriculum/subjects/math/roadmap');
    assert.equal(roadmap.status, 200);
    assert.ok(roadmap.data.length >= 2);

    const mathCards = await request('/api/v1/curriculum/topics/math_quadratic/cards');
    assert.equal(mathCards.status, 200);
    assert.ok(mathCards.data.length >= 5);

    const azCards = await request('/api/v1/curriculum/topics/az_phonetics/cards');
    assert.equal(azCards.status, 200);
    assert.ok(azCards.data.length >= 4);

    const enCards = await request('/api/v1/curriculum/topics/en_tenses/cards');
    assert.equal(enCards.status, 200);
    assert.ok(enCards.data.length >= 4);

    const questions = await request('/api/v1/curriculum/topics/math_quadratic/questions');
    assert.equal(questions.status, 200);
    assert.ok(questions.data.length >= 2);
    assert.equal('correctAnswer' in questions.data[0], false);

    // Unauthenticated /check must be rejected with 401
    const unauthCheck = await request('/api/v1/curriculum/questions/q_math_001/check', {
      method: 'POST',
      body: { answer: 'B' },
    });
    assert.equal(unauthCheck.status, 401);
  });

  // 2b. WhatsApp webhook rejects unsigned / invalidly signed POST
  await step('2b. WhatsApp webhook rejects unsigned POST', async () => {
    const unsignedRes = await request('/api/v1/parent/webhooks/whatsapp', {
      method: 'POST',
      body: {
        fromPhoneE164: '+994509998877',
        waId: 'wa_attacker_1',
        text: 'TESDIQ BL-48291',
      },
    });
    assert.ok(unsignedRes.status === 401 || unsignedRes.status === 503);

    const badSigRes = await request('/api/v1/parent/webhooks/whatsapp', {
      method: 'POST',
      headers: {
        'X-Hub-Signature-256': 'sha256=' + '0'.repeat(64),
      },
      body: {
        fromPhoneE164: '+994509998877',
        waId: 'wa_attacker_2',
        text: 'TESDIQ BL-48291',
      },
    });
    assert.ok(badSigRes.status === 401 || badSigRes.status === 503);
  });

  // 3. University Majors Matcher
  await step('3. GET /api/v1/majors?examGroup=1', async () => {
    const res = await request('/api/v1/majors?examGroup=1');
    assert.equal(res.status, 200);
    assert.ok(Array.isArray(res.data) && res.data.length >= 4);
    assert.ok(res.data.every((m) => m.examGroup === 1));

    const filtered = await request('/api/v1/majors?examGroup=1&subGroup=RI&maxScore=650');
    assert.equal(filtered.status, 200);
    assert.ok(filtered.data.length >= 2);
    assert.ok(filtered.data.every((m) => m.subGroup === 'RI' && m.lastYearMinScore <= 650));
  });

  // 4. Parent Portal (GET + PATCH)
  await step('4. Parent portal GET & PATCH settings', async () => {
    const portalGet = await request('/api/v1/parent/portal/demo-parent-token-48291');
    assert.equal(portalGet.status, 200);
    assert.equal(portalGet.data?.studentUid, 'BL-48291');

    const portalPatch = await request('/api/v1/parent/portal/demo-parent-token-48291/settings', {
      method: 'PATCH',
      body: { reportFrequency: 'every_3_days', notifyInactivityDays: 2 },
    });
    assert.equal(portalPatch.status, 200);
    assert.equal(portalPatch.data?.reportFrequency, 'every_3_days');
    assert.equal(portalPatch.data?.notifyInactivityDays, 2);

    // Restore original settings for idempotency
    const restore = await request('/api/v1/parent/portal/demo-parent-token-48291/settings', {
      method: 'PATCH',
      body: { reportFrequency: 'weekly', notifyInactivityDays: 3 },
    });
    assert.equal(restore.status, 200);
  });

  // 5. Demo Student Login (Aysel) + /dashboard/summary + /dashboard/today + /activity/history
  let ayselToken = '';
  await step('5. Login as aysel@biliklab.az + /auth/me + /dashboard/summary + /dashboard/today + /activity/history', async () => {
    const login = await request('/api/v1/auth/login', {
      method: 'POST',
      body: {
        identifier: 'aysel@biliklab.az',
        password: 'BilikLab2026!',
        platform: 'web',
      },
    });
    assert.equal(login.status, 200);
    assert.equal(login.data?.user?.studentUid, 'BL-48291');
    ayselToken = login.data?.tokens?.accessToken;
    assert.ok(ayselToken);

    const me = await request('/api/v1/auth/me', { token: ayselToken });
    assert.equal(me.status, 200);
    assert.equal(me.data?.email, 'aysel@biliklab.az');

    // Authenticated /check on free question works
    const checkFree = await request('/api/v1/curriculum/questions/q_math_001/check', {
      method: 'POST',
      token: ayselToken,
      body: { answer: 'B' },
    });
    assert.equal(checkFree.status, 200);
    assert.equal(checkFree.data?.isCorrect, true);

    // Diaqnostika sualı Pro imtahanında olsa belə pulsuz istifadəçi üçün yoxlanılır (lib/question-access.ts)
    const checkDiagInPro = await request('/api/v1/curriculum/questions/q_diag_math_2a/check', {
      method: 'POST',
      token: ayselToken,
      body: { answer: 'B' },
    });
    assert.equal(checkDiagInPro.status, 200);

    // Pulsuz istifadəçinin məşq sessiyasındakı HƏR sual yoxlanıla bilməlidir (403 olmamalı)
    const freeSession = await request('/api/v1/practice/session?mode=daily&subjectId=all&limit=20', { token: ayselToken });
    assert.equal(freeSession.status, 200);
    for (const q of freeSession.data?.questions ?? []) {
      const r = await request(`/api/v1/curriculum/questions/${q.id}/check`, {
        method: 'POST',
        token: ayselToken,
        body: { answer: 'A' },
      });
      assert.notEqual(r.status, 403, `practice served un-checkable question ${q.id}`);
    }

    const summary = await request('/api/v1/dashboard/summary', { token: ayselToken });
    assert.equal(summary.status, 200);
    assert.equal(summary.data?.studentUid, 'BL-48291');

    const today = await request('/api/v1/dashboard/today', { token: ayselToken });
    assert.equal(today.status, 200);
    assert.equal(today.data?.firstName, 'Aysel');
    assert.equal(today.data?.dailyGoalMinutes, 30);
    assert.equal(today.data?.balance?.recommendedMinMinutes, 20);
    assert.equal(today.data?.balance?.recommendedMaxMinutes, 60);
    assert.ok(['rest', 'light', 'balanced', 'intense', 'overload'].includes(today.data?.zone));
    assert.equal(today.data?.subjects?.length, 3);
    assert.equal(typeof today.data?.predictedScore, 'number');
    assert.ok(today.data.predictedScore > 0 && today.data.predictedScore < 300);
    assert.equal(today.data?.week?.length, 7);
    today.data.week.forEach(assertDayActivityShape);
    assertDayActivityShape(today.data.today);
    assert.ok(Array.isArray(today.data?.recommendations));
    assert.ok(today.data.recommendations.length >= 1 && today.data.recommendations.length <= 3);

    for (const [range, expectedLen] of [['week', 7], ['month', 30], ['year', 12]]) {
      const hist = await request(`/api/v1/activity/history?range=${range}`, { token: ayselToken });
      assert.equal(hist.status, 200);
      assert.equal(hist.data?.range, range);
      assert.equal(hist.data?.buckets?.length, expectedLen);
      for (const b of hist.data.buckets) {
        assertDayActivityShape(b);
        assert.equal(typeof b.label, 'string');
        assert.ok(b.label.length > 0);
      }
      assertTotalsShape(hist.data.totals);
      assertTotalsShape(hist.data.previousTotals);
    }

    // Verify student cannot access admin routes
    const forbiddenAdmin = await request('/api/v1/admin/overview', { token: ayselToken });
    assert.equal(forbiddenAdmin.status, 403);
    assert.equal(forbiddenAdmin.data?.error?.code, 'ADMIN_REQUIRED');
  });

  // 6. Admin Login + Admin Overview + Create Question (optional, from env)
  const adminEmail = process.env.ADMIN_EMAIL?.trim();
  const adminPassword = process.env.ADMIN_PASSWORD;
  if (adminEmail && adminPassword) {
    await step('6. Admin login + /admin/overview + /admin/questions', async () => {
      const login = await request('/api/v1/auth/login', {
        method: 'POST',
        body: {
          identifier: adminEmail,
          password: adminPassword,
          platform: 'web',
        },
      });
      assert.equal(login.status, 200);
      assert.equal(login.data?.user?.role, 'admin');
      const adminToken = login.data?.tokens?.accessToken;
      assert.ok(adminToken);

      const overview = await request('/api/v1/admin/overview', { token: adminToken });
      assert.equal(overview.status, 200);
      assert.ok(overview.data?.totalUsers >= 2);
      assert.ok(overview.data?.totalTopics >= 14);
      assert.ok(overview.data?.totalQuestions >= 30);
      assert.ok(overview.data?.totalExams >= 2);
      assert.ok(Array.isArray(overview.data?.recentUsers));

      const listQ = await request('/api/v1/admin/questions', { token: adminToken });
      assert.equal(listQ.status, 200);
      assert.ok(Array.isArray(listQ.data) && listQ.data.length > 0);

      const createdQ = await request('/api/v1/admin/questions', {
        method: 'POST',
        token: adminToken,
        body: {
          subjectId: 'math',
          topicId: 'math_quadratic',
          grade: 11,
          examStage: 'buraxilis',
          questionType: 'mcq',
          difficulty: 2,
          isDiagnostic: false,
          promptMarkdown: `[Smoke ${runId}] $x^2 - 9 = 0$ tənliyinin müsbət kökünü tapın.`,
          options: [
            { key: 'A', text: '1' },
            { key: 'B', text: '3' },
            { key: 'C', text: '9' },
          ],
          correctAnswer: { key: 'B' },
          solutionSteps: ['x^2 = 9 => x = 3 və ya x = -3.', 'Müsbət kök 3-dür.'],
          dimPoints: 1,
        },
      });
      assert.equal(createdQ.status, 201);
      assert.equal(createdQ.data?.created, true);
      assert.ok(String(createdQ.data?.id).startsWith('q_cms_'));
    });
  } else {
    console.log('• 6. Admin checks ... SKIPPED (ADMIN_EMAIL / ADMIN_PASSWORD not set)');
  }

  // 7. Register fresh student + verify clean null /dashboard/today & /activity/history + Diagnostic flow
  let studentToken = '';
  await step('7. Fresh student /dashboard/today (null predictedScore, diagnostic rec) + Diagnostic flow', async () => {
    const reg = await request('/api/v1/auth/register', {
      method: 'POST',
      body: {
        fullName: `Smoke Şagird ${runId}`,
        email: `smoke_${runId}@biliklab.az`,
        password: 'Password123!',
        grade: 11,
        examGroup: 1,
        subGroup: 'RI',
        targetScore: 260,
      },
    });
    assert.equal(reg.status, 201);
    studentToken = reg.data?.tokens?.accessToken;
    assert.ok(studentToken);

    const freshToday = await request('/api/v1/dashboard/today', { token: studentToken });
    assert.equal(freshToday.status, 200);
    assert.equal(freshToday.data?.predictedScore, null);
    assert.equal(freshToday.data?.hasDiagnostic, false);
    assert.equal(freshToday.data?.zone, 'rest');
    assert.equal(freshToday.data?.subjects?.length, 3);
    assert.ok(freshToday.data.subjects.every((s) => s.readinessPct === null));
    assert.ok(freshToday.data.recommendations.some((r) => r.kind === 'diagnostic'));

    for (const range of ['week', 'month', 'year']) {
      const freshHist = await request(`/api/v1/activity/history?range=${range}`, { token: studentToken });
      assert.equal(freshHist.status, 200);
      assert.equal(freshHist.data?.totals?.accuracyPct, null);
      assert.equal(freshHist.data?.totals?.activeDays, 0);
    }

    const start = await request('/api/v1/diagnostic/start', {
      method: 'POST',
      token: studentToken,
      body: { subjectId: 'math' },
    });
    assert.equal(start.status, 200);
    const attemptId = start.data?.attemptId;
    assert.ok(attemptId);

    let currentQ = start.data?.question;
    let guard = 0;
    while (currentQ && guard < 10) {
      guard += 1;
      const sampleAnswer =
        currentQ.questionType === 'open_numeric' ? 29 : 'B';
      const ans = await request(`/api/v1/diagnostic/${attemptId}/answer`, {
        method: 'POST',
        token: studentToken,
        body: {
          questionId: currentQ.id,
          answer: sampleAnswer,
          timeSpentSeconds: 15,
        },
      });
      assert.equal(ans.status, 200);
      if (ans.data?.isCompleteReady || !ans.data?.nextQuestion) {
        currentQ = null;
      } else {
        currentQ = ans.data.nextQuestion;
      }
    }

    const complete = await request(`/api/v1/diagnostic/${attemptId}/complete`, {
      method: 'POST',
      token: studentToken,
    });
    assert.equal(complete.status, 200);
    assert.ok(['foundation', 'standard', 'advanced'].includes(complete.data?.placementLevel));

    const onboardingUpdate = await request('/api/v1/auth/onboarding', {
      method: 'PATCH',
      token: studentToken,
      body: { fullName: `Yenilənmiş Şagird ${runId}` },
    });
    assert.equal(onboardingUpdate.status, 200);
    assert.equal(onboardingUpdate.data?.fullName, `Yenilənmiş Şagird ${runId}`);
  });

  // 7b. Curriculum topic complete (no XP farming on repeat) + roadmap mastery enrichment
  await step('7b. POST /curriculum/topics/:id/complete (XP once) & enriched roadmap', async () => {
    const complete1 = await request('/api/v1/curriculum/topics/math_quadratic/complete', {
      method: 'POST',
      token: studentToken,
    });
    assert.equal(complete1.status, 200);
    assert.equal(complete1.data?.topicId, 'math_quadratic');
    assert.equal(complete1.data?.lessonCompleted, true);
    assert.ok(complete1.data?.masteryScore >= 45);
    assert.equal(complete1.data?.xpEarned, 20);
    assert.ok(complete1.data?.streakDays >= 1);

    const complete2 = await request('/api/v1/curriculum/topics/math_quadratic/complete', {
      method: 'POST',
      token: studentToken,
    });
    assert.equal(complete2.status, 200);
    assert.equal(complete2.data?.xpEarned, 0);

    const roadmap = await request('/api/v1/curriculum/subjects/math/roadmap', {
      token: studentToken,
    });
    assert.equal(roadmap.status, 200);
    const allTopics = roadmap.data.flatMap((u) => u.topics);
    const quad = allTopics.find((t) => t.id === 'math_quadratic');
    assert.ok(quad);
    assert.equal(quad.lessonCompleted, true);
    assert.ok(quad.masteryScore >= 45);
  });

  // 7c. Practice Session Engine (daily balanced, weak, topic)
  await step('7c. GET /api/v1/practice/session (daily, weak, topic)', async () => {
    const daily = await request('/api/v1/practice/session?mode=daily&subjectId=all&limit=9', {
      token: studentToken,
    });
    assert.equal(daily.status, 200);
    assert.equal(daily.data?.mode, 'daily');
    assert.equal(daily.data?.subjectFilter, 'all');
    assert.ok(Array.isArray(daily.data?.questions) && daily.data.questions.length > 0);
    assert.ok(daily.data.questions.every((q) => q.questionType === 'mcq'));
    assert.ok(daily.data.questions.every((q) => typeof q.topicTitleAz === 'string' && q.topicTitleAz.length > 0));
    assert.ok(daily.data.questions.every((q) => !('correctAnswer' in q)));
    const subjectsPresent = new Set(daily.data.questions.map((q) => q.subjectId));
    assert.ok(subjectsPresent.has('math'));
    assert.ok(subjectsPresent.has('az_lang'));
    assert.ok(subjectsPresent.has('english'));

    const weak = await request('/api/v1/practice/session?mode=weak&limit=5', {
      token: studentToken,
    });
    assert.equal(weak.status, 200);
    assert.equal(weak.data?.mode, 'weak');
    assert.ok(Array.isArray(weak.data?.questions) && weak.data.questions.length > 0);

    const topicSession = await request('/api/v1/practice/session?mode=topic&topicId=math_quadratic&includeOpen=1');
    assert.equal(topicSession.status, 200);
    assert.equal(topicSession.data?.mode, 'topic');
    assert.ok(topicSession.data.questions.every((q) => q.topicId === 'math_quadratic'));

    const missingTopic = await request('/api/v1/practice/session?mode=topic');
    assert.equal(missingTopic.status, 400);
    assert.equal(missingTopic.data?.error?.code, 'TOPIC_ID_REQUIRED');
  });

  // 8. Practice attempt submit (SM-2)
  await step('8. POST /api/v1/practice/attempts/submit (SM-2)', async () => {
    const res = await request('/api/v1/practice/attempts/submit', {
      method: 'POST',
      token: studentToken,
      body: {
        mode: 'topic_practice',
        durationSeconds: 120,
        answers: [
          { questionId: 'q_math_001', answer: 'B', timeSpentSeconds: 30 },
          { questionId: 'q_math_002', answer: -3, timeSpentSeconds: 40 },
          {
            questionId: 'q_az_003',
            answer: { pairs: { '1': 'c', '2': 'a', '3': 'b' } },
            timeSpentSeconds: 50,
          },
        ],
      },
    });
    assert.equal(res.status, 200);
    assert.equal(res.data?.correctCount, 3);
    assert.equal(res.data?.accuracyPct, 100);
  });

  // 9. Exams: list -> Pro 403 -> Free start & submit -> duplicate submit 409 ALREADY_SUBMITTED
  await step('9. Exams list + Pro 403 + Free start & submit + 409 ALREADY_SUBMITTED', async () => {
    const exams = await request('/api/v1/exams');
    assert.equal(exams.status, 200);
    assert.ok(exams.data.some((e) => e.id === 'exam_buraxilis_11_free'));
    assert.ok(exams.data.some((e) => e.id === 'exam_buraxilis_11_pro'));

    const proBlocked = await request('/api/v1/exams/exam_buraxilis_11_pro/start', {
      method: 'POST',
      token: studentToken,
    });
    assert.equal(proBlocked.status, 403);
    assert.equal(proBlocked.data?.error?.code, 'PRO_REQUIRED');

    const freeStart = await request('/api/v1/exams/exam_buraxilis_11_free/start', {
      method: 'POST',
      token: studentToken,
    });
    assert.equal(freeStart.status, 200);
    const examAttemptId = freeStart.data?.attemptId;
    assert.ok(examAttemptId);
    assert.equal(freeStart.data?.questions?.length, 15);

    const submitPayload = {
      durationSeconds: 600,
      answers: [
        { questionId: 'q_math_001', answer: 'B', timeSpentSeconds: 45 },
        { questionId: 'q_math_002', answer: -3, timeSpentSeconds: 60 },
        { questionId: 'q_az_001', answer: 'B', timeSpentSeconds: 30 },
        { questionId: 'q_en_001', answer: 'B', timeSpentSeconds: 30 },
      ],
    };

    const freeSubmit = await request(`/api/v1/exams/attempts/${examAttemptId}/submit`, {
      method: 'POST',
      token: studentToken,
      body: submitPayload,
    });
    assert.equal(freeSubmit.status, 200);
    assert.equal(typeof freeSubmit.data?.dimScoreTotal, 'number');
    assert.ok(freeSubmit.data.dimScoreTotal > 0 && freeSubmit.data.dimScoreTotal <= 300);

    const dupSubmit = await request(`/api/v1/exams/attempts/${examAttemptId}/submit`, {
      method: 'POST',
      token: studentToken,
      body: submitPayload,
    });
    assert.equal(dupSubmit.status, 409);
    assert.equal(dupSubmit.data?.error?.code, 'ALREADY_SUBMITTED');
  });

  // 10. AI Tutor: hygiene (no modelUsed/wasCached), fallback not cached & doesn't consume quota
  await step('10. AI Tutor hygiene & fallback does not cache or consume quota', async () => {
    const promptBody = {
      questionId: 'q_math_001',
      interactionType: 'hint',
      userPrompt: `Smoke hint ${runId}: Vieta teoremini necə tətbiq edim?`,
    };

    const hit1 = await request('/api/v1/ai/tutor', {
      method: 'POST',
      token: studentToken,
      body: promptBody,
    });
    assert.equal(hit1.status, 200);
    assert.equal(typeof hit1.data?.response, 'string');
    assert.equal('modelUsed' in hit1.data, false);
    assert.equal('wasCached' in hit1.data, false);

    const hit2 = await request('/api/v1/ai/tutor', {
      method: 'POST',
      token: studentToken,
      body: promptBody,
    });
    assert.equal(hit2.status, 200);
    assert.equal('modelUsed' in hit2.data, false);
    assert.equal('wasCached' in hit2.data, false);
    // In local dev without AI provider keys, fallback never consumes quota
    assert.equal(hit2.data?.quota?.textUsed, 0);

    const history = await request('/api/v1/ai/history', { token: studentToken });
    assert.equal(history.status, 200);
    assert.ok(Array.isArray(history.data) && history.data.length === 2);
    assert.equal(history.data[0]?.userPrompt, promptBody.userPrompt);
    assert.equal('modelUsed' in history.data[0], false);
  });

  // 11. Billing & Promo Redeem -> Double-redeem 409 -> Pro Exam Unlock
  await step('11. Billing status + Promo OFISBETA + double-redeem 409 + Pro exam unlocks 200', async () => {
    const before = await request('/api/v1/billing/status', { token: studentToken });
    assert.equal(before.status, 200);
    assert.equal(before.data?.isPro, false);
    assert.equal(before.data?.plan, 'free');

    const badPromo = await request('/api/v1/billing/promo/redeem', {
      method: 'POST',
      token: studentToken,
      body: { code: 'BADCODE99' },
    });
    assert.equal(badPromo.status, 400);
    assert.equal(badPromo.data?.error?.code, 'INVALID_PROMO_CODE');

    const checkout = await request('/api/v1/billing/checkout', {
      method: 'POST',
      token: studentToken,
      body: { plan: 'pro_monthly', provider: 'web_card' },
    });
    assert.equal(checkout.status, 200);
    assert.equal(checkout.data?.priceQepik, 500);
    assert.equal(checkout.data?.currency, 'AZN');
    assert.equal(String(checkout.data?.noteAz).includes('OFISBETA'), false);

    const redeem = await request('/api/v1/billing/promo/redeem', {
      method: 'POST',
      token: studentToken,
      body: { code: 'ofisbeta' },
    });
    assert.equal(redeem.status, 200);
    assert.equal(redeem.data?.activated, true);
    assert.equal(redeem.data?.billing?.isPro, true);

    const doubleRedeem = await request('/api/v1/billing/promo/redeem', {
      method: 'POST',
      token: studentToken,
      body: { code: 'OFISBETA' },
    });
    assert.equal(doubleRedeem.status, 409);
    assert.equal(doubleRedeem.data?.error?.code, 'PROMO_ALREADY_REDEEMED');

    const after = await request('/api/v1/billing/status', { token: studentToken });
    assert.equal(after.status, 200);
    assert.equal(after.data?.isPro, true);
    assert.equal(after.data?.plan, 'pro_monthly');
    assert.equal(after.data?.provider, 'promo');

    const proUnlocked = await request('/api/v1/exams/exam_buraxilis_11_pro/start', {
      method: 'POST',
      token: studentToken,
    });
    assert.equal(proUnlocked.status, 200);
    assert.equal(proUnlocked.data?.questions?.length, 15);
  });

  // 11b. Parent OTP & PIN brute-force rate limit (5 failed -> 6th returns 429 TOO_MANY_ATTEMPTS)
  await step('11b. Parent OTP & PIN brute-force limit (429 TOO_MANY_ATTEMPTS)', async () => {
    // Init parent link for studentToken -> get devOtpPreview, verify properly, then brute-force PIN
    const init1 = await request('/api/v1/parent/init', {
      method: 'POST',
      token: studentToken,
      body: {
        parentName: 'Smoke Valideyn',
        parentPhoneE164: '+994501112233',
        verificationMethod: 'whatsapp_otp',
      },
    });
    assert.equal(init1.status, 200);
    const validOtp = init1.data?.devOtpPreview;
    assert.ok(validOtp);

    const verifyOk = await request('/api/v1/parent/verify-otp', {
      method: 'POST',
      token: studentToken,
      body: { otpCode: validOtp, parentPin: '4321' },
    });
    assert.equal(verifyOk.status, 200);
    assert.equal(verifyOk.data?.isLocked, true);

    // 5 failed PIN attempts -> 403, 6th -> 429 TOO_MANY_ATTEMPTS
    for (let i = 0; i < 5; i++) {
      const badPin = await request('/api/v1/parent/change-request', {
        method: 'POST',
        token: studentToken,
        body: { actionType: 'change_frequency', parentPin: '9999', newFrequency: 'every_3_days' },
      });
      assert.equal(badPin.status, 403);
    }
    const lockedPin = await request('/api/v1/parent/change-request', {
      method: 'POST',
      token: studentToken,
      body: { actionType: 'change_frequency', parentPin: '9999', newFrequency: 'every_3_days' },
    });
    assert.equal(lockedPin.status, 429);
    assert.equal(lockedPin.data?.error?.code, 'TOO_MANY_ATTEMPTS');

    // Fresh student to test OTP brute-force limit
    const reg2 = await request('/api/v1/auth/register', {
      method: 'POST',
      body: {
        fullName: `OTP Test ${runId}`,
        email: `otp_${runId}@biliklab.az`,
        password: 'Password123!',
      },
    });
    assert.equal(reg2.status, 201);
    const otpToken = reg2.data?.tokens?.accessToken;

    const init2 = await request('/api/v1/parent/init', {
      method: 'POST',
      token: otpToken,
      body: {
        parentName: 'OTP Valideyn',
        parentPhoneE164: '+994551112233',
        verificationMethod: 'whatsapp_otp',
      },
    });
    assert.equal(init2.status, 200);

    for (let i = 0; i < 5; i++) {
      const badOtp = await request('/api/v1/parent/verify-otp', {
        method: 'POST',
        token: otpToken,
        body: { otpCode: '000000', parentPin: '1234' },
      });
      assert.equal(badOtp.status, 400);
    }
    const lockedOtp = await request('/api/v1/parent/verify-otp', {
      method: 'POST',
      token: otpToken,
      body: { otpCode: '000000', parentPin: '1234' },
    });
    assert.equal(lockedOtp.status, 429);
    assert.equal(lockedOtp.data?.error?.code, 'TOO_MANY_ATTEMPTS');
  });

  // 12. Sync Bundle
  await step('12. GET /api/v1/sync/bundle', async () => {
    const res = await request('/api/v1/sync/bundle');
    assert.equal(res.status, 200);
    assert.equal(res.data?.subjects?.length, 3);
    assert.ok(res.data?.lessonCardsByTopic?.math_quadratic?.length >= 5);
    assert.ok(res.data?.lessonCardsByTopic?.az_phonetics?.length >= 4);
    assert.ok(res.data?.lessonCardsByTopic?.en_tenses?.length >= 4);
  });

  console.log(`\nALL ${passed} SMOKE TEST STEPS PASSED!\n`);
}

main().catch((err) => {
  console.error('Fatal smoke test error:', err);
  process.exit(1);
});
