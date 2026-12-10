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

console.log(`All ${passed} @biliklab/shared unit tests passed!`);
