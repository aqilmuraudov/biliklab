import type { ParentPortalReportDto } from '@biliklab/shared/types';
import type { ReportFrequency } from '@biliklab/shared/constants';

/** Valideyn linklərindəki demo token (landing səhifəsindəki 1-klik düymə bu ünvana keçir). */
export const DEMO_PORTAL_TOKEN = 'demo-parent-token-48291';

/** Şagirdin unikal UID-si — demo linkdə göstərilən kod. */
export const DEMO_STUDENT_UID = 'BL-48291';

export const REPORT_FREQUENCY_OPTIONS: Array<{
  value: ReportFrequency;
  label: string;
  hint: string;
}> = [
  {
    value: 'weekly',
    label: 'Həftəlik — Bazar 20:00',
    hint: 'Hər bazar saat 20:00-da WhatsApp hesabatı.',
  },
  {
    value: 'every_3_days',
    label: '3 gündən bir',
    hint: 'Daha sıx nəzarət: 3 gündə bir qısa hesabat.',
  },
  {
    value: 'exam_only',
    label: 'Yalnız sınaqlar',
    hint: 'Yalnız tam buraxılış sınağından sonra bildiriş.',
  },
];

export const INACTIVITY_OPTIONS: Array<{ value: number; label: string; hint: string }> = [
  { value: 0, label: 'Söndürülüb', hint: 'Fasilə bildirişi göndərilmir.' },
  { value: 2, label: '2 gün', hint: '2 gün ardıcıl dərs olmadıqda xəbərdarlıq.' },
  { value: 3, label: '3 gün', hint: 'Tövsiyə olunan: 3 günlük fasilə həddi.' },
  { value: 5, label: '5 gün', hint: 'Yalnız uzun fasilələrdə xəbərdarlıq.' },
];

/**
 * API əlçatmaz olduqda göstərilən real görünüşlü demo hesabat (Dizayn Sistemi tokenləri ilə uyğun).
 * Yalnız `demo-parent-token-48291` üçün istifadə olunur — real tokenlarda xəta göstərilir.
 */
export function buildDemoPortalReport(): ParentPortalReportDto {
  return {
    studentName: 'Aysel Məmmədova',
    studentUid: DEMO_STUDENT_UID,
    grade: 11,
    examGroup: 1,
    targetScore: 240,
    streakDays: 7,
    longestStreak: 12,
    totalXp: 1240,
    lastActiveDate: '2026-02-14',
    parentName: 'Rəna Məmmədova',
    parentPhoneMasked: '+994 50 *** ** 67',
    reportFrequency: 'weekly',
    notifyInactivityDays: 3,
    isVerified: true,
    isLocked: true,
    weeklyActivitySummary: {
      daysActive: 5,
      studyMinutes: 148,
      questionsSolved: 172,
      correctAnswers: 124,
      accuracyPct: 72,
      lessonsCompleted: 9,
      xpEarned: 340,
    },
    weakTopics: [
      {
        topicId: 'topic_math_vieta',
        titleAz: 'Vyeta teoremi',
        subjectId: 'math',
        masteryScore: 41,
        questionsAttempted: 10,
        questionsCorrect: 4,
      },
      {
        topicId: 'topic_az_compound_words',
        titleAz: 'Mürəkkəb sözlərin yazılışı',
        subjectId: 'az_lang',
        masteryScore: 39,
        questionsAttempted: 8,
        questionsCorrect: 3,
      },
      {
        topicId: 'topic_en_for_since',
        titleAz: 'For / since / ago',
        subjectId: 'english',
        masteryScore: 48,
        questionsAttempted: 8,
        questionsCorrect: 4,
      },
    ],
  };
}
