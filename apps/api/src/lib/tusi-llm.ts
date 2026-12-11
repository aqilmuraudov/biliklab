import type { Env } from '../types/env';

/**
 * Tusi-nin AI provayderi ilə birbaşa danışıq qatı.
 *
 * `AI_GATEWAY_URL` OpenAI-uyğun baza ünvandır (məs. `https://api.mistral.ai`).
 * Repetitor axını (`routes/ai.ts`) öz vəziyyət maşını ilə işləyir; bu fayl isə
 * köməkçi axınlar üçün sadə, tək çağırışlı funksiyalar verir: mətn, OCR və
 * səs transkripsiyası.
 */

export interface ChatMessage {
  role: 'system' | 'user' | 'assistant';
  content: string;
}

export interface ChatResult {
  text: string;
  model: string;
  inputTokens: number;
  outputTokens: number;
}

export interface ChatOptions {
  messages: ChatMessage[];
  model?: string;
  temperature?: number;
  maxTokens?: number;
  /** JSON cavab rejimi — model `response_format: json_object` dəstəkləyirsə. */
  json?: boolean;
  timeoutMs?: number;
}

interface OpenAiChoice {
  message?: { content?: string | null };
}

interface OpenAiPayload {
  model?: string;
  choices?: OpenAiChoice[];
  usage?: { prompt_tokens?: number; completion_tokens?: number };
}

/** Gateway baza ünvanı — sonda `/v1` və ya `/chat/completions` olsa da təmizlənir. */
export function aiBaseUrl(env: Env): string | null {
  const raw = env.AI_GATEWAY_URL?.trim();
  if (!raw) return null;
  const base = raw
    .replace(/\/+$/, '')
    .replace(/\/chat\/completions$/i, '')
    .replace(/\/v1$/i, '');
  return base || null;
}

export function isTusiLlmConfigured(env: Env): boolean {
  return Boolean(aiBaseUrl(env) && env.AI_API_KEY?.trim());
}

function authHeaders(env: Env): Record<string, string> {
  return {
    Authorization: `Bearer ${env.AI_API_KEY?.trim() ?? ''}`,
  };
}

export async function tusiChat(env: Env, options: ChatOptions): Promise<ChatResult | null> {
  const base = aiBaseUrl(env);
  if (!base || !env.AI_API_KEY?.trim()) return null;

  const body: Record<string, unknown> = {
    model: options.model ?? env.AI_COACH_MODEL?.trim() ?? env.AI_MODEL?.trim() ?? 'mistral-small-latest',
    messages: options.messages,
    temperature: options.temperature ?? 0.4,
    max_tokens: options.maxTokens ?? 700,
  };
  if (options.json) {
    body.response_format = { type: 'json_object' };
  }

  try {
    const response = await fetch(`${base}/v1/chat/completions`, {
      method: 'POST',
      headers: { ...authHeaders(env), 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(options.timeoutMs ?? 25_000),
    });

    if (!response.ok) {
      console.warn('Tusi LLM error status:', response.status);
      return null;
    }

    const payload = (await response.json()) as OpenAiPayload;
    const text = payload.choices?.[0]?.message?.content?.trim();
    if (!text) return null;

    return {
      text,
      model: payload.model?.trim() || String(body.model),
      inputTokens: payload.usage?.prompt_tokens ?? 0,
      outputTokens: payload.usage?.completion_tokens ?? 0,
    };
  } catch (error) {
    console.warn('Tusi LLM request failed:', error);
    return null;
  }
}

interface OcrPage {
  markdown?: string;
}

interface OcrPayload {
  pages?: OcrPage[];
}

/** Şəkildən mətni sətir-sətir çıxarır (əlyazma daxil). */
export async function tusiOcr(
  env: Env,
  imageBase64: string,
  mimeType: string
): Promise<string | null> {
  const base = aiBaseUrl(env);
  if (!base || !env.AI_API_KEY?.trim()) return null;

  try {
    const response = await fetch(`${base}/v1/ocr`, {
      method: 'POST',
      headers: { ...authHeaders(env), 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model: env.AI_OCR_MODEL?.trim() || 'mistral-ocr-4',
        document: {
          type: 'image_url',
          image_url: `data:${mimeType};base64,${imageBase64}`,
        },
      }),
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      console.warn('Tusi OCR error status:', response.status);
      return null;
    }

    const payload = (await response.json()) as OcrPayload;
    const text = (payload.pages ?? [])
      .map((page) => page.markdown?.trim() ?? '')
      .filter(Boolean)
      .join('\n\n')
      .trim();
    return text || null;
  } catch (error) {
    console.warn('Tusi OCR request failed:', error);
    return null;
  }
}

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  return bytes;
}

/** Səs yazısını mətnə çevirir. */
export async function tusiTranscribe(
  env: Env,
  audioBase64: string,
  mimeType: string,
  filename = 'answer.m4a'
): Promise<string | null> {
  const base = aiBaseUrl(env);
  if (!base || !env.AI_API_KEY?.trim()) return null;

  try {
    const form = new FormData();
    form.append('model', env.AI_TRANSCRIBE_MODEL?.trim() || 'voxtral-mini-transcribe-3');
    form.append('file', new Blob([base64ToBytes(audioBase64)], { type: mimeType }), filename);

    const response = await fetch(`${base}/v1/audio/transcriptions`, {
      method: 'POST',
      headers: authHeaders(env),
      body: form,
      signal: AbortSignal.timeout(30_000),
    });

    if (!response.ok) {
      console.warn('Tusi transcription error status:', response.status);
      return null;
    }

    const payload = (await response.json()) as { text?: string };
    const text = payload.text?.trim();
    return text || null;
  } catch (error) {
    console.warn('Tusi transcription failed:', error);
    return null;
  }
}

/**
 * Model cavabından JSON ayırır. Cavab bəzən kod blokuna salınır və ya önündə
 * qısa cümlə olur — hər iki hal üçün etibarlı çıxarış.
 */
export function extractJsonObject<T>(raw: string | null | undefined): T | null {
  if (!raw) return null;
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : raw).trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1)) as T;
  } catch {
    return null;
  }
}
