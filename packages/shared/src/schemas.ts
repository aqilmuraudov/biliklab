import { z } from 'zod';
import {
  AZ_PHONE_E164_REGEX,
  REPORT_FREQUENCIES,
  STUDENT_UID_REGEX,
  SUB_GROUPS,
  SUBJECT_IDS,
} from './constants';

export const genderSchema = z.enum(['male', 'female']);
/** Doğum ili — 9–11-ci sinif şagirdləri üçün ağlabatan aralıq. */
export const birthYearSchema = z.number().int().min(1990).max(2020);

export const registerSchema = z
  .object({
    fullName: z.string().trim().min(2, 'Ad və soyad minimum 2 simvol olmalıdır').max(80),
    email: z.string().trim().email('Düzgün e-poçt daxil edin').optional(),
    phone: z
      .string()
      .trim()
      .regex(/^\+994(10|50|51|55|60|70|77|99)\d{7}$/, 'Azərbaycan nömrəsi +994XXXXXXXXX formatında olmalıdır')
      .optional(),
    password: z.string().min(8, 'Şifrə minimum 8 simvol olmalıdır').max(128),
    confirmPassword: z.string().min(8, 'Şifrə təkrarı minimum 8 simvol olmalıdır').max(128).optional(),
    verificationCode: z.string().trim().regex(/^\d{6}$/, '6 rəqəmli təsdiq kodu tələb olunur'),
    gender: genderSchema.optional(),
    birthYear: birthYearSchema.optional(),
    grade: z.union([z.literal(9), z.literal(10), z.literal(11)]).default(11),
    examGroup: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).default(1),
    subGroup: z.enum(SUB_GROUPS).nullable().optional(),
    targetScore: z.number().int().min(100).max(300).default(200),
  })
  .refine((data) => Boolean(data.email || data.phone), {
    message: 'E-poçt və ya telefon nömrəsindən ən azı biri tələb olunur',
    path: ['email'],
  });

export const loginSchema = z.object({
  identifier: z.string().trim().min(3, 'E-poçt, telefon və ya BL-XXXXX UID daxil edin'),
  password: z.string().min(6, 'Şifrə minimum 6 simvol olmalıdır'),
  deviceName: z.string().max(100).optional(),
  platform: z.enum(['ios', 'android', 'web']).optional(),
});

export const refreshTokenSchema = z.object({
  refreshToken: z.string().min(16),
});

export const updateOnboardingSchema = z.object({
  fullName: z.string().trim().min(2, 'Ad minimum 2 simvol olmalıdır').max(80).optional(),
  gender: genderSchema.nullable().optional(),
  birthYear: birthYearSchema.nullable().optional(),
  grade: z.union([z.literal(9), z.literal(10), z.literal(11)]).optional(),
  examGroup: z.union([z.literal(1), z.literal(2), z.literal(3), z.literal(4), z.literal(5)]).optional(),
  subGroup: z.enum(SUB_GROUPS).nullable().optional(),
  targetScore: z.number().int().min(100).max(300).optional(),
  targetMajor: z.string().trim().max(120).nullable().optional(),
  dailyGoalMinutes: z.number().int().min(10).max(240).optional(),
  onboardingTutorialWatched: z.boolean().optional(),
});

export const completeProfileSchema = updateOnboardingSchema.pick({
  grade: true,
  examGroup: true,
  targetScore: true,
  dailyGoalMinutes: true,
}).required().extend({
  gender: genderSchema,
  birthYear: birthYearSchema,
});

export const initParentLinkSchema = z.object({
  parentName: z.string().trim().min(2, 'Valideyn adı minimum 2 simvol olmalıdır').max(80),
  parentPhoneE164: z
    .string()
    .trim()
    .regex(AZ_PHONE_E164_REGEX, 'Valideyn nömrəsi +994XXXXXXXXX formatında olmalıdır'),
  verificationMethod: z.enum(['whatsapp_inbound', 'whatsapp_otp']).default('whatsapp_otp'),
  reportFrequency: z.enum(REPORT_FREQUENCIES).default('weekly'),
  notifyInactivityDays: z.number().int().min(0).max(14).default(3),
});

export const verifyParentOtpSchema = z.object({
  otpCode: z.string().regex(/^\d{6}$/, '6 rəqəmli təsdiq kodu daxil edin'),
  parentPin: z.string().regex(/^\d{4}$/, '4 rəqəmli Valideyn PIN-i daxil edin'),
});

export const parentChangeRequestSchema = z.object({
  actionType: z.enum(['change_phone', 'change_frequency', 'unlink']),
  parentPin: z.string().regex(/^\d{4}$/, '4 rəqəmli Valideyn PIN-i tələb olunur'),
  newPhoneE164: z.string().regex(AZ_PHONE_E164_REGEX).optional(),
  newFrequency: z.enum(REPORT_FREQUENCIES).optional(),
});

export const whatsappInboundWebhookSchema = z.object({
  fromPhoneE164: z.string().regex(AZ_PHONE_E164_REGEX),
  waId: z.string().min(5),
  text: z.string().min(1).max(200),
});

export const studentUidParamSchema = z.object({
  studentUid: z.string().regex(STUDENT_UID_REGEX),
});

export const subjectIdParamSchema = z.object({
  subjectId: z.enum(SUBJECT_IDS),
});

export const diagnosticStartSchema = z.object({
  subjectId: z.enum(SUBJECT_IDS),
});

export const diagnosticAnswerSchema = z.object({
  questionId: z.string().min(1),
  answer: z.unknown().refine((val) => val !== undefined && val !== null, {
    message: 'Cavab göndərilməlidir',
  }),
  timeSpentSeconds: z.number().int().min(0).max(3600).default(0),
});

export const practiceAttemptSubmitSchema = z.object({
  mode: z.enum(['topic_practice', 'daily_drill', 'mock_exam', 'weak_review']).default('topic_practice'),
  durationSeconds: z.number().int().min(0).max(18000).default(0),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        answer: z.unknown().nullable(),
        timeSpentSeconds: z.number().int().min(0).max(3600).default(0),
        usedAiHint: z.boolean().default(false),
      })
    )
    .min(1, 'Ən azı 1 cavab göndərilməlidir')
    .max(100),
});

export const parentPortalSettingsSchema = z.object({
  reportFrequency: z.enum(REPORT_FREQUENCIES),
  notifyInactivityDays: z.number().int().min(0).max(14),
});

export const aiTutorRequestSchema = z.object({
  questionId: z.string().min(1).optional(),
  interactionType: z.enum(['hint', 'explain_mistake', 'concept_qa']).default('hint'),
  userPrompt: z.string().trim().min(2, 'Sual və ya ipucu istəyi daxil edin').max(500),
  studentWrongAnswer: z.string().max(120).optional(),
});

export const examSubmitSchema = z.object({
  durationSeconds: z.number().int().min(0).max(18000).default(0),
  answers: z
    .array(
      z.object({
        questionId: z.string().min(1),
        answer: z.unknown().nullable(),
        timeSpentSeconds: z.number().int().min(0).max(3600).default(0),
      })
    )
    .max(120),
});

export const redeemPromoSchema = z.object({
  code: z.string().trim().min(3, 'Promo kod minimum 3 simvol olmalıdır').max(32),
});

export const createCheckoutSchema = z.object({
  plan: z.enum(['pro_monthly', 'pro_yearly']).default('pro_monthly'),
  provider: z.enum(['web_card', 'm10']).default('web_card'),
});

export const adminCreateQuestionSchema = z.object({
  subjectId: z.enum(SUBJECT_IDS),
  topicId: z.string().min(1),
  grade: z.union([z.literal(9), z.literal(10), z.literal(11)]).default(11),
  examStage: z.enum(['buraxilis', 'blok']).default('buraxilis'),
  questionType: z.enum(['mcq', 'open_numeric', 'open_multi', 'matching', 'open_structured']).default('mcq'),
  difficulty: z.union([z.literal(1), z.literal(2), z.literal(3)]).default(2),
  isDiagnostic: z.boolean().default(false),
  diagnosticTier: z.union([z.literal(1), z.literal(2), z.literal(3)]).nullable().optional(),
  promptMarkdown: z.string().trim().min(5, 'Sual mətni minimum 5 simvol olmalıdır'),
  options: z.array(z.object({ key: z.string().min(1), text: z.string().min(1) })).nullable().optional(),
  correctAnswer: z.unknown(),
  solutionSteps: z.array(z.string().min(1)).min(1, 'Ən azı 1 addım-addım həll daxil edin'),
  distractorNotes: z.record(z.string(), z.string()).nullable().optional(),
  dimPoints: z.number().min(0.5).max(10).default(1),
});

export const activityHistoryQuerySchema = z.object({
  range: z.enum(['week', 'month', 'year']).default('week'),
});

export type RegisterInput = z.infer<typeof registerSchema>;
export type LoginInput = z.infer<typeof loginSchema>;
export type RefreshTokenInput = z.infer<typeof refreshTokenSchema>;
export type UpdateOnboardingInput = z.infer<typeof updateOnboardingSchema>;
export type CompleteProfileInput = z.infer<typeof completeProfileSchema>;
export type InitParentLinkInput = z.infer<typeof initParentLinkSchema>;
export type VerifyParentOtpInput = z.infer<typeof verifyParentOtpSchema>;
export type ParentChangeRequestInput = z.infer<typeof parentChangeRequestSchema>;
export type DiagnosticStartInput = z.infer<typeof diagnosticStartSchema>;
export type DiagnosticAnswerInput = z.infer<typeof diagnosticAnswerSchema>;
export type PracticeAttemptSubmitInput = z.infer<typeof practiceAttemptSubmitSchema>;
export type ParentPortalSettingsInput = z.infer<typeof parentPortalSettingsSchema>;
export type AiTutorRequestInput = z.infer<typeof aiTutorRequestSchema>;
export type ExamSubmitInput = z.infer<typeof examSubmitSchema>;
export type RedeemPromoInput = z.infer<typeof redeemPromoSchema>;
export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>;
export type AdminCreateQuestionInput = z.infer<typeof adminCreateQuestionSchema>;
export type ActivityHistoryQueryInput = z.infer<typeof activityHistoryQuerySchema>;

/* ------------------------------------------------------------------ */
/* Tusi köməkçi axınları: səhvimi tap, dəftər, danışıq                 */
/* ------------------------------------------------------------------ */

export const mistakeProbeSchema = z.object({
  questionId: z.string().min(1, 'Sual seçilməyib'),
  chosenAnswer: z.string().trim().max(300).optional(),
});

export const mistakeExplainSchema = z.object({
  reply: z.string().trim().min(2, 'Cavabını yaz').max(600),
});

export const notebookScanSchema = z.object({
  imageBase64: z.string().min(100, 'Şəkil oxunmadı').max(8_000_000),
  mimeType: z.string().max(60).default('image/jpeg'),
  questionId: z.string().min(1).optional(),
  topicId: z.string().min(1).optional(),
});

export const speakingAnswerSchema = z
  .object({
    scenarioId: z.string().min(1).max(60),
    transcript: z.string().trim().max(2000).optional(),
    audioBase64: z.string().min(100, 'Səs oxunmadı').max(8_000_000).optional(),
    mimeType: z.string().max(60).default('audio/m4a'),
  })
  .refine((value) => Boolean(value.transcript) || Boolean(value.audioBase64), {
    message: 'Danışıq cavabı boşdur',
    path: ['transcript'],
  });

export type MistakeProbeInput = z.infer<typeof mistakeProbeSchema>;
export type MistakeExplainInput = z.infer<typeof mistakeExplainSchema>;
export type NotebookScanInput = z.infer<typeof notebookScanSchema>;
export type SpeakingAnswerInput = z.infer<typeof speakingAnswerSchema>;
