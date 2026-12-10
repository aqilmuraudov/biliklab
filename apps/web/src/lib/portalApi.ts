import type { ParentPortalReportDto } from '@biliklab/shared/types';
import type { ParentPortalSettingsInput } from '@biliklab/shared/schemas';
import { DEMO_PORTAL_TOKEN, buildDemoPortalReport } from './demoPortal';

const RAW_API_URL =
  import.meta.env.VITE_API_URL ??
  import.meta.env.VITE_API_BASE_URL ??
  'https://biliklab-api.muradov-hub.workers.dev/api/v1';

/** Cloudflare Workers API bazası (`/api/v1`), sondakı slaşlar təmizlənir. */
export const API_BASE_URL = RAW_API_URL.replace(/\/+$/, '');

const REQUEST_TIMEOUT_MS = 9000;

export type PortalDataSource = 'live' | 'demo';

export interface PortalReportResult {
  report: ParentPortalReportDto;
  source: PortalDataSource;
}

export class PortalApiError extends Error {
  readonly code: string;

  constructor(message: string, code: string) {
    super(message);
    this.name = 'PortalApiError';
    this.code = code;
  }
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}

function errorMessageOf(payload: unknown, fallback: string): string {
  if (isRecord(payload)) {
    const envelope = payload.error;
    if (isRecord(envelope) && typeof envelope.message === 'string') {
      return envelope.message;
    }
  }

  return fallback;
}

async function sendJson(path: string, init: RequestInit): Promise<unknown> {
  const controller = new AbortController();
  const timeout = window.setTimeout(() => controller.abort(), REQUEST_TIMEOUT_MS);

  try {
    const response = await fetch(`${API_BASE_URL}${path}`, { ...init, signal: controller.signal });
    const payload: unknown = await response.json().catch(() => null);

    if (!response.ok) {
      throw new PortalApiError(
        errorMessageOf(payload, 'Sorğu icra olunmadı. Bir az sonra yenidən cəhd edin.'),
        `HTTP_${response.status}`
      );
    }

    return payload;
  } catch (error) {
    if (error instanceof PortalApiError) {
      throw error;
    }

    throw new PortalApiError(
      'Serverə qoşulmaq mümkün olmadı. İnternet bağlantısını yoxlayın.',
      'NETWORK_ERROR'
    );
  } finally {
    window.clearTimeout(timeout);
  }
}

/**
 * `GET /parent/portal/:token` — valideyn hesabatı.
 * API əlçatmazdırsa və ya demo tokenlə sorğu göndərilibsə, real görünüşlü demo hesabat qaytarılır
 * (`source: 'demo'` → UI-da "Demo önizləmə" nişanı göstərilir).
 */
export async function fetchParentPortal(token: string): Promise<PortalReportResult> {
  try {
    const payload = await sendJson(`/parent/portal/${encodeURIComponent(token)}`, {
      method: 'GET',
      headers: { Accept: 'application/json' },
    });

    return { report: payload as ParentPortalReportDto, source: 'live' };
  } catch (error) {
    if (token === DEMO_PORTAL_TOKEN) {
      return { report: buildDemoPortalReport(), source: 'demo' };
    }

    if (error instanceof PortalApiError) {
      throw error;
    }

    throw new PortalApiError('Valideyn hesabatı yüklənmədi.', 'UNKNOWN');
  }
}

/**
 * `PATCH /parent/portal/:token/settings` — yalnız valideynin dəyişə bildiyi bildiriş ayarları.
 * Demo rejimində şəbəkə sorğusu göndərilmir (ayarlar yalnız önizləmədə yenilənir).
 */
export async function updateParentPortalSettings(
  token: string,
  input: ParentPortalSettingsInput
): Promise<PortalReportResult> {
  const payload = await sendJson(`/parent/portal/${encodeURIComponent(token)}/settings`, {
    method: 'PATCH',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  return { report: payload as ParentPortalReportDto, source: 'live' };
}
