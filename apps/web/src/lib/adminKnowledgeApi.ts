import type {
  AuthTokens,
  KnowledgeChunkDto,
  KnowledgeDocumentDto,
  KnowledgeDocumentStatus,
  KnowledgeSubjectSummaryDto,
  SubjectId,
  UserProfile,
} from '@biliklab/shared';
import { API_BASE_URL, ApiClientError } from './apiClient';

const ADMIN_SESSION_TOKEN_KEY = 'tusi.admin.knowledge.token';
const ADMIN_SESSION_NAME_KEY = 'tusi.admin.knowledge.name';
const DEFAULT_TIMEOUT_MS = 20000;
const UPLOAD_TIMEOUT_MS = 60000;

const ADMIN_ERROR_MESSAGES_AZ: Record<string, string> = {
  UNAUTHORIZED: 'Admin sessiyası bitib. Yenidən daxil olun.',
  FORBIDDEN: 'Bu hesabda admin icazəsi yoxdur.',
  ADMIN_REQUIRED: 'Bu panel yalnız admin hesabları üçündür.',
  INVALID_CREDENTIALS: 'E-poçt və ya şifrə yanlışdır.',
  RATE_LIMITED: 'Çox sayda uğursuz cəhd. Bir neçə dəqiqə gözləyin.',
  TURNSTILE_FAILED: 'Cloudflare təhlükəsizlik yoxlaması uğursuz oldu. Yenidən cəhd edin.',
  NOT_FOUND: 'Sənəd tapılmadı.',
  VALIDATION_ERROR: 'Göndərilən məlumatlar düzgün deyil.',
};

export interface AdminLoginInput {
  email: string;
  password: string;
  turnstileToken?: string;
}

export interface AdminLoginResponse {
  user: UserProfile;
  tokens: AuthTokens;
  turnstileEnforced?: boolean;
}

export interface KnowledgeDocumentDetailResponse {
  document: KnowledgeDocumentDto;
  chunks: KnowledgeChunkDto[];
}

export interface UploadKnowledgeDocumentInput {
  file: File;
  subjectId: SubjectId;
  title: string;
  clientExtractedText?: string | null;
}

export interface EditableChunkPayload {
  id?: string;
  content: string;
  sourceRef?: string;
  topicId?: string | null;
}

export interface VerifyKnowledgeDocumentInput {
  status: Extract<KnowledgeDocumentStatus, 'verified' | 'rejected' | 'draft'>;
  extractedText?: string;
  chunks?: EditableChunkPayload[];
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function parseErrorBody(payload: unknown, status: number): ApiClientError {
  if (isRecord(payload) && isRecord(payload.error)) {
    const rawCode = typeof payload.error.code === 'string' ? payload.error.code.toUpperCase() : 'HTTP_ERROR';
    const rawMessage = typeof payload.error.message === 'string' ? payload.error.message : '';
    const mapped = ADMIN_ERROR_MESSAGES_AZ[rawCode];
    return new ApiClientError(mapped ?? (rawMessage || 'Server xətası baş verdi.'), rawCode, status);
  }

  if (status === 401) {
    return new ApiClientError(ADMIN_ERROR_MESSAGES_AZ.UNAUTHORIZED, 'UNAUTHORIZED', 401);
  }
  if (status === 403) {
    return new ApiClientError(ADMIN_ERROR_MESSAGES_AZ.FORBIDDEN, 'FORBIDDEN', 403);
  }
  if (status === 429) {
    return new ApiClientError(ADMIN_ERROR_MESSAGES_AZ.RATE_LIMITED, 'RATE_LIMITED', 429);
  }

  return new ApiClientError('Server xətası. Bir az sonra yenidən cəhd edin.', 'HTTP_ERROR', status);
}

async function adminRequest<T>(
  path: string,
  options: {
    method?: 'GET' | 'POST' | 'PATCH' | 'DELETE';
    token?: string | null;
    jsonBody?: unknown;
    formData?: FormData;
    timeoutMs?: number;
  } = {}
): Promise<T> {
  const {
    method = 'GET',
    token,
    jsonBody,
    formData,
    timeoutMs = DEFAULT_TIMEOUT_MS,
  } = options;

  const controller = new AbortController();
  const timer = window.setTimeout(() => controller.abort(), timeoutMs);

  const headers: Record<string, string> = { Accept: 'application/json' };
  if (jsonBody !== undefined) {
    headers['Content-Type'] = 'application/json';
  }
  if (token) {
    headers.Authorization = `Bearer ${token}`;
  }

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, {
      method,
      headers,
      body: formData ?? (jsonBody !== undefined ? JSON.stringify(jsonBody) : undefined),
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
      throw parseErrorBody(payload, response.status);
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

/* --------------------- Sessiya yaddaşı (yalnız sessionStorage) --------------------- */

export function readAdminSessionToken(): string | null {
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function readAdminSessionName(): string | null {
  try {
    return window.sessionStorage.getItem(ADMIN_SESSION_NAME_KEY);
  } catch {
    return null;
  }
}

export function storeAdminSession(token: string | null, fullName?: string | null): void {
  try {
    if (token) {
      window.sessionStorage.setItem(ADMIN_SESSION_TOKEN_KEY, token);
      if (fullName) {
        window.sessionStorage.setItem(ADMIN_SESSION_NAME_KEY, fullName);
      }
    } else {
      window.sessionStorage.removeItem(ADMIN_SESSION_TOKEN_KEY);
      window.sessionStorage.removeItem(ADMIN_SESSION_NAME_KEY);
    }
  } catch {
    /* sessionStorage məhdud olduqda yaddaşda qalır */
  }
}

/* --------------------- Müştəri tərəfində yüngül mətn çıxarılması --------------------- */

const PLAIN_TEXT_EXTENSIONS = new Set(['txt', 'md', 'csv']);
const XML_ZIP_EXTENSIONS = new Set(['docx', 'xlsx']);

function getFileExtension(fileName: string): string {
  const parts = fileName.toLowerCase().split('.');
  return parts.length > 1 ? parts[parts.length - 1] ?? '' : '';
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&amp;/g, '&')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'");
}

function xmlToPlainText(xml: string, isWordXml: boolean): string {
  const withBreaks = isWordXml
    ? xml.replace(/<\/w:p>/g, '\n').replace(/<\/w:tr>/g, '\n').replace(/<w:tab\/>/g, '\t')
    : xml.replace(/<\/row>/g, '\n').replace(/<\/t>/g, ' ').replace(/<\/si>/g, '\n');

  const stripped = withBreaks.replace(/<[^>]+>/g, ' ');
  return decodeXmlEntities(stripped)
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

async function inflateRawBytes(compressed: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined') {
    return null;
  }

  try {
    const stream = new Blob([compressed as unknown as BlobPart])
      .stream()
      .pipeThrough(new DecompressionStream('deflate-raw'));
    const buffer = await new Response(stream).arrayBuffer();
    return new Uint8Array(buffer);
  } catch {
    return null;
  }
}

/**
 * `.docx` / `.xlsx` ZIP arxivinin lokal fayl başlıqlarından XML fayllarını oxuyur.
 * Data descriptor bayraqlı (bit 3) qeydlər və ya dəstəklənməyən sıxılma hallarında
 * xəta vermədən `null` qaytarır ki, çıxarmanı server tamamlasın.
 */
async function extractXmlEntriesFromZip(
  file: File,
  targetPrefixes: string[]
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const buffer = await file.arrayBuffer();
  const bytes = new Uint8Array(buffer);
  const view = new DataView(buffer);
  const decoder = new TextDecoder('utf-8');

  let offset = 0;
  while (offset + 30 <= bytes.length) {
    const signature = view.getUint32(offset, true);
    if (signature !== 0x04034b50) {
      break;
    }

    const flags = view.getUint16(offset + 6, true);
    const compression = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const nameLen = view.getUint16(offset + 26, true);
    const extraLen = view.getUint16(offset + 28, true);

    if ((flags & 0x08) !== 0 || compressedSize === 0xffffffff) {
      break;
    }

    const nameStart = offset + 30;
    const dataStart = nameStart + nameLen + extraLen;
    const dataEnd = dataStart + compressedSize;
    if (dataEnd > bytes.length) {
      break;
    }

    const entryName = decoder.decode(bytes.subarray(nameStart, nameStart + nameLen));
    const matchesTarget = targetPrefixes.some((prefix) => entryName.startsWith(prefix));

    if (matchesTarget) {
      const slice = bytes.subarray(dataStart, dataEnd);
      if (compression === 0) {
        result.set(entryName, decoder.decode(slice));
      } else if (compression === 8) {
        const inflated = await inflateRawBytes(slice);
        if (inflated) {
          result.set(entryName, decoder.decode(inflated));
        }
      }
    }

    offset = dataEnd;
  }

  return result;
}

/**
 * Fayldan brauzer tərəfində təhlükəsiz şəkildə ilkin mətn çıxarır.
 * Binar fayllarda (.pdf, .doc, .xls, şəkillər) və ya uğursuz oxumada heç vaxt çökmür — `null` qaytarır.
 */
export async function extractClientText(file: File): Promise<string | null> {
  try {
    const ext = getFileExtension(file.name);

    if (PLAIN_TEXT_EXTENSIONS.has(ext) || file.type.startsWith('text/')) {
      const text = (await file.text()).trim();
      return text.length > 0 ? text : null;
    }

    if (!XML_ZIP_EXTENSIONS.has(ext)) {
      return null;
    }

    // Çox böyük arxivləri brauzerdə yox, serverdə emal etmək daha təhlükəsizdir
    if (file.size > 12 * 1024 * 1024) {
      return null;
    }

    if (ext === 'docx') {
      const entries = await extractXmlEntriesFromZip(file, ['word/document.xml']);
      const docXml = entries.get('word/document.xml');
      if (!docXml) {
        return null;
      }
      const extracted = xmlToPlainText(docXml, true);
      return extracted.length > 0 ? extracted : null;
    }

    if (ext === 'xlsx') {
      const entries = await extractXmlEntriesFromZip(file, [
        'xl/sharedStrings.xml',
        'xl/worksheets/sheet',
      ]);
      const parts: string[] = [];
      const shared = entries.get('xl/sharedStrings.xml');
      if (shared) {
        const sharedText = xmlToPlainText(shared, false);
        if (sharedText) parts.push(sharedText);
      }
      for (const [name, xml] of entries.entries()) {
        if (name.startsWith('xl/worksheets/sheet') && name.endsWith('.xml')) {
          const sheetText = xmlToPlainText(xml, false);
          if (sheetText) parts.push(sheetText);
        }
      }
      const combined = parts.join('\n\n').trim();
      return combined.length > 0 ? combined : null;
    }

    return null;
  } catch {
    return null;
  }
}

/* --------------------- Typed Admin Knowledge API metodları --------------------- */

export interface TusiSettingsRevision {
  revision: number;
  teachingGuidance: string;
  changedAt: string | null;
  config?: TusiConfig;
}

export type TusiConfigValue = boolean | number | string | null | {
  [key: string]: TusiConfigValue;
};
export type TusiConfig = Record<string, TusiConfigValue>;
export interface TusiModelAvailability {
  gatewayConfigured: boolean;
  workersAiConfigured: boolean;
  defaultGatewayModel: string;
  defaultWorkersAiModel: string;
}

export interface TusiKnowledgePreview {
  matches: Array<{ id: string; subjectId: string; sourceRef: string; content: string }>;
  subjects: Array<{ id: SubjectId; title: string; documents: number; chunks: number }>;
  context: Array<{ label: string; description: string }>;
}

export const adminKnowledgeApi = {
  queueCodeWorkflow: (token: string, task: string, files: string[]) =>
    adminRequest<{ url: string }>('/admin/code-workflow', { method: 'POST', token, jsonBody: { task, files } }),
  getTusiSettings: (token: string) =>
    adminRequest<{
      current: TusiSettingsRevision;
      history: TusiSettingsRevision[];
      defaults: TusiSettingsRevision;
      modelAvailability: TusiModelAvailability;
      enforcement?: { systemGuard: string; responseGuard: string };
    }>('/admin/tusi-settings', { token }),
  updateTusiSettings: (token: string, teachingGuidance: string, expectedRevision: number, config?: TusiConfig) =>
    adminRequest<TusiSettingsRevision>('/admin/tusi-settings', {
      token, method: 'PATCH', jsonBody: { teachingGuidance, expectedRevision, config },
    }),
  previewTusiKnowledge: (token: string, query: string, config?: TusiConfig) =>
    adminRequest<TusiKnowledgePreview>('/admin/tusi-knowledge-preview', {
      token, method: 'POST', jsonBody: { query, config },
    }),
  previewTusiPrompt: (token: string, teachingGuidance: string, config: TusiConfig, mode: 'concept_qa' | 'hint', query: string) =>
    adminRequest<{ prompt: string }>('/admin/tusi-prompt-preview', {
      token, method: 'POST', jsonBody: { teachingGuidance, config, mode, query },
    }),
  askAssistant: (token: string, messages: Array<{ role: 'user' | 'assistant'; content: string }>, mode: 'chat' | 'research' | 'code', codeContext?: string): Promise<{ answer: string; searched: boolean; sources: Array<{title: string; url: string}>; suggestedLinks: string[]; knowledgeSources: Array<{id: string; sourceRef: string; subjectId: string}> }> =>
    adminRequest('/admin/assistant', { method: 'POST', token, jsonBody: { messages, mode, codeContext }, timeoutMs: 65000 }),
  adminLogin: (input: AdminLoginInput): Promise<AdminLoginResponse> => {
    const body: Record<string, string> = {
      email: input.email.trim(),
      password: input.password,
    };
    if (input.turnstileToken && input.turnstileToken.trim().length > 0) {
      body.turnstileToken = input.turnstileToken.trim();
    }
    return adminRequest<AdminLoginResponse>('/auth/admin-login', {
      method: 'POST',
      jsonBody: body,
    });
  },

  getSummary: (token: string): Promise<KnowledgeSubjectSummaryDto[]> =>
    adminRequest<KnowledgeSubjectSummaryDto[]>('/admin/knowledge/summary', { token }),

  listDocuments: (token: string, subjectId?: SubjectId): Promise<KnowledgeDocumentDto[]> => {
    const query = subjectId ? `?subjectId=${encodeURIComponent(subjectId)}` : '';
    return adminRequest<KnowledgeDocumentDto[]>(`/admin/knowledge/documents${query}`, { token });
  },

  getDocument: (token: string, id: string): Promise<KnowledgeDocumentDetailResponse> =>
    adminRequest<KnowledgeDocumentDetailResponse>(
      `/admin/knowledge/documents/${encodeURIComponent(id)}`,
      { token }
    ),

  uploadDocument: (
    token: string,
    input: UploadKnowledgeDocumentInput
  ): Promise<KnowledgeDocumentDetailResponse> => {
    const formData = new FormData();
    formData.append('file', input.file);
    formData.append('subjectId', input.subjectId);
    formData.append('title', input.title.trim());
    if (input.clientExtractedText && input.clientExtractedText.trim().length > 0) {
      formData.append('clientExtractedText', input.clientExtractedText.trim());
    }

    return adminRequest<KnowledgeDocumentDetailResponse>('/admin/knowledge/upload', {
      method: 'POST',
      token,
      formData,
      timeoutMs: UPLOAD_TIMEOUT_MS,
    });
  },

  verifyDocument: (
    token: string,
    id: string,
    body: VerifyKnowledgeDocumentInput
  ): Promise<KnowledgeDocumentDetailResponse> =>
    adminRequest<KnowledgeDocumentDetailResponse>(
      `/admin/knowledge/documents/${encodeURIComponent(id)}/verify`,
      {
        method: 'PATCH',
        token,
        jsonBody: body,
      }
    ),

  deleteDocument: (token: string, id: string): Promise<{ deleted: boolean }> =>
    adminRequest<{ deleted: boolean }>(
      `/admin/knowledge/documents/${encodeURIComponent(id)}`,
      {
        method: 'DELETE',
        token,
      }
    ),
};
