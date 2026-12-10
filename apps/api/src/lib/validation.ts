import type { Context } from 'hono';
import { z } from 'zod';
import { AppError } from './errors';

export async function parseJsonBody<S extends z.ZodTypeAny>(
  c: Context,
  schema: S
): Promise<z.infer<S>> {
  let raw: unknown;
  try {
    raw = await c.req.json();
  } catch {
    throw new AppError(400, 'INVALID_JSON', 'Sorğu gövdəsi düzgün JSON formatında deyil');
  }

  const parsed = schema.safeParse(raw);
  if (!parsed.success) {
    const firstIssue = parsed.error.issues[0];
    throw new AppError(
      400,
      'VALIDATION_ERROR',
      firstIssue?.message ?? 'Daxil edilən məlumatlar yanlışdır',
      parsed.error.flatten()
    );
  }

  return parsed.data;
}
