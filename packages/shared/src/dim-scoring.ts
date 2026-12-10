import type { PlacementLevel, SubjectId } from './constants';

export interface BuraxilisSubjectResult {
  subjectId: SubjectId;
  earnedPoints: number;
  maxPoints: number;
}

export interface BuraxilisScoreOutput {
  totalScore: number; // 0..300
  subjectScores: Record<SubjectId, number>; // each 0..100
}

/**
 * DİM Buraxılış imtahanı bal hesablama (300 bal = 3 fənn x 100 bal).
 * Buraxılışda səhv cavab düzgün cavabı aparmır.
 */
export function calculateBuraxilisScore(results: BuraxilisSubjectResult[]): BuraxilisScoreOutput {
  const subjectScores: Record<SubjectId, number> = {
    math: 0,
    az_lang: 0,
    english: 0,
  };

  for (const item of results) {
    if (item.maxPoints <= 0) {
      subjectScores[item.subjectId] = 0;
      continue;
    }
    const normalized = Math.max(0, Math.min(100, (item.earnedPoints / item.maxPoints) * 100));
    subjectScores[item.subjectId] = Number(normalized.toFixed(1));
  }

  const totalScore = Number(
    (subjectScores.math + subjectScores.az_lang + subjectScores.english).toFixed(1)
  );

  return { totalScore, subjectScores };
}

/**
 * DİM Blok qapalı testlərdə 4 səhv = 1 düz qaydası.
 */
export function calculateBlokClosedNetCorrect(correctCount: number, wrongCount: number): number {
  const net = correctCount - wrongCount * 0.25;
  return Number(Math.max(0, net).toFixed(2));
}

/**
 * Adaptiv diaqnostika nəticəsinə görə fənn səviyyəsi.
 */
export function determinePlacementLevel(scorePct: number): PlacementLevel {
  if (scorePct <= 45) return 'foundation';
  if (scorePct <= 75) return 'standard';
  return 'advanced';
}

export interface Sm2MasteryInput {
  currentMastery: number;
  currentEaseFactor: number;
  currentIntervalDays: number;
  sessionAccuracyPct: number; // 0..100
}

export interface Sm2MasteryOutput {
  masteryScore: number;
  easeFactor: number;
  intervalDays: number;
  status: 'weak' | 'developing' | 'mastered';
}

/**
 * SM-2 Lite Spaced Repetition & Zəif Mövzu Radarı.
 */
export function updateTopicMasterySm2(input: Sm2MasteryInput): Sm2MasteryOutput {
  const clampedAcc = Math.max(0, Math.min(100, Math.round(input.sessionAccuracyPct)));
  const blendedMastery = Math.round(input.currentMastery * 0.4 + clampedAcc * 0.6);

  let easeFactor = input.currentEaseFactor;
  let intervalDays = input.currentIntervalDays;

  if (clampedAcc < 60) {
    easeFactor = Math.max(1.3, Number((easeFactor - 0.2).toFixed(2)));
    intervalDays = 2;
  } else if (clampedAcc >= 85) {
    easeFactor = Math.min(3.0, Number((easeFactor + 0.1).toFixed(2)));
    if (intervalDays <= 1) intervalDays = 3;
    else if (intervalDays <= 3) intervalDays = 7;
    else if (intervalDays <= 7) intervalDays = 14;
    else intervalDays = Math.min(30, Math.round(intervalDays * easeFactor));
  } else {
    intervalDays = Math.max(3, Math.min(7, intervalDays + 1));
  }

  const status = blendedMastery < 60 ? 'weak' : blendedMastery >= 85 ? 'mastered' : 'developing';

  return {
    masteryScore: Math.max(0, Math.min(100, blendedMastery)),
    easeFactor,
    intervalDays,
    status,
  };
}

/**
 * Maskelenmiş telefon nömrəsi (məs: '+994501234567' -> '+994 50 *** ** 67').
 */
export function maskAzerbaijanPhone(phoneE164: string): string {
  const digits = phoneE164.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('994')) {
    const op = digits.slice(3, 5);
    const last2 = digits.slice(10, 12);
    return `+994 ${op} *** ** ${last2}`;
  }
  return phoneE164;
}
