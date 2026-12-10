import type {
  AdminOverviewDto,
  AiQuotaDto,
  AiTutorRequestInput,
  AiTutorResponseDto,
  ApiErrorBody,
  AuthResponse,
  BillingStatusDto,
  DashboardSummaryDto,
  DiagnosticAnswerInput,
  DiagnosticAnswerResponse,
  DiagnosticCompleteResponse,
  DiagnosticStartResponse,
  ExamGroup,
  ExamResultDto,
  ExamStartResponseDto,
  ExamSubmitInput,
  ExamSummaryDto,
  Grade,
  LessonCardDto,
  LoginInput,
  QuestionPublicDto,
  QuestionSolutionDto,
  RegisterInput,
  SubjectId,
  SubjectSummary,
  UnitWithTopics,
  UniversityMajorDto,
  UserProfile,
} from '@biliklab/shared';
import type { AdminCreateQuestionInput } from '@biliklab/shared/schemas';

/**
 * Cloudflare Workers API klienti. Baza ünvanı `VITE_API_URL` ilə verilir; verilmədikdə
 * lokal `wrangler dev` ünvanı istifadə olunur.
 */
const RAW_API_URL =
  import.meta.env.VITE_API_URL ??
  import.meta.env.VITE_API_BASE_URL ??
  'https://biliklab-api.muradov-hub.workers.dev/api/v1';

export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');

const STUDENT_TOKEN_KEY = 'biliklab.beta.student.token';
const ADMIN_TOKEN_KEY = 'biliklab.beta.admin.token';

const DEFAULT_TIMEOUT_MS = 15000;
const AI_TIMEOUT_MS = 25000;


const ERROR_MESSAGES_AZ: Record<string, string> = {
  UNAUTHORIZED: 'Sessiya bitdi. Yenidən daxil olun.',
  FORBIDDEN: 'Bu əməliyyat üçün icazəniz yoxdur.',
  NOT_FOUND: 'Məlumat tapılmadı.',
  VALIDATION_ERROR: 'Daxil edilən məlumat düzgün deyil.',
  INVALID_CREDENTIALS: 'E-poçt və ya şifrə yanlışdır.',
  RATE_LIMITED: 'Çox cəhd etdiniz. Bir neçə dəqiqə sonra yoxlayın.',
  AI_QUOTA_EXCEEDED: 'Gündəlik AI limiti bitdi. BilikLab Pro ilə 15 sorğu açılır.',
  PRO_REQUIRED: 'Bu funksiya BilikLab Pro abunəliyi tələb edir.',
  INVALID_PROMO_CODE: 'Promo kod yanlışdır və ya müddəti bitib.',
  PROMO_ALREADY_REDEEMED: 'Bu promo kod artıq istifadə olunub.',
  ADMIN_REQUIRED: 'Bu bölmə üçün admin hüququ tələb olunur.',
  EXAM_NOT_FOUND: 'Sınaq imtahanı tapılmadı.',
  EXAM_HAS_NO_QUESTIONS: 'Bu sınaq üçün sual tapılmadı.',
  SUBJECT_NOT_FOUND: 'Fənn tapılmadı.',
  TOPIC_NOT_FOUND: 'Mövzu tapılmadı.',
};

export class ApiClientError extends Error {
  readonly code: string;
  readonly status: number;

  constructor(message: string, code: string, status: number) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function isApiErrorBody(value: unknown): value is ApiErrorBody {
  if (!isRecord(value) || !isRecord(value.error)) {
    return false;
  }

  return typeof value.error.code === 'string' && typeof value.error.message === 'string';
}

function toApiError(payload: unknown, status: number): ApiClientError {
  if (isApiErrorBody(payload)) {
    const code = payload.error.code.toUpperCase();
    return new ApiClientError(ERROR_MESSAGES_AZ[code] ?? payload.error.message, code, status);
  }

  if (status === 429) {
    return new ApiClientError(ERROR_MESSAGES_AZ.RATE_LIMITED ?? 'Çox sorğu göndərildi.', 'RATE_LIMITED', 429);
  }

  return new ApiClientError('Server xətası. Bir az sonra yenidən cəhd edin.', 'HTTP_ERROR', status);
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  token?: string | null;
  timeoutMs?: number;
}

async function request<T>(path: string, options: RequestOptions = {}): Promise<T> {
  const { method = 'GET', body, token, timeoutMs = DEFAULT_TIMEOUT_MS } = options;
  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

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
    if (error instanceof ApiClientError) {
      throw error;
    }

    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiClientError('Server cavab vermədi. Bağlantını yoxlayın.', 'TIMEOUT', 408);
    }

    throw new ApiClientError(
      'Bağlantı xətası. İnternet bağlantısını yoxlayıb yenidən cəhd edin.',
      'NETWORK_ERROR',
      0
    );
  } finally {
    window.clearTimeout(timer);
  }
}

/** `{ items: [...] }` və ya birbaşa massiv qaytaran endpointləri eyni formaya salır. */
function toList<T>(payload: unknown, keys: string[]): T[] {
  if (Array.isArray(payload)) {
    return payload as T[];
  }

  if (isRecord(payload)) {
    for (const key of keys) {
      const candidate = payload[key];
      if (Array.isArray(candidate)) {
        return candidate as T[];
      }
    }
  }

  return [];
}

function normalizeBilling(payload: unknown, unlockOnRedeem: boolean): BillingStatusDto {
  const root = isRecord(payload) ? payload : {};
  const source = isRecord(root.billing) ? root.billing : root;
  const plan = source.plan;
  const status = source.status;
  const provider = source.provider;
  const explicitPro = source.isPro;

  return {
    isPro: typeof explicitPro === 'boolean' ? explicitPro : unlockOnRedeem,
    plan: plan === 'pro_monthly' || plan === 'pro_yearly' ? plan : 'free',
    status:
      status === 'active' || status === 'expired' || status === 'cancelled' || status === 'grace_period'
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

/** Admin CMS cədvəlində göstərilən sual sətri. */
export interface AdminQuestionRow {
  id: string;
  subjectId: SubjectId;
  topicId: string;
  grade: Grade;
  difficulty: 1 | 2 | 3;
  promptMarkdown: string;
  dimPoints: number;
  isDiagnostic?: boolean;
  isPublished?: boolean;
  createdAt?: string;
}

function normalizeAdminQuestion(payload: unknown, index: number): AdminQuestionRow | null {
  if (!isRecord(payload)) {
    return null;
  }

  const subjectId = payload.subjectId;
  const grade = payload.grade;
  const difficulty = payload.difficulty;

  if (subjectId !== 'math' && subjectId !== 'az_lang' && subjectId !== 'english') {
    return null;
  }

  return {
    id: typeof payload.id === 'string' ? payload.id : `row-${index}`,
    subjectId,
    topicId: typeof payload.topicId === 'string' ? payload.topicId : '—',
    grade: grade === 9 || grade === 10 || grade === 11 ? grade : 11,
    difficulty: difficulty === 1 || difficulty === 2 || difficulty === 3 ? difficulty : 2,
    promptMarkdown: typeof payload.promptMarkdown === 'string' ? payload.promptMarkdown : '—',
    dimPoints: typeof payload.dimPoints === 'number' ? payload.dimPoints : 1,
    isDiagnostic: payload.isDiagnostic === true,
    isPublished: payload.isPublished === undefined ? true : payload.isPublished === true,
    createdAt: typeof payload.createdAt === 'string' ? payload.createdAt : undefined,
  };
}

/* ------------------------------- Token saxlanğıcı ------------------------------- */

export type TokenScope = 'student' | 'admin';

function storageKey(scope: TokenScope): string {
  return scope === 'student' ? STUDENT_TOKEN_KEY : ADMIN_TOKEN_KEY;
}

export function readStoredToken(scope: TokenScope): string | null {
  try {
    return window.localStorage.getItem(storageKey(scope));
  } catch {
    return null;
  }
}

export function storeToken(scope: TokenScope, token: string | null): void {
  try {
    if (token) {
      window.localStorage.setItem(storageKey(scope), token);
    } else {
      window.localStorage.removeItem(storageKey(scope));
    }
  } catch {
    /* Gizli rejimdə localStorage əlçatan olmaya bilər — sessiya yaddaşda qalır. */
  }
}

/* ---------------------------------- API klient ---------------------------------- */

export const apiClient = {
  auth: {
    login: (payload: LoginInput): Promise<AuthResponse> =>
      request('/auth/login', {
        method: 'POST',
        body: { ...payload, platform: payload.platform ?? 'web' },
      }),

    sendVerification: (payload: {
      channel: 'email' | 'whatsapp';
      target: string;
      purpose: 'register' | 'login' | 'admin_login';
    }): Promise<{ sent: boolean }> =>
      request('/auth/send-verification', { method: 'POST', body: payload }),

    register: (payload: RegisterInput): Promise<AuthResponse> =>
      request('/auth/register', { method: 'POST', body: payload }),

    me: (token: string): Promise<UserProfile> => request('/auth/me', { token }),
  },

  dashboard: {
    summary: (token: string): Promise<DashboardSummaryDto> => request('/dashboard/summary', { token }),
  },

  curriculum: {
    subjects: (): Promise<SubjectSummary[]> => request('/curriculum/subjects'),

    roadmap: (subjectId: SubjectId): Promise<UnitWithTopics[]> =>
      request(`/curriculum/subjects/${subjectId}/roadmap`),

    cards: (topicId: string): Promise<LessonCardDto[]> =>
      request(`/curriculum/topics/${encodeURIComponent(topicId)}/cards`),

    questions: (topicId: string): Promise<QuestionPublicDto[]> =>
      request(`/curriculum/topics/${encodeURIComponent(topicId)}/questions`),

    checkQuestion: (questionId: string, answer: unknown): Promise<QuestionSolutionDto> =>
      request(`/curriculum/questions/${encodeURIComponent(questionId)}/check`, {
        method: 'POST',
        body: { answer },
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
  },

  exams: {
    list: (): Promise<ExamSummaryDto[]> => request('/exams'),

    start: (examId: string, token: string): Promise<ExamStartResponseDto> =>
      request(`/exams/${encodeURIComponent(examId)}/start`, { method: 'POST', token }),

    submit: (attemptId: string, payload: ExamSubmitInput, token: string): Promise<ExamResultDto> =>
      request(`/exams/attempts/${encodeURIComponent(attemptId)}/submit`, {
        method: 'POST',
        body: payload,
        token,
      }),
  },

  ai: {
    quota: (token: string): Promise<AiQuotaDto> => request('/ai/quota', { token }),

    tutor: (payload: AiTutorRequestInput, token: string): Promise<AiTutorResponseDto> =>
      request('/ai/tutor', { method: 'POST', body: payload, token, timeoutMs: AI_TIMEOUT_MS }),
  },

  billing: {
    status: async (token: string): Promise<BillingStatusDto> =>
      normalizeBilling(await request<unknown>('/billing/status', { token }), false),

    redeemPromo: async (code: string, token: string): Promise<BillingStatusDto> =>
      normalizeBilling(
        await request<unknown>('/billing/promo/redeem', {
          method: 'POST',
          body: { code: code.trim().toUpperCase() },
          token,
        }),
        true
      ),

    checkout: async (
      plan: 'pro_monthly' | 'pro_yearly',
      token: string
    ): Promise<{ checkoutUrl: string | null }> => {
      const payload = await request<unknown>('/billing/checkout', {
        method: 'POST',
        body: { plan, provider: 'web_card' },
        token,
      });
      const record = isRecord(payload) ? payload : {};
      return { checkoutUrl: typeof record.checkoutUrl === 'string' ? record.checkoutUrl : null };
    },
  },

  majors: {
    list: async (params: { examGroup?: ExamGroup; limit?: number } = {}): Promise<UniversityMajorDto[]> => {
      const query = new URLSearchParams();
      if (params.examGroup !== undefined) {
        query.set('examGroup', String(params.examGroup));
      }
      if (params.limit !== undefined) {
        query.set('limit', String(params.limit));
      }

      const suffix = query.toString().length > 0 ? `?${query.toString()}` : '';
      return toList<UniversityMajorDto>(
        await request<unknown>(`/majors${suffix}`),
        ['majors', 'items', 'data']
      );
    },
  },

  admin: {
    overview: (token: string): Promise<AdminOverviewDto> => request('/admin/overview', { token }),

    questions: async (token: string, params: { subjectId?: SubjectId } = {}): Promise<AdminQuestionRow[]> => {
      const suffix = params.subjectId ? `?subjectId=${params.subjectId}` : '';
      const payload = await request<unknown>(`/admin/questions${suffix}`, { token });

      return toList<unknown>(payload, ['questions', 'items', 'data'])
        .map((row, index) => normalizeAdminQuestion(row, index))
        .filter((row): row is AdminQuestionRow => row !== null);
    },

    createQuestion: (payload: AdminCreateQuestionInput, token: string): Promise<unknown> =>
      request('/admin/questions', { method: 'POST', body: payload, token }),
  },
};

export type ApiClient = typeof apiClient;
