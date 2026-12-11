import type {
  ActivityHistoryDto,
  ActivityRange,
  AiHistoryItemDto,
  AiQuotaDto,
  AiSuggestionsDto,
  AiTutorRequestInput,
  AiTutorResponseDto,
  ApiErrorBody,
  AuthResponse,
  BillingStatusDto,
  CreateCheckoutInput,
  DashboardSummaryDto,
  DiagnosticAnswerInput,
  DiagnosticAnswerResponse,
  DiagnosticCompleteResponse,
  DiagnosticStartResponse,
  ExamAttemptSummaryDto,
  ExamDebriefDto,
  ExamGroup,
  ExamResultDto,
  ExamStartResponseDto,
  ExamSubmitInput,
  ExamSummaryDto,
  InitParentLinkInput,
  LessonCardDto,
  LoginInput,
  MistakeExplainDto,
  MistakeProbeDto,
  MistakeSummaryDto,
  NotebookScanDto,
  OfflineBundleDto,
  ParentChangeRequestInput,
  ParentLinkStatus,
  PracticeAttemptResultDto,
  PracticeAttemptSubmitInput,
  PracticeSessionResponseDto,
  QuestionPublicDto,
  QuestionSolutionDto,
  RedeemPromoInput,
  RegisterInput,
  SpeakingFeedbackDto,
  SpeakingScenarioDto,
  SubjectDiagnosticProfileDto,
  SubjectId,
  SubjectSummary,
  TodayOverviewDto,
  SubGroup,
  TopicCompleteResponseDto,
  UnitWithTopics,
  UniversityMajorDto,
  UpdateOnboardingInput,
  CompleteProfileInput,
  UserProfile,
  VerifyParentOtpInput,
} from '@biliklab/shared';

/**
 * Expo `EXPO_PUBLIC_*` dəyərlərini YALNIZ hərfi `process.env.EXPO_PUBLIC_X` yazılışında bundle zamanı əvəz edir.
 * Dinamik oxuma (`process.env[key]`) işləmir — buna görə birbaşa yazılır.
 */
declare const process: { env: { EXPO_PUBLIC_API_URL?: string } };

export const API_BASE_URL =
  process.env.EXPO_PUBLIC_API_URL ?? 'https://biliklab-api.muradov-hub.workers.dev/api/v1';

export class ApiError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = 'ApiError';
    this.code = code;
    this.status = status;
  }
}

const ERROR_MESSAGES_AZ: Record<string, string> = {
  UNAUTHORIZED: 'Sessiya bitdi. Yenidən daxil olun.',
  FORBIDDEN: 'Bu əməliyyat üçün icazəniz yoxdur.',
  NOT_FOUND: 'Məlumat tapılmadı.',
  VALIDATION_ERROR: 'Daxil edilən məlumat düzgün deyil.',
  INVALID_CREDENTIALS: 'Məlumatlar və ya şifrə yanlışdır.',
  EMAIL_ALREADY_EXISTS: 'Bu e-poçt ünvanı artıq qeydiyyatdan keçib.',
  PHONE_ALREADY_EXISTS: 'Bu telefon nömrəsi artıq qeydiyyatdan keçib.',
  INVALID_OTP: '6 rəqəmli təsdiq kodu yanlışdır.',
  OTP_EXPIRED: 'Təsdiq kodunun müddəti bitib. Yenidən göndərin.',
  INVALID_EMAIL_DOMAIN: 'Bu e-poçt domeni ilə qeydiyyat mümkün deyil. Gmail, Outlook kimi ünvan istifadə et.',
  GOOGLE_NOT_CONFIGURED: 'Google ilə giriş tezliklə aktiv olacaq.',
  INVALID_PARENT_PIN: '4 rəqəmli Valideyn PIN-i yanlışdır.',
  PARENT_LINK_LOCKED: 'Valideyn nəzarəti artıq təsdiqlənib və kilidlənib.',
  RATE_LIMITED: 'Çox cəhd etdiniz. Bir neçə dəqiqə sonra yoxlayın.',
  AI_QUOTA_EXCEEDED: 'Gündəlik pulsuz AI ipucu limiti bitdi. Sabah yenidən açılır.',
  PRO_REQUIRED: 'Bu funksiya Tusi Pro abunəliyi tələb edir.',
  INVALID_PROMO_CODE: 'Promo kod yanlışdır və ya müddəti bitib.',
  PROMO_ALREADY_REDEEMED: 'Bu promo kod artıq istifadə olunub.',
  ADMIN_REQUIRED: 'Bu əməliyyat üçün admin hüququ tələb olunur.',
};

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const envelope = (value as { error?: unknown }).error;
  if (typeof envelope !== 'object' || envelope === null) {
    return false;
  }

  const candidate = envelope as { code?: unknown; message?: unknown };
  return typeof candidate.code === 'string' && typeof candidate.message === 'string';
}

function toApiError(payload: unknown, status: number): ApiError {
  if (isApiErrorBody(payload)) {
    const localized = ERROR_MESSAGES_AZ[payload.error.code.toUpperCase()];
    return new ApiError(localized ?? payload.error.message, payload.error.code, status);
  }

  return new ApiError('Server xətası. Bir az sonra yenidən cəhd edin.', 'HTTP_ERROR', status);
}

/**
 * 401 aldıqda sessiyanı səssiz yeniləmək üçün store tərəfindən qeydiyyata alınan handler.
 */
type TokenRefreshHandler = () => Promise<string | null>;
let tokenRefreshHandler: TokenRefreshHandler | null = null;
let inflightRefresh: Promise<string | null> | null = null;

export function registerTokenRefreshHandler(handler: TokenRefreshHandler | null): void {
  tokenRefreshHandler = handler;
}

async function tryRefreshAccessToken(): Promise<string | null> {
  if (!tokenRefreshHandler) return null;
  if (!inflightRefresh) {
    inflightRefresh = tokenRefreshHandler().finally(() => {
      inflightRefresh = null;
    });
  }
  return inflightRefresh;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
  signal?: AbortSignal;
  timeoutMs?: number;
  skipRefresh?: boolean;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token, signal, timeoutMs = 15000, skipRefresh = false } = options;
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), timeoutMs);

  if (signal) {
    if (signal.aborted) {
      controller.abort();
    } else {
      signal.addEventListener('abort', () => controller.abort(), { once: true });
    }
  }

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: body === undefined ? undefined : JSON.stringify(body),
      signal: controller.signal,
    });

    if (response.status === 401 && token && !skipRefresh && !path.startsWith('/auth/')) {
      const nextToken = await tryRefreshAccessToken();
      if (nextToken && nextToken !== token) {
        return request<T>(path, { ...options, token: nextToken, skipRefresh: true });
      }
    }

    const raw = await response.text();
    let payload: unknown = null;
    if (raw.length > 0) {
      try {
        payload = JSON.parse(raw) as unknown;
      } catch {
        payload = null;
      }
    }

    if (!response.ok) {
      throw toApiError(payload, response.status);
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiError('Server cavab vermədi. Bağlantını yoxlayın.', 'TIMEOUT', 408);
    }

    throw new ApiError('Şəbəkə xətası: internet bağlantısını yoxlayın.', 'NETWORK_ERROR', 0);
  } finally {
    clearTimeout(timeout);
  }
}

/**
 * Qeydiyyat yükü: baza sahələr + şifrə təkrarı + qeydiyyatdan ƏVVƏL təsdiqlənmiş kod.
 * Kod backend-də mütləq yoxlanılır — onsuz hesab yaradılmır.
 */
export type RegisterApiInput = RegisterInput & {
  confirmPassword?: string;
  verificationCode: string;
};

/** Google OAuth dəyişdirmə yükü — yalnız `code` mütləqdir. */
export interface GoogleExchangeInput {
  code: string;
  platform?: 'ios' | 'android' | 'web';
  deviceName?: string;
}

export interface ParentInitResponse {
  parentLink: ParentLinkStatus;
  waMeLink: string;
  expiresAt: string;
  devOtpPreview?: string;
}

export interface ParentChangeResponse {
  requestId: string;
  actionType: ParentChangeRequestInput['actionType'];
  status: 'pending' | 'approved_by_parent';
  expiresAt: string;
}

function toListPayload<T>(payload: unknown, keys: string[]): T[] {
  if (Array.isArray(payload)) {
    return payload as T[];
  }

  if (typeof payload === 'object' && payload !== null) {
    const record = payload as Record<string, unknown>;
    for (const key of keys) {
      const candidate = record[key];
      if (Array.isArray(candidate)) {
        return candidate as T[];
      }
    }
  }

  return [];
}

/** `/billing/*` cavablarını vahid `BillingStatusDto` formasına salır. */
function normalizeBilling(payload: unknown, unlockOnRedeem = false): BillingStatusDto {
  const root =
    typeof payload === 'object' && payload !== null ? (payload as Record<string, unknown>) : {};
  const source =
    typeof root.billing === 'object' && root.billing !== null
      ? (root.billing as Record<string, unknown>)
      : root;

  const plan = source.plan;
  const status = source.status;
  const provider = source.provider;
  const explicitPro = source.isPro;

  return {
    isPro: typeof explicitPro === 'boolean' ? explicitPro : unlockOnRedeem,
    plan: plan === 'pro_monthly' || plan === 'pro_yearly' ? plan : 'free',
    status:
      status === 'active' ||
      status === 'expired' ||
      status === 'cancelled' ||
      status === 'grace_period'
        ? status
        : unlockOnRedeem
          ? 'active'
          : 'none',
    priceQepik: typeof source.priceQepik === 'number' ? source.priceQepik : 500,
    expiresAt: typeof source.expiresAt === 'string' ? source.expiresAt : null,
    provider:
      provider === 'apple_iap' ||
      provider === 'google_play' ||
      provider === 'web_card' ||
      provider === 'm10' ||
      provider === 'promo'
        ? provider
        : unlockOnRedeem
          ? 'promo'
          : null,
  };
}

export const api = {
  auth: {
    register: (payload: RegisterApiInput): Promise<AuthResponse> =>
      request('/auth/register', { method: 'POST', body: payload, skipRefresh: true }),

    login: (payload: LoginInput): Promise<AuthResponse> =>
      request('/auth/login', { method: 'POST', body: payload, skipRefresh: true }),

    refresh: (refreshToken: string): Promise<AuthResponse> =>
      request('/auth/refresh', { method: 'POST', body: { refreshToken }, skipRefresh: true }),

    me: (token: string): Promise<UserProfile> => request('/auth/me', { token }),

    updateOnboarding: (payload: UpdateOnboardingInput, token: string): Promise<UserProfile> =>
      request('/auth/onboarding', { method: 'PATCH', body: payload, token }),

    completeProfile: (payload: CompleteProfileInput, token: string): Promise<UserProfile> =>
      request('/auth/profile-setup', { method: 'POST', body: payload, token }),

    sendVerification: (payload: {
      channel: 'email' | 'whatsapp';
      target: string;
      purpose: 'register' | 'login';
    }): Promise<{ sent: boolean; expiresInSeconds: number }> =>
      request('/auth/send-verification', { method: 'POST', body: payload, skipRefresh: true }),

    verifyCode: (
      payload: {
        channel: 'email' | 'whatsapp';
        target: string;
        purpose: 'register' | 'login';
        code: string;
      },
      token?: string | null
    ): Promise<{ verified: boolean }> =>
      request('/auth/verify-code', { method: 'POST', body: payload, token, skipRefresh: true }),

    /** Google OAuth serverdə konfiqurasiya olunubmu (client id / secret). */
    googleStatus: (): Promise<{ configured: boolean }> =>
      request('/auth/google/status', { skipRefresh: true }),

    /** Brauzerdə açılacaq Google giriş ünvanı. `redirect` deep link olmalıdır. */
    googleStartUrl: (redirectUri: string): string =>
      `${API_BASE_URL}/auth/google/start?redirect=${encodeURIComponent(redirectUri)}`,

    /** Deep link ilə qayıdan `code`-u sessiya ilə dəyişir. */
    googleExchange: (payload: GoogleExchangeInput): Promise<AuthResponse> =>
      request('/auth/google/exchange', {
        method: 'POST',
        body: payload,
        skipRefresh: true,
        timeoutMs: 25000,
      }),
  },

  parent: {
    status: (token: string): Promise<ParentLinkStatus | null> =>
      request('/parent/status', { token }),

    init: (payload: InitParentLinkInput, token: string): Promise<ParentInitResponse> =>
      request('/parent/init', { method: 'POST', body: payload, token }),

    verifyOtp: (payload: VerifyParentOtpInput, token: string): Promise<ParentLinkStatus> =>
      request('/parent/verify-otp', { method: 'POST', body: payload, token }),

    changeRequest: (
      payload: ParentChangeRequestInput,
      token: string
    ): Promise<ParentChangeResponse> =>
      request('/parent/change-request', { method: 'POST', body: payload, token }),
  },

  curriculum: {
    subjects: (): Promise<SubjectSummary[]> => request('/curriculum/subjects'),

    roadmap: (subjectId: SubjectId, token?: string | null): Promise<UnitWithTopics[]> =>
      request(`/curriculum/subjects/${subjectId}/roadmap`, { token }),

    cards: (topicId: string): Promise<LessonCardDto[]> =>
      request(`/curriculum/topics/${encodeURIComponent(topicId)}/cards`),

    completeTopic: (topicId: string, token: string): Promise<TopicCompleteResponseDto> =>
      request(`/curriculum/topics/${encodeURIComponent(topicId)}/complete`, {
        method: 'POST',
        token,
      }),

    questions: (topicId: string): Promise<QuestionPublicDto[]> =>
      request(`/curriculum/topics/${encodeURIComponent(topicId)}/questions`),

    checkQuestion: (questionId: string, answer: unknown, token: string): Promise<QuestionSolutionDto> =>
      request(`/curriculum/questions/${encodeURIComponent(questionId)}/check`, {
        method: 'POST',
        body: { answer },
        token,
      }),
  },

  diagnostic: {
    start: (subjectId: SubjectId, token: string): Promise<DiagnosticStartResponse> =>
      request('/diagnostic/start', { method: 'POST', body: { subjectId }, token }),

    answer: (
      attemptId: string,
      payload: DiagnosticAnswerInput,
      token: string
    ): Promise<DiagnosticAnswerResponse> =>
      request(`/diagnostic/${encodeURIComponent(attemptId)}/answer`, {
        method: 'POST',
        body: payload,
        token,
      }),

    complete: (attemptId: string, token: string): Promise<DiagnosticCompleteResponse> =>
      request(`/diagnostic/${encodeURIComponent(attemptId)}/complete`, { method: 'POST', token }),

    profiles: (token: string): Promise<SubjectDiagnosticProfileDto[]> =>
      request('/diagnostic/profiles', { token }),
  },

  dashboard: {
    summary: (token: string): Promise<DashboardSummaryDto> => request('/dashboard/summary', { token }),
    today: (token: string): Promise<TodayOverviewDto> => request('/dashboard/today', { token }),
  },

  activity: {
    history: (range: ActivityRange, token: string): Promise<ActivityHistoryDto> =>
      request(`/activity/history?range=${range}`, { token }),
  },

  practice: {
    session: (
      params: {
        mode?: 'daily' | 'weak' | 'topic';
        subjectId?: 'all' | SubjectId;
        topicId?: string;
        limit?: number;
        includeOpen?: boolean;
      } = {},
      token?: string | null
    ): Promise<PracticeSessionResponseDto> => {
      const query: string[] = [];
      if (params.mode) query.push(`mode=${encodeURIComponent(params.mode)}`);
      if (params.subjectId) query.push(`subjectId=${encodeURIComponent(params.subjectId)}`);
      if (params.topicId) query.push(`topicId=${encodeURIComponent(params.topicId)}`);
      if (params.limit) query.push(`limit=${params.limit}`);
      if (params.includeOpen) query.push('includeOpen=1');
      const suffix = query.length > 0 ? `?${query.join('&')}` : '';
      return request(`/practice/session${suffix}`, { token });
    },

    submitAttempt: (
      payload: PracticeAttemptSubmitInput,
      token: string
    ): Promise<PracticeAttemptResultDto> =>
      request('/practice/attempts/submit', { method: 'POST', body: payload, token }),
  },

  ai: {
    quota: (token: string): Promise<AiQuotaDto> => request('/ai/quota', { token }),

    history: (token: string): Promise<AiHistoryItemDto[]> => request('/ai/history', { token }),

    suggestions: (token: string): Promise<AiSuggestionsDto> => request('/ai/suggestions', { token }),

    tutor: (payload: AiTutorRequestInput, token: string): Promise<AiTutorResponseDto> =>
      request('/ai/tutor', { method: 'POST', body: payload, token, timeoutMs: 25000 }),

    /** Səhv cavabdan sonra Tusi-nin ilk diaqnostik sualı. */
    startMistake: (
      payload: { questionId: string; chosenAnswer?: string },
      token: string
    ): Promise<MistakeProbeDto> =>
      request('/ai/mistakes/start', { method: 'POST', body: payload, token, timeoutMs: 30000 }),

    explainMistake: (id: string, reply: string, token: string): Promise<MistakeExplainDto> =>
      request('/ai/mistakes/' + encodeURIComponent(id) + '/explain', {
        method: 'POST',
        body: { reply },
        token,
        timeoutMs: 30000,
      }),

    mistakes: (token: string): Promise<MistakeSummaryDto> =>
      request('/ai/mistakes', { token }),

    /** Dəftərdəki əlyazmanı skan edib addımları yoxlayır. */
    scanNotebook: (
      payload: { imageBase64: string; mimeType: string; questionId?: string },
      token: string
    ): Promise<NotebookScanDto> =>
      request('/ai/notebook/scan', {
        method: 'POST',
        body: payload,
        token,
        timeoutMs: 45000,
      }),

    speakingScenario: (token: string, offset = 0): Promise<SpeakingScenarioDto> =>
      request(`/ai/speaking/scenario?offset=${offset}`, { token }),

    speakingAnswer: (
      payload: { scenarioId: string; audioBase64: string; mimeType: string },
      token: string
    ): Promise<SpeakingFeedbackDto> =>
      request('/ai/speaking/answer', {
        method: 'POST',
        body: payload,
        token,
        timeoutMs: 45000,
      }),
  },

  exams: {
    list: (): Promise<ExamSummaryDto[]> => request('/exams'),

    start: (examId: string, token: string): Promise<ExamStartResponseDto> =>
      request(`/exams/${encodeURIComponent(examId)}/start`, { method: 'POST', token }),

    submit: (
      attemptId: string,
      payload: ExamSubmitInput,
      token: string
    ): Promise<ExamResultDto> =>
      request(`/exams/attempts/${encodeURIComponent(attemptId)}/submit`, {
        method: 'POST',
        body: payload,
        token,
      }),

    history: (token: string): Promise<ExamAttemptSummaryDto[]> => request('/exams/history', { token }),

    debrief: (attemptId: string, token: string): Promise<ExamDebriefDto> =>
      request(`/exams/attempts/${encodeURIComponent(attemptId)}/debrief`, { token }),
  },

  billing: {
    status: (token: string): Promise<BillingStatusDto> =>
      request<unknown>('/billing/status', { token }).then(normalizeBilling),

    redeemPromo: (payload: RedeemPromoInput, token: string): Promise<BillingStatusDto> =>
      request<unknown>('/billing/promo/redeem', {
        method: 'POST',
        body: { code: payload.code.trim().toUpperCase() },
        token,
      }).then((res) => normalizeBilling(res, true)),

    checkout: (payload: CreateCheckoutInput, token: string): Promise<{ checkoutUrl: string | null }> =>
      request<{ checkoutUrl?: string }>('/billing/checkout', {
        method: 'POST',
        body: payload,
        token,
      }).then((response) => ({ checkoutUrl: response?.checkoutUrl ?? null })),
  },

  majors: {
    list: (params: { examGroup?: ExamGroup; subGroup?: SubGroup; limit?: number } = {}): Promise<
      UniversityMajorDto[]
    > => {
      const query: string[] = [];
      if (params.examGroup !== undefined) {
        query.push(`examGroup=${params.examGroup}`);
      }
      if (params.subGroup !== undefined) {
        query.push(`subGroup=${params.subGroup}`);
      }
      if (params.limit !== undefined) {
        query.push(`limit=${params.limit}`);
      }

      const suffix = query.length > 0 ? `?${query.join('&')}` : '';
      return request<unknown>(`/majors${suffix}`).then((payload) =>
        toListPayload<UniversityMajorDto>(payload, ['majors', 'items', 'data'])
      );
    },
  },

  sync: {
    bundle: (): Promise<OfflineBundleDto> => request('/sync/bundle', { timeoutMs: 25000 }),
  },
};
