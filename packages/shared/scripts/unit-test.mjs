import assert from 'node:assert/strict';
import { registerHooks } from 'node:module';
import {
  calculateBlokClosedNetCorrect,
  calculateBuraxilisScore,
  determinePlacementLevel,
  maskAzerbaijanPhone,
  updateTopicMasterySm2,
} from '../src/dim-scoring.ts';
import { AZ_PHONE_E164_REGEX, STUDENT_UID_REGEX } from '../src/constants.ts';
import { parseMathVisual } from '../src/math-visual.ts';
import { looksLikeSolveRequest, redactFinalAnswer } from '../src/tusi-guard.ts';
import { computeStudyBalanceZone, getStudyBalanceBounds } from '../src/activity.ts';

registerHooks({
  resolve(specifier, context, nextResolve) {
    if (
      specifier.startsWith('.') &&
      !specifier.endsWith('.ts') &&
      !specifier.endsWith('.js') &&
      !specifier.endsWith('.mjs')
    ) {
      return nextResolve(`${specifier}.ts`, context);
    }
    return nextResolve(specifier, context);
  },
});

const { activityHistoryQuerySchema, updateOnboardingSchema } = await import('../src/schemas.ts');

let passed = 0;
function test(name, fn) {
  fn();
  passed++;
  console.log(`  PASS: ${name}`);
}

console.log('Running @biliklab/shared unit tests...');

test('Buraxilis 300-point score calculation (no negative penalty)', () => {
  const res = calculateBuraxilisScore([
    { subjectId: 'math', earnedPoints: 20, maxPoints: 25 },
    { subjectId: 'az_lang', earnedPoints: 27, maxPoints: 30 },
    { subjectId: 'english', earnedPoints: 15, maxPoints: 30 },
  ]);
  assert.equal(res.subjectScores.math, 80);
  assert.equal(res.subjectScores.az_lang, 90);
  assert.equal(res.subjectScores.english, 50);
  assert.equal(res.totalScore, 220);
});

test('Buraxilis clamps overflow and handles zero maxPoints', () => {
  const res = calculateBuraxilisScore([
    { subjectId: 'math', earnedPoints: 120, maxPoints: 100 },
    { subjectId: 'az_lang', earnedPoints: 0, maxPoints: 0 },
  ]);
  assert.equal(res.subjectScores.math, 100);
  assert.equal(res.subjectScores.az_lang, 0);
  assert.equal(res.totalScore, 100);
});

test('Blok closed 4-wrong = 1-correct rule floors at 0', () => {
  assert.equal(calculateBlokClosedNetCorrect(10, 4), 9);
  assert.equal(calculateBlokClosedNetCorrect(10, 2), 9.5);
  assert.equal(calculateBlokClosedNetCorrect(1, 20), 0);
});

test('Adaptive diagnostic placement thresholds (0-45 / 46-75 / 76-100)', () => {
  assert.equal(determinePlacementLevel(0), 'foundation');
  assert.equal(determinePlacementLevel(45), 'foundation');
  assert.equal(determinePlacementLevel(46), 'standard');
  assert.equal(determinePlacementLevel(75), 'standard');
  assert.equal(determinePlacementLevel(76), 'advanced');
  assert.equal(determinePlacementLevel(100), 'advanced');
});

test('SM-2 Lite weakens interval on <60% and expands on >=85%', () => {
  const weak = updateTopicMasterySm2({
    currentMastery: 50,
    currentEaseFactor: 2.5,
    currentIntervalDays: 7,
    sessionAccuracyPct: 40,
  });
  assert.equal(weak.status, 'weak');
  assert.equal(weak.intervalDays, 2);
  assert.equal(weak.easeFactor, 2.3);

  const strong = updateTopicMasterySm2({
    currentMastery: 85,
    currentEaseFactor: 2.5,
    currentIntervalDays: 3,
    sessionAccuracyPct: 95,
  });
  assert.equal(strong.status, 'mastered');
  assert.equal(strong.intervalDays, 7);
  assert.equal(strong.easeFactor, 2.6);
});

test('Azerbaijan phone masking formats +994501234567 correctly', () => {
  assert.equal(maskAzerbaijanPhone('+994501234567'), '+994 50 *** ** 67');
});

test('AZ phone & Student UID regexes enforce strict formats', () => {
  assert.equal(AZ_PHONE_E164_REGEX.test('+994501234567'), true);
  assert.equal(AZ_PHONE_E164_REGEX.test('+994771234567'), true);
  assert.equal(AZ_PHONE_E164_REGEX.test('+12025550123'), false);
  assert.equal(AZ_PHONE_E164_REGEX.test('0501234567'), false);
  assert.equal(STUDENT_UID_REGEX.test('BL-48291'), true);
  assert.equal(STUDENT_UID_REGEX.test('BL-4829'), false);
});

test('updateOnboardingSchema validates optional fullName cleanly', () => {
  const withName = updateOnboardingSchema.parse({ fullName: '  Aysel Məmmədova  ', grade: 11 });
  assert.equal(withName.fullName, 'Aysel Məmmədova');
  assert.equal(withName.grade, 11);

  const withoutName = updateOnboardingSchema.parse({ targetScore: 260 });
  assert.equal(withoutName.fullName, undefined);
  assert.equal(withoutName.targetScore, 260);

  const tooShort = updateOnboardingSchema.safeParse({ fullName: 'A' });
  assert.equal(tooShort.success, false);
});

test('Study balance bounds and zones map accurately for 30-min default goal', () => {
  const bounds = getStudyBalanceBounds(30);
  assert.equal(bounds.recommendedMinMinutes, 20);
  assert.equal(bounds.recommendedMaxMinutes, 60);
  assert.equal(computeStudyBalanceZone(0, 20, 60), 'rest');
  assert.equal(computeStudyBalanceZone(15, 20, 60), 'light');
  assert.equal(computeStudyBalanceZone(20, 20, 60), 'balanced');
  assert.equal(computeStudyBalanceZone(60, 20, 60), 'balanced');
  assert.equal(computeStudyBalanceZone(75, 20, 60), 'intense');
  assert.equal(computeStudyBalanceZone(90, 20, 60), 'intense');
  assert.equal(computeStudyBalanceZone(91, 20, 60), 'overload');
});

test('activityHistoryQuerySchema defaults to week and rejects invalid ranges', () => {
  assert.equal(activityHistoryQuerySchema.parse({}).range, 'week');
  assert.equal(activityHistoryQuerySchema.parse({ range: 'month' }).range, 'month');
  assert.equal(activityHistoryQuerySchema.parse({ range: 'year' }).range, 'year');
  assert.equal(activityHistoryQuerySchema.safeParse({ range: 'decade' }).success, false);
});

test('Math visual parser: percent with base from question text', () => {
  const spec = parseMathVisual('250 manatlıq məhsula 20% endirim edildi. Yeni qiymət neçə manatdır?');
  assert.deepEqual(spec, { kind: 'percent', total: 250, percent: 20 });
});

test('Math visual parser: percent without base keeps total null', () => {
  const spec = parseMathVisual('Qiymət 20% artdı. Yeni qiymət necə dəyişdi?');
  assert.deepEqual(spec, { kind: 'percent', total: null, percent: 20 });
});

test('Math visual parser: linear equation with coefficient and constant', () => {
  assert.deepEqual(parseMathVisual('$3x + 2 = 17$ tənliyini həll edin.'), {
    kind: 'linear',
    a: 3,
    b: 2,
    c: 17,
  });
});

test('Math visual parser: linear equation without constant', () => {
  assert.deepEqual(parseMathVisual('2x = 8'), { kind: 'linear', a: 2, b: 0, c: 8 });
});

test('Math visual parser: negative coefficients and typographic minus', () => {
  assert.deepEqual(parseMathVisual('−x + 4 = 1'), { kind: 'linear', a: -1, b: 4, c: 1 });
  assert.deepEqual(parseMathVisual('3x − 5 = 10'), { kind: 'linear', a: 3, b: -5, c: 10 });
});

test('Math visual parser: quadratic expression with roots', () => {
  assert.deepEqual(parseMathVisual('$x^2 - 5x + 6 = 0$ tənliyini həll edin.'), {
    kind: 'quadratic',
    a: 1,
    b: -5,
    c: 6,
  });
});

test('Math visual parser: quadratic function with leading coefficient', () => {
  assert.deepEqual(parseMathVisual('f(x) = 2x² + 3x − 1 funksiyasının təpə nöqtəsini tapın.'), {
    kind: 'quadratic',
    a: 2,
    b: 3,
    c: -1,
  });
  assert.deepEqual(parseMathVisual('y = x²'), { kind: 'quadratic', a: 1, b: 0, c: 0 });
});

test('Math visual parser: quadratic with non-zero right side is skipped', () => {
  assert.equal(parseMathVisual('3x² = 12'), null);
});

test('Math visual parser: quadratic is not treated as linear', () => {
  assert.equal(parseMathVisual('x^2 - 5x - 6 < 0'), null);
});

test('Math visual parser: symbolic coefficients are not graphed', () => {
  assert.equal(parseMathVisual('x² + bx + 12 = 0 tənliyinin bir kökü 3-dür. b əmsalını tapın.'), null);
  assert.equal(parseMathVisual('$2x^2 - 5x + k = 0$ tənliyinin köklərindən biri $3$ olarsa.'), null);
});

test('Math visual parser: log, trig and exponential equations are skipped', () => {
  assert.equal(parseMathVisual('log₃(2x − 5) = 2 tənliyinin kökünü tapın.'), null);
  assert.equal(parseMathVisual('2 · sin²x + 3 · cos x = 0 tənliyinin kökünü tapın.'), null);
  assert.equal(parseMathVisual('4^x − 6 · 2^x + 8 = 0 tənliyinin köklərinin cəmini tapın.'), null);
});

test('Math visual parser: unrelated text returns null', () => {
  assert.equal(parseMathVisual('Ahəng qanunu nədir?'), null);
});

test('Tusi guard: solve requests are detected', () => {
  assert.equal(looksLikeSolveRequest('3(x - 2) - 2(x + 1) = 5 tənliyini necə həll edim?'), true);
  assert.equal(looksLikeSolveRequest('2x + 7 = 21 tənliyinin kökünü tap'), true);
  assert.equal(looksLikeSolveRequest('Faiz nədir, sadə dildə izah et.'), false);
  assert.equal(looksLikeSolveRequest('Ahəng qanunu nədir?'), false);
});

test('Tusi guard: final answer and verification are redacted', () => {
  const raw = 'Mötərizəni aç: 3x − 6 − 2x − 2 = 5, x − 8 = 5, x = 13. Yoxlama: 3(13 − 2) = 33.';
  const guarded = redactFinalAnswer(raw);
  assert.equal(guarded.includes('13'), false);
  assert.equal(guarded.includes('x = ?'), true);
  assert.equal(guarded.includes('Son addımı özün tamamla'), true);
});

test('Tusi guard: intermediate steps survive, only the last result is hidden', () => {
  const guarded = redactFinalAnswer('x = 5 + 8, x = 13');
  assert.equal(guarded.includes('x = 5 + 8'), true);
  assert.equal(guarded.includes('x = ?'), true);
  assert.equal(guarded.includes('13'), false);
});

test('Tusi guard: arithmetic continuation is not the final result', () => {
  assert.equal(redactFinalAnswer('x = 5 + 8'), 'x = 5 + 8');
});

test('Tusi guard: subscript roots keep their label', () => {
  const guarded = redactFinalAnswer('x₁ = 3, x₂ = 5');
  assert.equal(guarded.includes('x₁ = 3'), true);
  assert.equal(guarded.includes('x₂ = ?'), true);
});

test('Tusi guard: answer label is replaced', () => {
  const guarded = redactFinalAnswer('Cavab: 13');
  assert.equal(guarded.includes('13'), false);
  assert.equal(guarded.includes('cavabı özün tap'), true);
});

test('Tusi guard: check question is not treated as arithmetic check', () => {
  const raw = 'Bir yoxlama sualı: 2(x + 3) ifadəsini sadələşdir.';
  assert.equal(redactFinalAnswer(raw), raw);
});

test('Tusi guard: clean hint text is untouched', () => {
  const raw = '1-ci ipucu: hər iki tərəfi ortaq məxrəcə gətir, sonra kəsrləri topla.';
  assert.equal(redactFinalAnswer(raw), raw);
});

test('Tusi guard: coefficients are not mistaken for the answer', () => {
  const raw = '3x − 6 − 2x − 2 = 5 ifadəsini sadələşdir.';
  assert.equal(redactFinalAnswer(raw), raw);
});

console.log(`All ${passed} @biliklab/shared unit tests passed!`);
