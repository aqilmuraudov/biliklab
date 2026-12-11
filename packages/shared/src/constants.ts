export const SUBJECT_IDS = ['math', 'az_lang', 'english'] as const;
export type SubjectId = (typeof SUBJECT_IDS)[number];

export const GRADES = [9, 10, 11] as const;
export type Grade = (typeof GRADES)[number];

export const EXAM_GROUPS = [1, 2, 3, 4, 5] as const;
export type ExamGroup = (typeof EXAM_GROUPS)[number];

export const SUB_GROUPS = ['RK', 'RI', 'DT', 'TC'] as const;
export type SubGroup = (typeof SUB_GROUPS)[number];

export const PLACEMENT_LEVELS = ['foundation', 'standard', 'advanced'] as const;
export type PlacementLevel = (typeof PLACEMENT_LEVELS)[number];

export const QUESTION_TYPES = [
  'mcq',
  'open_numeric',
  'open_multi',
  'matching',
  'open_structured',
] as const;
export type QuestionType = (typeof QUESTION_TYPES)[number];

export const REPORT_FREQUENCIES = ['weekly', 'every_3_days', 'exam_only'] as const;
export type ReportFrequency = (typeof REPORT_FREQUENCIES)[number];

export const SUBSCRIPTION_PRICE_QEPIK = 500; // 5.00 AZN

export const AI_DAILY_QUOTA = {
  free: { text: 2, photo: 0, coach: 6 },
  pro: { text: 15, photo: 3, coach: 20 },
} as const;

export const SUBJECT_META: Record<
  SubjectId,
  { id: SubjectId; nameAz: string; shortNameAz: string; accentHex: string; iconName: string }
> = {
  math: {
    id: 'math',
    nameAz: 'Riyaziyyat',
    shortNameAz: 'Riyaziyyat',
    accentHex: '#10B981',
    iconName: 'calculator',
  },
  az_lang: {
    id: 'az_lang',
    nameAz: 'Azərbaycan dili',
    shortNameAz: 'Azərb. dili',
    accentHex: '#34D399',
    iconName: 'book-open',
  },
  english: {
    id: 'english',
    nameAz: 'İngilis dili',
    shortNameAz: 'İngilis dili',
    accentHex: '#6366F1',
    iconName: 'globe',
  },
};

export const DESIGN_TOKENS = {
  light: {
    bgCanvas: '#F4F7FA',
    bgSurface: '#FFFFFF',
    bgSubtle: '#EDF1F7',
    bgGlass: 'rgba(255, 255, 255, 0.82)',
    bgGlassElevated: 'rgba(255, 255, 255, 0.94)',
    bgDock: 'rgba(255, 255, 255, 0.92)',
    borderDefault: 'rgba(25, 27, 34, 0.09)',
    borderGlass: 'rgba(25, 27, 34, 0.08)',
    borderHighlight: 'rgba(255, 255, 255, 0.95)',
    textPrimary: '#191B22',
    textSecondary: '#4B5563',
    textMuted: '#6C7A71',
    brandPrimary: '#006C49',
    brandSoft: 'rgba(0, 108, 73, 0.10)',
    accentEmerald: '#006C49',
    accentIndigo: '#4648D4',
    accentIndigoSoft: 'rgba(70, 72, 212, 0.11)',
    accentStreak: '#006C49',
    statusSuccess: '#006C49',
    statusError: '#BA1A1A',
    statusErrorSoft: '#FFDAD6',
    ctaStart: '#005A3C',
    ctaMid: '#006C49',
    ctaEnd: '#3730A3',
    textOnGradient: '#FFFFFF',
    auraIndigo: 'rgba(70, 72, 212, 0.12)',
    auraEmerald: 'rgba(16, 185, 129, 0.10)',
    gaugeTrack: 'rgba(25, 27, 34, 0.08)',
    pillActiveBg: 'rgba(0, 108, 73, 0.11)',
  },
  dark: {
    bgCanvas: '#07090F',
    bgSurface: '#0E121D',
    bgSubtle: '#141926',
    bgGlass: 'rgba(255, 255, 255, 0.05)',
    bgGlassElevated: 'rgba(255, 255, 255, 0.08)',
    bgDock: 'rgba(15, 19, 30, 0.88)',
    borderDefault: 'rgba(255, 255, 255, 0.09)',
    borderGlass: 'rgba(255, 255, 255, 0.10)',
    borderHighlight: 'rgba(255, 255, 255, 0.14)',
    textPrimary: '#E8EAF2',
    textSecondary: '#9BA3B8',
    textMuted: '#737C94',
    brandPrimary: '#4EDEA3',
    brandSoft: 'rgba(78, 222, 163, 0.12)',
    accentEmerald: '#4EDEA3',
    accentIndigo: '#C0C1FF',
    accentIndigoSoft: 'rgba(99, 102, 241, 0.18)',
    accentStreak: '#4EDEA3',
    statusSuccess: '#4EDEA3',
    statusError: '#FFB4AB',
    statusErrorSoft: 'rgba(186, 26, 26, 0.24)',
    ctaStart: '#10B981',
    ctaMid: '#34D399',
    ctaEnd: '#6366F1',
    textOnGradient: '#04120C',
    auraIndigo: 'rgba(99, 102, 241, 0.22)',
    auraEmerald: 'rgba(16, 185, 129, 0.14)',
    gaugeTrack: 'rgba(255, 255, 255, 0.08)',
    pillActiveBg: 'rgba(78, 222, 163, 0.14)',
  },
} as const;

export const STUDENT_UID_REGEX = /^BL-\d{5}$/;
export const AZ_PHONE_E164_REGEX = /^\+994(50|51|55|70|77|99|10)\d{7}$/;
