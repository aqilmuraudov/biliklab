import type { SubjectId } from '@biliklab/shared';
import { API_BASE_URL, ApiClientError } from './apiClient';

const DEFAULT_TIMEOUT_MS = 20000;

const ADMIN_DATA_ERROR_MESSAGES_AZ: Record<string, string> = {
  UNAUTHORIZED: 'Admin sessiyası bitib. Yenidən daxil olun.',
  FORBIDDEN: 'Bu hesabda admin icazəsi yoxdur.',
  ADMIN_REQUIRED: 'Bu panel yalnız admin hesabları üçündür.',
  NOT_FOUND: 'Qeyd tapılmadı.',
  VALIDATION_ERROR: 'Daxil edilən məlumatlar düzgün deyil.',
  RATE_LIMITED: 'Çox sayda sorğu. Bir az sonra yenidən cəhd edin.',
};

type DataMethod = 'GET' | 'POST' | 'PATCH' | 'DELETE';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseDataError(payload: unknown, status: number): ApiClientError {
  if (isRecord(payload) && isRecord(payload.error)) {
    const code = typeof payload.error.code === 'string' ? payload.error.code.toUpperCase() : 'HTTP_ERROR';
    const message = typeof payload.error.message === 'string' ? payload.error.message : '';
    return new ApiClientError(
      ADMIN_DATA_ERROR_MESSAGES_AZ[code] ?? (message || 'Server xətası baş verdi.'),
      code,
      status
    );
  }

  if (status === 401) {
    return new ApiClientError(
      ADMIN_DATA_ERROR_MESSAGES_AZ.UNAUTHORIZED ?? 'Sessiya bitdi.',
      'UNAUTHORIZED',
      401
    );
  }
  if (status === 403) {
    return new ApiClientError(
      ADMIN_DATA_ERROR_MESSAGES_AZ.FORBIDDEN ?? 'İcazə yoxdur.',
      'FORBIDDEN',
      403
    );
  }

  return new ApiClientError('Server xətası. Bir az sonra yenidən cəhd edin.', 'HTTP_ERROR', status);
}

async function dataRequest<T>(
  path: string,
  options: { token: string; method?: DataMethod; jsonBody?: unknown; timeoutMs?: number }
): Promise<T> {
  const { token, method = 'GET', jsonBody, timeoutMs = DEFAULT_TIMEOUT_MS } = options;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = {
    Accept: 'application/json',
    Authorization: `Bearer ${token}`,
  };
  if (jsonBody !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: jsonBody === undefined ? undefined : JSON.stringify(jsonBody),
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
      throw parseDataError(payload, response.status);
    }

    return payload as T;
  } catch (error) {
    if (error instanceof ApiClientError) {
      throw error;
    }
    if (error instanceof Error && error.name === 'AbortError') {
      throw new ApiClientError('Sorğu vaxtı bitdi. İnternet bağlantısını yoxlayın.', 'TIMEOUT', 408);
    }
    throw new ApiClientError(
      'Serverə qoşulmaq alınmadı. İnternet bağlantısını yoxlayıb yenidən cəhd edin.',
      'NETWORK_ERROR',
      0
    );
  } finally {
    window.clearTimeout(timer);
  }
}

/** `{ items: [...] }` və ya birbaşa massiv qaytaran cavabları eyni formaya salır. */
function listOf<T>(payload: unknown, key = 'items'): T[] {
  if (Array.isArray(payload)) {
    return payload as T[];
  }
  if (isRecord(payload) && Array.isArray(payload[key])) {
    return payload[key] as T[];
  }
  return [];
}

function toQuery(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === '') continue;
    search.set(key, String(value));
  }
  const query = search.toString();
  return query.length > 0 ? `?${query}` : '';
}

/* --------------------------------- Tiplər --------------------------------- */

export type AdminDataRole = 'student' | 'editor' | 'admin';
export type AdminDataPlan = 'free' | 'pro_monthly' | 'pro_yearly';
export type LessonCardType = 'concept' | 'formula' | 'example' | 'tip' | 'checkpoint';

export interface AdminDataUser {
  id: string;
  studentUid: string;
  fullName: string;
  email?: string | null;
  phone?: string | null;
  grade?: number;
  examGroup?: number;
  role: AdminDataRole;
  streakDays?: number;
  totalXp?: number;
  createdAt?: string;
  activePlan: AdminDataPlan;
  subscriptionExpiresAt?: string | null;
}

export interface AdminDataUserPatch {
  role?: AdminDataRole;
  grade?: number;
  examGroup?: number;
  proDays?: number | null;
}

export interface AdminDataPromo {
  userId: string;
  studentUid: string;
  fullName: string;
  code: string;
  redeemedAt: string;
}

export interface AdminDataUnit {
  id: string;
  subjectId: SubjectId;
  titleAz: string;
}

export interface AdminDataTopic {
  id: string;
  unitId: string;
  subjectId: SubjectId;
  titleAz: string;
  slug: string;
  summaryAz?: string | null;
  difficulty?: number;
  estimatedMinutes?: number;
  isFreePreview?: boolean;
  isPublished?: boolean;
  sortOrder?: number;
  lessonCardCount?: number;
  questionCount?: number;
}

export interface AdminDataTopicInput {
  subjectId: SubjectId;
  unitId: string;
  titleAz: string;
  summaryAz?: string;
  difficulty?: number;
  estimatedMinutes?: number;
  isFreePreview?: boolean;
  isPublished?: boolean;
}

export type AdminDataTopicPatch = Partial<Omit<AdminDataTopicInput, 'subjectId' | 'unitId'>>;

export interface AdminDataLessonCard {
  id: string;
  topicId: string;
  cardType: LessonCardType;
  titleAz: string;
  bodyMarkdown: string;
  sortOrder?: number;
}

export interface AdminDataLessonCardInput {
  cardType: LessonCardType;
  titleAz: string;
  bodyMarkdown: string;
  sortOrder?: number;
}

export type AdminDataLessonCardPatch = Partial<AdminDataLessonCardInput>;

export type QuestionType = 'mcq' | 'open_numeric' | 'open_multi' | 'matching' | 'open_structured';

export interface AdminDataQuestion {
  id: string;
  subjectId: SubjectId;
  topicId: string;
  grade?: number;
  examStage?: string;
  questionType?: QuestionType | string;
  difficulty?: number;
  promptMarkdown: string;
  optionsJson?: string | null;
  correctAnswerJson?: string;
  solutionStepsJson?: string | null;
  isDiagnostic?: boolean;
  isPublished?: boolean;
  isVerified?: boolean;
  createdAt?: string;
}

export interface AdminDataQuestionInput {
  subjectId: SubjectId;
  topicId: string;
  grade?: number;
  examStage?: string;
  questionType?: QuestionType;
  difficulty?: number;
  promptMarkdown: string;
  optionsJson?: string;
  correctAnswerJson: string;
  solutionStepsJson?: string;
  isPublished?: boolean;
}

export type AdminDataQuestionPatch = Partial<
  Pick<
    AdminDataQuestionInput,
    'promptMarkdown' | 'difficulty' | 'optionsJson' | 'correctAnswerJson' | 'solutionStepsJson'
  >
> & { isPublished?: boolean; isVerified?: boolean };

export interface AdminDataTopicList {
  items: AdminDataTopic[];
  units: AdminDataUnit[];
}

/* ------------------------------ API metodları ------------------------------ */

export const adminDataApi = {
  listUsers: async (token: string, params: { q?: string; limit?: number } = {}) => ({
    items: listOf<AdminDataUser>(
      await dataRequest<unknown>(`/admin/data/users${toQuery({ q: params.q, limit: params.limit })}`, {
        token,
      })
    ),
  }),

  updateUser: (token: string, id: string, body: AdminDataUserPatch) =>
    dataRequest<{ updated: true; id: string }>(
      `/admin/data/users/${encodeURIComponent(id)}`,
      { token, method: 'PATCH', jsonBody: body }
    ),

  listPromos: async (token: string) => ({
    items: listOf<AdminDataPromo>(await dataRequest<unknown>('/admin/data/promos', { token })),
  }),

  listTopics: async (token: string, subjectId?: SubjectId): Promise<AdminDataTopicList> => {
    const payload = await dataRequest<unknown>(`/admin/data/topics${toQuery({ subjectId })}`, { token });
    return {
      items: listOf<AdminDataTopic>(payload, 'items'),
      units: listOf<AdminDataUnit>(payload, 'units'),
    };
  },

  createTopic: (token: string, body: AdminDataTopicInput) =>
    dataRequest<{ id: string; created: true }>('/admin/data/topics', {
      token,
      method: 'POST',
      jsonBody: body,
    }),

  updateTopic: (token: string, id: string, body: AdminDataTopicPatch) =>
    dataRequest<{ id: string; updated: true }>(`/admin/data/topics/${encodeURIComponent(id)}`, {
      token,
      method: 'PATCH',
      jsonBody: body,
    }),

  deleteTopic: (token: string, id: string) =>
    dataRequest<{ id: string; deleted: true }>(`/admin/data/topics/${encodeURIComponent(id)}`, {
      token,
      method: 'DELETE',
    }),

  listLessonCards: async (token: string, topicId: string) => ({
    items: listOf<AdminDataLessonCard>(
      await dataRequest<unknown>(
        `/admin/data/topics/${encodeURIComponent(topicId)}/lesson-cards`,
        { token }
      )
    ),
  }),

  createLessonCard: (token: string, topicId: string, body: AdminDataLessonCardInput) =>
    dataRequest<{ id: string; created: true }>(
      `/admin/data/topics/${encodeURIComponent(topicId)}/lesson-cards`,
      { token, method: 'POST', jsonBody: body }
    ),

  updateLessonCard: (token: string, id: string, body: AdminDataLessonCardPatch) =>
    dataRequest<{ id: string; updated: true }>(`/admin/data/lesson-cards/${encodeURIComponent(id)}`, {
      token,
      method: 'PATCH',
      jsonBody: body,
    }),

  deleteLessonCard: (token: string, id: string) =>
    dataRequest<{ id: string; deleted: true }>(`/admin/data/lesson-cards/${encodeURIComponent(id)}`, {
      token,
      method: 'DELETE',
    }),

  listQuestions: async (
    token: string,
    params: { subjectId?: SubjectId; topicId?: string; q?: string; limit?: number } = {}
  ) => ({
    items: listOf<AdminDataQuestion>(
      await dataRequest<unknown>(
        `/admin/data/questions${toQuery({
          subjectId: params.subjectId,
          topicId: params.topicId,
          q: params.q,
          limit: params.limit,
        })}`,
        { token }
      )
    ),
  }),

  createQuestion: (token: string, body: AdminDataQuestionInput) =>
    dataRequest<{ id: string; created: true }>('/admin/data/questions', {
      token,
      method: 'POST',
      jsonBody: body,
    }),

  updateQuestion: (token: string, id: string, body: AdminDataQuestionPatch) =>
    dataRequest<{ id: string; updated: true }>(`/admin/data/questions/${encodeURIComponent(id)}`, {
      token,
      method: 'PATCH',
      jsonBody: body,
    }),

  deleteQuestion: (token: string, id: string) =>
    dataRequest<{ id: string; deleted: true }>(`/admin/data/questions/${encodeURIComponent(id)}`, {
      token,
      method: 'DELETE',
    }),
};
