import type { ActivityRange, StudyBalanceZone } from './types';

export const STUDY_BALANCE_ZONES: readonly StudyBalanceZone[] = [
  'rest',
  'light',
  'balanced',
  'intense',
  'overload',
] as const;

export const ACTIVITY_RANGES: readonly ActivityRange[] = ['week', 'month', 'year'] as const;

export const DEFAULT_DAILY_GOAL_MINUTES = 30;

/**
 * Azerbaijani short weekday labels indexed by JS `Date.getUTCDay()` (0 = Sunday .. 6 = Saturday).
 */
export const AZ_SHORT_WEEKDAYS = ['B.', 'B.e.', 'Ç.a.', 'Ç.', 'C.a.', 'C.', 'Ş.'] as const;

/**
 * Azerbaijani short month labels indexed by 0-based month (0 = January .. 11 = December).
 */
export const AZ_SHORT_MONTHS = [
  'Yan',
  'Fev',
  'Mar',
  'Apr',
  'May',
  'İyn',
  'İyl',
  'Avq',
  'Sen',
  'Okt',
  'Noy',
  'Dek',
] as const;

/**
 * Computes recommended daily study bounds around a target daily goal.
 * With the default goal of 30 minutes: min = 20, max = 60.
 */
export function getStudyBalanceBounds(dailyGoalMinutes: number): {
  recommendedMinMinutes: number;
  recommendedMaxMinutes: number;
} {
  const safeGoal = Math.max(10, Math.round(dailyGoalMinutes));
  const recommendedMinMinutes = Math.max(10, Math.round(safeGoal * (2 / 3)));
  const recommendedMaxMinutes = Math.max(recommendedMinMinutes + 10, safeGoal * 2);
  return { recommendedMinMinutes, recommendedMaxMinutes };
}

/**
 * Maps daily study minutes to a calm study-balance zone.
 */
export function computeStudyBalanceZone(
  studyMinutes: number,
  recommendedMinMinutes: number,
  recommendedMaxMinutes: number
): StudyBalanceZone {
  if (studyMinutes <= 0) return 'rest';
  if (studyMinutes < recommendedMinMinutes) return 'light';
  if (studyMinutes <= recommendedMaxMinutes) return 'balanced';
  if (studyMinutes <= recommendedMaxMinutes * 1.5) return 'intense';
  return 'overload';
}
