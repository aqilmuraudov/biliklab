import {
  type KnowledgeChunkDto,
  type KnowledgeDocumentDto,
  type KnowledgeDocumentStatus,
  type KnowledgeSubjectSummaryDto,
  SUBJECT_IDS,
  SUBJECT_META,
  type SubjectId,
} from '@biliklab/shared';
import { and, asc, desc, eq, inArray, type SQL, sql } from 'drizzle-orm';
import { Hono, type Context } from 'hono';
import { z } from 'zod';
import * as schema from '../db/schema';
import { AppError } from '../lib/errors';
import {
  extractKnowledgeDocumentText,
  getKnowledgeFileExtension,
  isAllowedKnowledgeExtension,
  KNOWLEDGE_MAX_FILE_BYTES,
  normalizeExtractedText,
  resolveKnowledgeMimeType,
  sanitizeKnowledgeFileName,
  splitIntoSemanticChunks,
} from '../lib/text-extraction';
import { requireAllowedAdminOrigin } from '../lib/turnstile';
import { createDb, type Database } from '../lib/user-mapper';
import { parseJsonBody } from '../lib/validation';
import { requireAuth } from '../middleware/auth';
import { rateLimit } from '../middleware/rateLimit';
import type { AppEnv } from '../types/env';
import { requireAdmin } from './admin';

const CHUNK_MIN_CHARS = 600;
const CHUNK_MAX_CHARS = 900;
const CHUNK_INSERT_BATCH = 10;
const DOCUMENT_LIST_LIMIT = 200;
const MAX_EDITED_CHUNKS = 500;

const DOCUMENT_STATUSES = ['processing', 'draft', 'verified', 'rejected'] as const;
type DocumentStatusValue = (typeof DOCUMENT_STATUSES)[number];
const EDITABLE_STATUSES = ['verified', 'rejected', 'draft'] as const;

type KnowledgeDocumentRow = typeof schema.knowledgeDocuments.$inferSelect;
type KnowledgeChunkRow = typeof schema.knowledgeChunks.$inferSelect;

interface ChunkCounts {
  total: number;
  verified: number;
}

interface ChunkInsertInput {
  id?: string;
  content: string;
  sourceRef?: string;
  topicId?: string | null;
}

interface NormalizedUpload {
  fileName: string;
  mimeType: string;
  bytes?: Uint8Array;
  subjectId?: string;
  title?: string;
  contentText?: string;
  clientExtractedText?: string;
}

const jsonUploadSchema = z.object({
  subjectId: z.enum(SUBJECT_IDS),
  title: z.string().trim().max(200).optional(),
  fileName: z.string().trim().min(1, 'Fayl adı tələb olunur').max(200),
  mimeType: z.string().trim().max(160).optional(),
  contentText: z.string().max(400_000).optional(),
  imageBase64: z.string().max(14_000_000).optional(),
});

const verifyDocumentSchema = z.object({
  status: z.enum(EDITABLE_STATUSES),
  extractedText: z.string().max(400_000).optional(),
  chunks: z
    .array(
      z.object({
        id: z.string().trim().min(1).max(80).optional(),
        content: z.string().trim().min(1, 'Bilik hissəsi boş ola bilməz').max(4_000),
        sourceRef: z.string().trim().max(200).optional(),
        topicId: z.string().trim().max(80).nullable().optional(),
      })
    )
    .max(MAX_EDITED_CHUNKS)
    .optional(),
});

function isSubjectId(value: string): value is SubjectId {
  return (SUBJECT_IDS as readonly string[]).includes(value);
}

function toDocumentDto(row: KnowledgeDocumentRow, counts: ChunkCounts): KnowledgeDocumentDto {
  return {
    id: row.id,
    subjectId: row.subjectId as SubjectId,
    title: row.title,
    fileName: row.fileName,
    mimeType: row.mimeType,
    fileSize: row.fileSize,
    extractedText: row.extractedText,
    status: row.status as KnowledgeDocumentStatus,
    chunkCount: counts.total,
    verifiedChunkCount: counts.verified,
    verifiedAt: row.verifiedAt ?? null,
    createdAt: row.createdAt,
    updatedAt: row.updatedAt,
  };
}

function toChunkDto(row: KnowledgeChunkRow): KnowledgeChunkDto {
  return {
    id: row.id,
    documentId: row.documentId,
    subjectId: row.subjectId as SubjectId,
    topicId: row.topicId ?? null,
    chunkIndex: row.chunkIndex,
    content: row.content,
    sourceRef: row.sourceRef,
    isVerified: row.isVerified === 1,
    createdAt: row.createdAt,
  };
}

function stripExtension(fileName: string): string {
  const dotIndex = fileName.lastIndexOf('.');
  return dotIndex > 0 ? fileName.slice(0, dotIndex) : fileName;
}

function decodeBase64Payload(input: string): Uint8Array {
  const trimmed = input.trim();
  const base64 =
    trimmed.startsWith('data:') && trimmed.includes(',')
      ? trimmed.slice(trimmed.indexOf(',') + 1)
      : trimmed;

  let binary: string;
  try {
    binary = atob(base64);
  } catch {
    throw new AppError(400, 'INVALID_FILE_CONTENT', 'Fayl məzmunu düzgün base64 formatında deyil');
  }

  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index++) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

async function insertKnowledgeChunks(
  db: Database,
  documentId: string,
  subjectId: SubjectId,
  chunks: ChunkInsertInput[],
  isVerified: 0 | 1,
  nowIso: string
): Promise<void> {
  if (chunks.length === 0) {
    return;
  }

  for (let offset = 0; offset < chunks.length; offset += CHUNK_INSERT_BATCH) {
    const batch = chunks.slice(offset, offset + CHUNK_INSERT_BATCH);
    await db.insert(schema.knowledgeChunks).values(
      batch.map((chunk, index) => ({
        id: chunk.id ?? crypto.randomUUID(),
        documentId,
        subjectId,
        topicId: chunk.topicId ?? null,
        chunkIndex: offset + index,
        content: chunk.content,
        sourceRef: chunk.sourceRef ?? '',
        isVerified,
        createdAt: nowIso,
      }))
    );
  }
}

async function replaceKnowledgeChunks(
  db: Database,
  documentId: string,
  subjectId: SubjectId,
  chunks: ChunkInsertInput[],
  isVerified: 0 | 1,
  nowIso: string
): Promise<void> {
  await db
    .delete(schema.knowledgeChunks)
    .where(eq(schema.knowledgeChunks.documentId, documentId));
  await insertKnowledgeChunks(db, documentId, subjectId, chunks, isVerified, nowIso);
}

async function loadChunkCounts(
  db: Database,
  documentIds: string[]
): Promise<Map<string, ChunkCounts>> {
  const counts = new Map<string, ChunkCounts>();
  if (documentIds.length === 0) {
    return counts;
  }

  const rows = await db
    .select({
      documentId: schema.knowledgeChunks.documentId,
      total: sql<number>`COUNT(*)`,
      verified: sql<number>`COALESCE(SUM(${schema.knowledgeChunks.isVerified}), 0)`,
    })
    .from(schema.knowledgeChunks)
    .where(inArray(schema.knowledgeChunks.documentId, documentIds))
    .groupBy(schema.knowledgeChunks.documentId)
    .all();

  for (const row of rows) {
    counts.set(row.documentId, { total: row.total, verified: row.verified });
  }
  return counts;
}

async function loadDocumentDetail(
  db: Database,
  documentId: string
): Promise<{ document: KnowledgeDocumentDto; chunks: KnowledgeChunkDto[] }> {
  const row = await db
    .select()
    .from(schema.knowledgeDocuments)
    .where(eq(schema.knowledgeDocuments.id, documentId))
    .get();

  if (!row) {
    throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Sənəd tapılmadı');
  }

  const chunkRows = await db
    .select()
    .from(schema.knowledgeChunks)
    .where(eq(schema.knowledgeChunks.documentId, documentId))
    .orderBy(asc(schema.knowledgeChunks.chunkIndex))
    .all();

  return {
    document: toDocumentDto(row, {
      total: chunkRows.length,
      verified: chunkRows.filter((chunk) => chunk.isVerified === 1).length,
    }),
    chunks: chunkRows.map(toChunkDto),
  };
}

function readFormField(form: FormData, key: string): string | undefined {
  const value = form.get(key) as unknown as string | File | null;
  if (typeof value !== 'string') {
    return undefined;
  }
  const trimmed = value.trim();
  return trimmed.length > 0 ? trimmed : undefined;
}

async function readMultipartUpload(c: Context<AppEnv>): Promise<NormalizedUpload> {
  let form: FormData;
  try {
    form = await c.req.formData();
  } catch {
    throw new AppError(400, 'INVALID_UPLOAD', 'Fayl yükləmə sorğusu oxuna bilmədi');
  }

  const rawFile = form.get('file') as unknown as string | File | null;
  if (!rawFile || typeof rawFile === 'string') {
    throw new AppError(400, 'FILE_REQUIRED', 'Yüklənəcək fayl tələb olunur');
  }
  if (rawFile.size <= 0) {
    throw new AppError(400, 'EMPTY_FILE', 'Yüklənən fayl boşdur');
  }
  if (rawFile.size > KNOWLEDGE_MAX_FILE_BYTES) {
    throw new AppError(413, 'FILE_TOO_LARGE', 'Fayl 10 MB-dan böyük ola bilməz');
  }

  return {
    fileName: rawFile.name,
    mimeType: rawFile.type,
    bytes: new Uint8Array(await rawFile.arrayBuffer()),
    subjectId: readFormField(form, 'subjectId'),
    title: readFormField(form, 'title'),
    clientExtractedText: readFormField(form, 'clientExtractedText'),
  };
}

async function readJsonUpload(c: Context<AppEnv>): Promise<NormalizedUpload> {
  const input = await parseJsonBody(c, jsonUploadSchema);

  const bytes = input.imageBase64 ? decodeBase64Payload(input.imageBase64) : undefined;
  if (bytes && bytes.length > KNOWLEDGE_MAX_FILE_BYTES) {
    throw new AppError(413, 'FILE_TOO_LARGE', 'Fayl 10 MB-dan böyük ola bilməz');
  }

  return {
    fileName: input.fileName,
    mimeType: input.mimeType ?? '',
    bytes,
    subjectId: input.subjectId,
    title: input.title,
    contentText: input.contentText,
  };
}

export const knowledgeRoutes = new Hono<AppEnv>();

knowledgeRoutes.use(
  '*',
  rateLimit({ keyPrefix: 'admin-knowledge', limit: 40, windowSeconds: 60 })
);
knowledgeRoutes.use('/upload', rateLimit({ keyPrefix: 'admin-knowledge-upload', limit: 20, windowSeconds: 60 }));
knowledgeRoutes.use('*', requireAllowedAdminOrigin);
knowledgeRoutes.use('*', requireAuth, requireAdmin);

knowledgeRoutes.get('/summary', async (c) => {
  const db = createDb(c.env.DB);

  const [documentRows, chunkRows] = await Promise.all([
    db
      .select({
        subjectId: schema.knowledgeDocuments.subjectId,
        status: schema.knowledgeDocuments.status,
        count: sql<number>`COUNT(*)`,
      })
      .from(schema.knowledgeDocuments)
      .groupBy(schema.knowledgeDocuments.subjectId, schema.knowledgeDocuments.status)
      .all(),
    db
      .select({
        subjectId: schema.knowledgeChunks.subjectId,
        count: sql<number>`COUNT(*)`,
      })
      .from(schema.knowledgeChunks)
      .where(eq(schema.knowledgeChunks.isVerified, 1))
      .groupBy(schema.knowledgeChunks.subjectId)
      .all(),
  ]);

  const verifiedChunkCounts = new Map<string, number>();
  for (const row of chunkRows) {
    verifiedChunkCounts.set(row.subjectId, row.count);
  }

  const summary: KnowledgeSubjectSummaryDto[] = SUBJECT_IDS.map((subjectId) => {
    const subjectDocuments = documentRows.filter((row) => row.subjectId === subjectId);
    const totalDocuments = subjectDocuments.reduce((sum, row) => sum + row.count, 0);
    const verifiedDocuments = subjectDocuments
      .filter((row) => row.status === 'verified')
      .reduce((sum, row) => sum + row.count, 0);
    const draftDocuments = subjectDocuments
      .filter((row) => row.status === 'draft' || row.status === 'processing')
      .reduce((sum, row) => sum + row.count, 0);

    return {
      subjectId,
      nameAz: SUBJECT_META[subjectId].nameAz,
      totalDocuments,
      verifiedDocuments,
      draftDocuments,
      verifiedChunks: verifiedChunkCounts.get(subjectId) ?? 0,
    };
  });

  return c.json(summary, 200);
});

knowledgeRoutes.get('/documents', async (c) => {
  const db = createDb(c.env.DB);

  const subjectFilter = c.req.query('subjectId')?.trim();
  const statusFilter = c.req.query('status')?.trim();

  const filters: SQL[] = [];

  if (subjectFilter) {
    if (!isSubjectId(subjectFilter)) {
      throw new AppError(400, 'INVALID_SUBJECT', 'Fənn yalnız math, az_lang və ya english ola bilər');
    }
    filters.push(eq(schema.knowledgeDocuments.subjectId, subjectFilter));
  }

  if (statusFilter) {
    if (!(DOCUMENT_STATUSES as readonly string[]).includes(statusFilter)) {
      throw new AppError(
        400,
        'INVALID_STATUS',
        'Status yalnız processing, draft, verified və ya rejected ola bilər'
      );
    }
    filters.push(
      eq(schema.knowledgeDocuments.status, statusFilter as DocumentStatusValue)
    );
  }

  const rows = await db
    .select()
    .from(schema.knowledgeDocuments)
    .where(filters.length > 0 ? and(...filters) : undefined)
    .orderBy(desc(schema.knowledgeDocuments.createdAt))
    .limit(DOCUMENT_LIST_LIMIT)
    .all();

  const counts = await loadChunkCounts(
    db,
    rows.map((row) => row.id)
  );

  const documents = rows.map((row) =>
    toDocumentDto(row, counts.get(row.id) ?? { total: 0, verified: 0 })
  );

  return c.json(documents, 200);
});

knowledgeRoutes.get('/documents/:id', async (c) => {
  const db = createDb(c.env.DB);
  const detail = await loadDocumentDetail(db, c.req.param('id'));
  return c.json(detail, 200);
});

knowledgeRoutes.post('/upload', async (c) => {
  const db = createDb(c.env.DB);
  const userId = c.get('userId');

  const contentType = (c.req.header('content-type') ?? '').toLowerCase();
  const payload = contentType.includes('multipart/form-data')
    ? await readMultipartUpload(c)
    : await readJsonUpload(c);

  const subjectId = payload.subjectId?.trim();
  if (!subjectId || !isSubjectId(subjectId)) {
    throw new AppError(400, 'INVALID_SUBJECT', 'Fənn seçilməlidir (math, az_lang, english)');
  }

  const extension = getKnowledgeFileExtension(payload.fileName);
  if (!isAllowedKnowledgeExtension(extension)) {
    throw new AppError(
      400,
      'UNSUPPORTED_FILE_TYPE',
      'Fayl növü dəstəklənmir. İcazəli formatlar: pdf, doc, docx, xls, xlsx, csv, txt, md, jpg, jpeg, png, webp'
    );
  }

  const mimeType = resolveKnowledgeMimeType(extension, payload.mimeType);
  if (!mimeType) {
    throw new AppError(400, 'UNSUPPORTED_FILE_TYPE', 'Faylın MIME tipi icazəli deyil');
  }

  if (payload.bytes && payload.bytes.length > KNOWLEDGE_MAX_FILE_BYTES) {
    throw new AppError(413, 'FILE_TOO_LARGE', 'Fayl 10 MB-dan böyük ola bilməz');
  }

  const subjectRow = await db
    .select({ id: schema.subjects.id })
    .from(schema.subjects)
    .where(eq(schema.subjects.id, subjectId))
    .get();

  if (!subjectRow) {
    throw new AppError(400, 'SUBJECT_NOT_FOUND', 'Fənn bazada tapılmadı (seed yüklənməyib)');
  }

  const title = payload.title?.trim().slice(0, 200);
  const safeFileName = sanitizeKnowledgeFileName(payload.fileName);
  const documentId = crypto.randomUUID();
  const nowIso = new Date().toISOString();

  let r2Key: string | null = null;
  if (c.env.MEDIA && payload.bytes && payload.bytes.length > 0) {
    r2Key = `knowledge/${subjectId}/${documentId}-${safeFileName}`;
    await c.env.MEDIA.put(r2Key, payload.bytes, {
      httpMetadata: { contentType: mimeType },
    });
  }

  const extraction = await extractKnowledgeDocumentText({
    extension,
    mimeType,
    bytes: payload.bytes,
    text: payload.contentText,
    clientExtractedText: payload.clientExtractedText ?? payload.contentText,
    ai: c.env.AI,
  });

  const chunkContents = extraction.text
    ? splitIntoSemanticChunks(extraction.text, {
        minChars: CHUNK_MIN_CHARS,
        maxChars: CHUNK_MAX_CHARS,
      })
    : [];

  await db.insert(schema.knowledgeDocuments).values({
    id: documentId,
    subjectId,
    title: title || stripExtension(safeFileName),
    fileName: safeFileName,
    mimeType,
    fileSize: payload.bytes?.length ?? payload.contentText?.length ?? 0,
    r2Key,
    extractedText: extraction.text,
    status: 'draft',
    uploadedBy: userId,
    createdAt: nowIso,
    updatedAt: nowIso,
  });

  await insertKnowledgeChunks(
    db,
    documentId,
    subjectId,
    chunkContents.map((content, index) => ({
      content,
      sourceRef: `${safeFileName} · hissə ${index + 1}`,
      topicId: null,
    })),
    0,
    nowIso
  );

  const detail = await loadDocumentDetail(db, documentId);

  return c.json(
    {
      document: detail.document,
      chunks: detail.chunks,
      extractionMethod: extraction.method,
      note:
        extraction.note ??
        (chunkContents.length === 0
          ? 'Mətn tapılmadı: sənəd qaralama kimi saxlanıldı, mətni əl ilə əlavə edin.'
          : undefined),
    },
    201
  );
});

knowledgeRoutes.patch('/documents/:id/verify', async (c) => {
  const db = createDb(c.env.DB);
  const documentId = c.req.param('id');
  const userId = c.get('userId');
  const input = await parseJsonBody(c, verifyDocumentSchema);

  const document = await db
    .select()
    .from(schema.knowledgeDocuments)
    .where(eq(schema.knowledgeDocuments.id, documentId))
    .get();

  if (!document) {
    throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Sənəd tapılmadı');
  }

  const subjectId = document.subjectId as SubjectId;
  const nowIso = new Date().toISOString();
  const isVerified: 0 | 1 = input.status === 'verified' ? 1 : 0;

  const nextText =
    input.extractedText !== undefined
      ? normalizeExtractedText(input.extractedText)
      : document.extractedText;
  const textChanged =
    input.extractedText !== undefined && nextText !== document.extractedText;

  if (input.status === 'verified' && nextText.trim().length === 0) {
    throw new AppError(
      400,
      'KNOWLEDGE_TEXT_REQUIRED',
      'Təsdiqləmək üçün sənəd mətni lazımdır. Mətni əlavə edin və ya mətn çıxarıla bilən fayl yükləyin.'
    );
  }

  if (input.chunks !== undefined) {
    await replaceKnowledgeChunks(
      db,
      documentId,
      subjectId,
      input.chunks.map((chunk) => ({
        id: chunk.id,
        content: chunk.content,
        sourceRef: chunk.sourceRef ?? document.fileName,
        topicId: chunk.topicId ?? null,
      })),
      isVerified,
      nowIso
    );
  } else if (textChanged) {
    const regenerated = splitIntoSemanticChunks(nextText, {
      minChars: CHUNK_MIN_CHARS,
      maxChars: CHUNK_MAX_CHARS,
    });
    await replaceKnowledgeChunks(
      db,
      documentId,
      subjectId,
      regenerated.map((content, index) => ({
        content,
        sourceRef: `${document.fileName} · hissə ${index + 1}`,
        topicId: null,
      })),
      isVerified,
      nowIso
    );
  } else {
    await db
      .update(schema.knowledgeChunks)
      .set({ isVerified })
      .where(eq(schema.knowledgeChunks.documentId, documentId));
  }

  await db
    .update(schema.knowledgeDocuments)
    .set({
      status: input.status,
      extractedText: nextText,
      verifiedBy: userId,
      verifiedAt: input.status === 'verified' ? nowIso : null,
      updatedAt: nowIso,
    })
    .where(eq(schema.knowledgeDocuments.id, documentId));

  const detail = await loadDocumentDetail(db, documentId);
  return c.json(detail, 200);
});

knowledgeRoutes.delete('/documents/:id', async (c) => {
  const db = createDb(c.env.DB);
  const documentId = c.req.param('id');

  const document = await db
    .select({ id: schema.knowledgeDocuments.id, r2Key: schema.knowledgeDocuments.r2Key })
    .from(schema.knowledgeDocuments)
    .where(eq(schema.knowledgeDocuments.id, documentId))
    .get();

  if (!document) {
    throw new AppError(404, 'DOCUMENT_NOT_FOUND', 'Sənəd tapılmadı');
  }

  if (document.r2Key && c.env.MEDIA) {
    try {
      await c.env.MEDIA.delete(document.r2Key);
    } catch (err) {
      console.error('Failed to remove knowledge object from R2:', err);
    }
  }

  await db
    .delete(schema.knowledgeChunks)
    .where(eq(schema.knowledgeChunks.documentId, documentId));
  await db.delete(schema.knowledgeDocuments).where(eq(schema.knowledgeDocuments.id, documentId));

  return c.json({ deleted: true }, 200);
});
