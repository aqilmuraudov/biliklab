export interface WorkersAiBinding {
  run(
    model: string,
    inputs:
      | {
          messages: Array<{ role: 'system' | 'user' | 'assistant'; content: string }>;
          max_tokens?: number;
          temperature?: number;
        }
      | {
          prompt: string;
          image?: number[];
          max_tokens?: number;
        }
  ): Promise<{
    response?: string;
    description?: string;
    choices?: Array<{ message?: { content?: string | null } }>;
  }>;
}

export interface Env {
  DB: D1Database;
  KV: KVNamespace;
  MEDIA?: R2Bucket;
  AI?: WorkersAiBinding;
  ENVIRONMENT: string;
  JWT_SECRET: string;
  APP_URL: string;
  WHATSAPP_BOT_NUMBER: string;
  ALLOWED_ORIGINS?: string;
  ADMIN_ALLOWED_ORIGINS?: string;
  TURNSTILE_SECRET_KEY?: string;
  MAIL_FROM?: string;
  MAIL_API_URL?: string;
  MAIL_API_KEY?: string;
  WHATSAPP_ACCESS_TOKEN?: string;
  WHATSAPP_PHONE_NUMBER_ID?: string;
  AI_GATEWAY_URL?: string;
  AI_API_KEY?: string;
  MISTRAL_RESEARCH_API_KEY?: string;
  MISTRAL_RESEARCH_MODEL?: string;
  ADMIN_CODE_MODEL?: string;
  CODE_WORKER_GITHUB_TOKEN?: string;
  AI_MODEL?: string;
  AI_FALLBACK_MODEL?: string;
  AI_COACH_MODEL?: string;
  AI_OCR_MODEL?: string;
  AI_TRANSCRIBE_MODEL?: string;
  WHATSAPP_APP_SECRET?: string;
  WHATSAPP_VERIFY_TOKEN?: string;
  GOOGLE_CLIENT_ID?: string;
  GOOGLE_CLIENT_SECRET?: string;
  EXAM_DATE?: string;
}

export interface AppVariables {
  userId: string;
  studentUid: string;
  role: 'student' | 'editor' | 'admin';
}

export type AppEnv = {
  Bindings: Env;
  Variables: AppVariables;
};
