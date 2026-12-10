import type { WorkersAiBinding } from '../types/env';

export const KNOWLEDGE_MAX_FILE_BYTES = 10 * 1024 * 1024;
const MAX_EXTRACTED_TEXT_CHARS = 400_000;
const MAX_VISION_IMAGE_BYTES = 4 * 1024 * 1024;
const MAX_ZIP_ENTRY_BYTES = 8 * 1024 * 1024;

export const KNOWLEDGE_ALLOWED_EXTENSIONS = [
  'pdf',
  'doc',
  'docx',
  'xls',
  'xlsx',
  'csv',
  'txt',
  'md',
  'jpg',
  'jpeg',
  'png',
  'webp',
] as const;

export type KnowledgeExtension = (typeof KNOWLEDGE_ALLOWED_EXTENSIONS)[number];

const EXTENSION_MIME_TYPES: Record<KnowledgeExtension, string[]> = {
  pdf: ['application/pdf'],
  doc: ['application/msword'],
  docx: ['application/vnd.openxmlformats-officedocument.wordprocessingml.document'],
  xls: ['application/vnd.ms-excel'],
  xlsx: ['application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'],
  csv: ['text/csv', 'application/csv', 'text/plain'],
  txt: ['text/plain'],
  md: ['text/markdown', 'text/x-markdown', 'text/plain'],
  jpg: ['image/jpeg'],
  jpeg: ['image/jpeg'],
  png: ['image/png'],
  webp: ['image/webp'],
};

const EXTENSION_FALLBACK_MIME: Record<KnowledgeExtension, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  csv: 'text/csv',
  txt: 'text/plain',
  md: 'text/markdown',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg',
  png: 'image/png',
  webp: 'image/webp',
};

const IMAGE_EXTENSIONS = new Set<KnowledgeExtension>(['jpg', 'jpeg', 'png', 'webp']);
const PLAIN_TEXT_EXTENSIONS = new Set<KnowledgeExtension>(['txt', 'md', 'csv']);
const OFFICE_EXTENSIONS = new Set<KnowledgeExtension>(['pdf', 'doc', 'docx', 'xls', 'xlsx']);

const VISION_MODEL = '@cf/meta/llama-3.2-11b-vision-instruct';
const VISION_PROMPT =
  'Extract all text, math formulas, questions, and answer options from this educational page accurately in Azerbaijani/English. Return clean plain text only.';

export function isAllowedKnowledgeExtension(value: string): value is KnowledgeExtension {
  return (KNOWLEDGE_ALLOWED_EXTENSIONS as readonly string[]).includes(value);
}

export function getKnowledgeFileExtension(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? '';
  const dotIndex = base.lastIndexOf('.');
  if (dotIndex <= 0 || dotIndex === base.length - 1) {
    return '';
  }
  return base.slice(dotIndex + 1).toLowerCase();
}

/**
 * Returns the canonical MIME type for an allowed extension, or `null` when the browser-declared
 * type is not part of that extension's allowlist.
 */
export function resolveKnowledgeMimeType(
  extension: KnowledgeExtension,
  providedMimeType: string | undefined
): string | null {
  const provided = providedMimeType?.trim().toLowerCase() ?? '';
  if (!provided || provided === 'application/octet-stream') {
    return EXTENSION_FALLBACK_MIME[extension];
  }

  const allowed = EXTENSION_MIME_TYPES[extension];
  if (!allowed.includes(provided)) {
    return null;
  }
  return provided;
}

/**
 * Strips path traversal, control characters and unsafe symbols from an uploaded file name.
 */
export function sanitizeKnowledgeFileName(fileName: string): string {
  const base = fileName.split(/[\\/]/).pop() ?? '';
  const withoutControl = base.replace(/[\u0000-\u001F\u007F]/g, '');
  const withoutTraversal = withoutControl.replace(/\.{2,}/g, '.');
  const safe = withoutTraversal
    .replace(/[^\p{L}\p{N}._ -]+/gu, '_')
    .replace(/\s+/g, ' ')
    .trim();
  const trimmed = safe.replace(/^[.\s]+/, '').replace(/[.\s]+$/, '');

  if (!trimmed) {
    return 'fayl';
  }
  if (trimmed.length <= 120) {
    return trimmed;
  }

  const dotIndex = trimmed.lastIndexOf('.');
  const extension = dotIndex > 0 ? trimmed.slice(dotIndex) : '';
  const headLength = Math.max(1, 120 - extension.length);
  return `${trimmed.slice(0, headLength)}${extension}`;
}

/**
 * Collapses whitespace noise produced by PDF/XML/OCR extraction and caps the payload size.
 */
export function normalizeExtractedText(text: string): string {
  const normalized = text
    .replace(/\r\n?/g, '\n')
    .replace(/[\u0000-\u0008\u000B\u000C\u000E-\u001F\u007F]/g, ' ')
    .replace(/\t+/g, ' ')
    .replace(/[ ]{2,}/g, ' ')
    .split('\n')
    .map((line) => line.trim())
    .join('\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();

  return normalized.length > MAX_EXTRACTED_TEXT_CHARS
    ? normalized.slice(0, MAX_EXTRACTED_TEXT_CHARS).trim()
    : normalized;
}

export interface ChunkOptions {
  minChars?: number;
  maxChars?: number;
  maxChunks?: number;
}

function hardWrap(text: string, maxChars: number): string[] {
  const pieces: string[] = [];
  let index = 0;

  while (index < text.length) {
    let end = Math.min(index + maxChars, text.length);
    if (end < text.length) {
      const lastSpace = text.lastIndexOf(' ', end);
      if (lastSpace > index + Math.floor(maxChars * 0.4)) {
        end = lastSpace;
      }
    }
    const piece = text.slice(index, end).trim();
    if (piece) {
      pieces.push(piece);
    }
    index = end;
  }

  return pieces;
}

function splitLongParagraph(paragraph: string, maxChars: number): string[] {
  const sentences = paragraph.split(/(?<=[.!?…;:])\s+/).filter((sentence) => sentence.length > 0);
  const units: string[] = [];

  for (const sentence of sentences) {
    if (sentence.length <= maxChars) {
      units.push(sentence);
    } else {
      units.push(...hardWrap(sentence, maxChars));
    }
  }

  const parts: string[] = [];
  let current = '';

  for (const unit of units) {
    if (!current) {
      current = unit;
      continue;
    }
    if (`${current} ${unit}`.length > maxChars) {
      parts.push(current);
      current = unit;
    } else {
      current = `${current} ${unit}`;
    }
  }

  if (current) {
    parts.push(current);
  }
  return parts;
}

function buildBlocks(text: string, maxChars: number): string[] {
  const paragraphs = text.split(/\n{2,}/).map((paragraph) => paragraph.trim()).filter(Boolean);
  const blocks: string[] = [];

  for (const paragraph of paragraphs) {
    if (paragraph.length <= maxChars) {
      blocks.push(paragraph);
    } else {
      blocks.push(...splitLongParagraph(paragraph, maxChars));
    }
  }

  return blocks;
}

/**
 * Splits extracted text into review-sized semantic chunks (~600-900 chars) that respect
 * paragraph boundaries, so the RAG prompt never receives a chunk cut mid-sentence.
 */
export function splitIntoSemanticChunks(text: string, options: ChunkOptions = {}): string[] {
  const minChars = options.minChars ?? 600;
  const maxChars = Math.max(minChars + 100, options.maxChars ?? 900);
  const maxChunks = options.maxChunks ?? 400;

  const normalized = normalizeExtractedText(text);
  if (!normalized) {
    return [];
  }

  const blocks = buildBlocks(normalized, maxChars);
  const chunks: string[] = [];
  let current = '';

  const flush = () => {
    const trimmed = current.trim();
    if (trimmed.length > 0 && chunks.length < maxChunks) {
      chunks.push(trimmed);
    }
    current = '';
  };

  for (const block of blocks) {
    if (!current) {
      current = block;
      continue;
    }
    const merged = `${current}\n\n${block}`;
    if (merged.length > maxChars) {
      flush();
      current = block;
    } else {
      current = merged;
    }
    if (chunks.length >= maxChunks) {
      break;
    }
  }
  flush();

  return chunks;
}

/* ---------------------------------------------------------------------------- */
/* Binary decoding helpers                                                       */
/* ---------------------------------------------------------------------------- */

function decodeLatin1(bytes: Uint8Array): string {
  let out = '';
  const chunkSize = 0x8000;
  for (let offset = 0; offset < bytes.length; offset += chunkSize) {
    out += String.fromCharCode(...bytes.subarray(offset, offset + chunkSize));
  }
  return out;
}

async function inflateToString(
  bytes: Uint8Array,
  format: 'deflate' | 'deflate-raw'
): Promise<string | null> {
  if (typeof DecompressionStream === 'undefined' || bytes.length === 0) {
    return null;
  }

  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream(format));
    const buffer = await new Response(stream).arrayBuffer();
    return decodeLatin1(new Uint8Array(buffer));
  } catch {
    return null;
  }
}

async function inflateToBytes(bytes: Uint8Array): Promise<Uint8Array | null> {
  if (typeof DecompressionStream === 'undefined' || bytes.length === 0) {
    return null;
  }

  try {
    const stream = new Blob([bytes]).stream().pipeThrough(new DecompressionStream('deflate-raw'));
    const buffer = await new Response(stream).arrayBuffer();
    return new Uint8Array(buffer);
  } catch {
    return null;
  }
}

/* ---------------------------------------------------------------------------- */
/* ZIP (docx / xlsx) reader                                                      */
/* ---------------------------------------------------------------------------- */

interface ZipEntry {
  name: string;
  method: number;
  compressedSize: number;
  dataOffset: number;
}

function findEndOfCentralDirectory(bytes: Uint8Array): number {
  const minimum = Math.max(0, bytes.length - 65_557);
  for (let index = bytes.length - 22; index >= minimum; index--) {
    if (
      bytes[index] === 0x50 &&
      bytes[index + 1] === 0x4b &&
      bytes[index + 2] === 0x05 &&
      bytes[index + 3] === 0x06
    ) {
      return index;
    }
  }
  return -1;
}

function readZipEntries(bytes: Uint8Array): ZipEntry[] {
  const endOfCentralDirectory = findEndOfCentralDirectory(bytes);
  if (endOfCentralDirectory < 0) {
    return [];
  }

  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
  const totalEntries = view.getUint16(endOfCentralDirectory + 10, true);
  const centralDirectoryOffset = view.getUint32(endOfCentralDirectory + 16, true);
  const entries: ZipEntry[] = [];

  let pointer = centralDirectoryOffset;
  for (let index = 0; index < totalEntries; index++) {
    if (pointer + 46 > bytes.length || view.getUint32(pointer, true) !== 0x02014b50) {
      break;
    }

    const method = view.getUint16(pointer + 10, true);
    const compressedSize = view.getUint32(pointer + 20, true);
    const nameLength = view.getUint16(pointer + 28, true);
    const extraLength = view.getUint16(pointer + 30, true);
    const commentLength = view.getUint16(pointer + 32, true);
    const localHeaderOffset = view.getUint32(pointer + 42, true);
    const nameStart = pointer + 46;
    const name = new TextDecoder('utf-8').decode(
      bytes.subarray(nameStart, nameStart + nameLength)
    );

    if (
      localHeaderOffset + 30 <= bytes.length &&
      view.getUint32(localHeaderOffset, true) === 0x04034b50
    ) {
      const localNameLength = view.getUint16(localHeaderOffset + 26, true);
      const localExtraLength = view.getUint16(localHeaderOffset + 28, true);
      const dataOffset = localHeaderOffset + 30 + localNameLength + localExtraLength;
      if (dataOffset + compressedSize <= bytes.length) {
        entries.push({ name, method, compressedSize, dataOffset });
      }
    }

    pointer = nameStart + nameLength + extraLength + commentLength;
  }

  return entries;
}

async function readZipTextEntries(
  bytes: Uint8Array,
  prefixes: string[]
): Promise<Map<string, string>> {
  const result = new Map<string, string>();
  const decoder = new TextDecoder('utf-8');

  for (const entry of readZipEntries(bytes)) {
    if (!prefixes.some((prefix) => entry.name.startsWith(prefix))) {
      continue;
    }
    if (entry.compressedSize > MAX_ZIP_ENTRY_BYTES) {
      continue;
    }

    const slice = bytes.subarray(entry.dataOffset, entry.dataOffset + entry.compressedSize);
    if (entry.method === 0) {
      result.set(entry.name, decoder.decode(slice));
    } else if (entry.method === 8) {
      const inflated = await inflateToBytes(slice);
      if (inflated) {
        result.set(entry.name, decoder.decode(inflated));
      }
    }
  }

  return result;
}

function decodeXmlEntities(value: string): string {
  return value
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&quot;/g, '"')
    .replace(/&apos;/g, "'")
    .replace(/&#x([0-9a-fA-F]+);/g, (match, hex: string) => {
      const codePoint = Number.parseInt(hex, 16);
      return Number.isFinite(codePoint) ? safeCodePoint(codePoint, match) : match;
    })
    .replace(/&#(\d+);/g, (match, dec: string) => {
      const codePoint = Number.parseInt(dec, 10);
      return Number.isFinite(codePoint) ? safeCodePoint(codePoint, match) : match;
    })
    .replace(/&amp;/g, '&');
}

function safeCodePoint(codePoint: number, fallback: string): string {
  if (!Number.isFinite(codePoint) || codePoint < 0 || codePoint > 0x10ffff) {
    return fallback;
  }
  try {
    return String.fromCodePoint(codePoint);
  } catch {
    return fallback;
  }
}

function stripXmlTags(xml: string): string {
  return decodeXmlEntities(xml.replace(/<[^>]+>/g, ' '))
    .replace(/[ \t]{2,}/g, ' ')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function wordXmlToText(xml: string): string {
  const withBreaks = xml
    .replace(/<w:tab\s*\/>/g, '\t')
    .replace(/<w:br\s*\/>/g, '\n')
    .replace(/<\/w:p>/g, '\n')
    .replace(/<\/w:tr>/g, '\n')
    .replace(/<\/w:tc>/g, '\t');
  return stripXmlTags(withBreaks);
}

function sheetXmlToText(xml: string): string {
  // Cells marked t="s" hold an index into sharedStrings.xml, not content: drop those values
  // so raw indices ("0", "1") never leak into a knowledge chunk.
  const withoutSharedIndexes = xml.replace(
    /<c\b[^>]*\bt="s"[^>]*>[\s\S]*?<\/c>/g,
    (cell) => cell.replace(/<v>[\s\S]*?<\/v>/g, '')
  );
  const withBreaks = withoutSharedIndexes
    .replace(/<\/si>/g, '\n')
    .replace(/<\/row>/g, '\n')
    .replace(/<\/c>/g, '\t')
    .replace(/<\/t>/g, ' ');
  return stripXmlTags(withBreaks);
}

async function extractDocxText(bytes: Uint8Array): Promise<string> {
  const entries = await readZipTextEntries(bytes, ['word/document.xml']);
  const documentXml = entries.get('word/document.xml');
  return documentXml ? wordXmlToText(documentXml) : '';
}

async function extractXlsxText(bytes: Uint8Array): Promise<string> {
  const entries = await readZipTextEntries(bytes, ['xl/sharedStrings.xml', 'xl/worksheets/sheet']);
  const parts: string[] = [];

  const shared = entries.get('xl/sharedStrings.xml');
  if (shared) {
    const sharedText = sheetXmlToText(shared);
    if (sharedText) {
      parts.push(sharedText);
    }
  }

  for (const [name, xml] of entries) {
    if (name.startsWith('xl/worksheets/sheet') && name.endsWith('.xml')) {
      const sheetText = sheetXmlToText(xml);
      if (sheetText) {
        parts.push(sheetText);
      }
    }
  }

  return parts.join('\n\n');
}

/* ---------------------------------------------------------------------------- */
/* PDF text stream reader                                                        */
/* ---------------------------------------------------------------------------- */

function unescapePdfString(input: string): string {
  return input.replace(/\\([nrtbf()\\]|\d{1,3}|\n)/g, (match, group: string) => {
    switch (group) {
      case 'n':
        return '\n';
      case 'r':
        return '\r';
      case 't':
        return '\t';
      case 'b':
        return '\b';
      case 'f':
        return '\f';
      case '(':
        return '(';
      case ')':
        return ')';
      case '\\':
        return '\\';
      case '\n':
        return '';
      default:
        if (/^\d{1,3}$/.test(group)) {
          return String.fromCharCode(Number.parseInt(group, 8));
        }
        return match;
    }
  });
}

function extractPdfTextOperators(block: string): string {
  const pieces: string[] = [];
  const stringPattern = /\(((?:\\.|[^\\()])*)\)\s*(?:Tj|'|")/g;
  const arrayPattern = /\[((?:[^[\]]|\((?:\\.|[^\\()])*\))*)\]\s*TJ/g;
  const literalPattern = /\(((?:\\.|[^\\()])*)\)/g;

  let match: RegExpExecArray | null;
  while ((match = stringPattern.exec(block)) !== null) {
    pieces.push(unescapePdfString(match[1] ?? ''));
  }

  while ((match = arrayPattern.exec(block)) !== null) {
    const arrayBody = match[1] ?? '';
    const parts: string[] = [];
    let literal: RegExpExecArray | null;
    while ((literal = literalPattern.exec(arrayBody)) !== null) {
      parts.push(unescapePdfString(literal[1] ?? ''));
    }
    if (parts.length > 0) {
      pieces.push(parts.join(''));
    }
  }

  return pieces
    .join('\n')
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .join('\n');
}

function extractPdfContentText(content: string): string {
  const normalized = content.replace(/\r\n?/g, '\n');
  const outputs: string[] = [];
  const blockPattern = /BT([\s\S]*?)ET/g;
  let match: RegExpExecArray | null;
  let foundTextBlock = false;

  while ((match = blockPattern.exec(normalized)) !== null) {
    foundTextBlock = true;
    const text = extractPdfTextOperators(match[1] ?? '');
    if (text) {
      outputs.push(text);
    }
  }

  if (!foundTextBlock) {
    const text = extractPdfTextOperators(normalized);
    if (text) {
      outputs.push(text);
    }
  }

  return outputs.join('\n').trim();
}

async function extractPdfText(bytes: Uint8Array): Promise<string> {
  const latin = decodeLatin1(bytes);
  const parts: string[] = [];

  const streamPattern = /stream\r?\n?/g;
  let match: RegExpExecArray | null;
  let processed = 0;

  while ((match = streamPattern.exec(latin)) !== null && processed < 40) {
    const dataStart = match.index + match[0].length;
    let dataEnd = latin.indexOf('endstream', dataStart);
    if (dataEnd === -1) {
      break;
    }

    // `endstream` is normally preceded by an EOL that is not part of the zlib payload;
    // leaving it in fails decompression with "trailing junk found after the compressed stream".
    while (dataEnd > dataStart && /\s/.test(latin.charAt(dataEnd - 1))) {
      dataEnd -= 1;
    }

    const dictionary = latin.slice(Math.max(0, match.index - 512), match.index);
    let decoded: string | null = null;

    if (dictionary.includes('/FlateDecode')) {
      decoded = await inflateToString(bytes.subarray(dataStart, dataEnd), 'deflate');
    } else if (!dictionary.includes('/Filter')) {
      decoded = latin.slice(dataStart, dataEnd);
    }

    if (decoded) {
      const text = extractPdfContentText(decoded);
      if (text) {
        parts.push(text);
      }
    }

    processed += 1;
    streamPattern.lastIndex = dataEnd + 'endstream'.length;
  }

  // Uncompressed PDFs only: scan the whole file when no content stream yielded text.
  if (parts.length === 0) {
    const inlineText = extractPdfContentText(latin);
    if (inlineText) {
      parts.push(inlineText);
    }
  }

  return parts.join('\n\n');
}

/* ---------------------------------------------------------------------------- */
/* Legacy binary (.doc / .xls) best-effort text scan                             */
/* ---------------------------------------------------------------------------- */

function isHumanReadableText(value: string): boolean {
  if (value.length < 6) {
    return false;
  }
  const meaningful = value.match(/[\p{L}\p{N}]/gu)?.length ?? 0;
  return meaningful / value.length >= 0.5;
}

function extractUtf8Runs(bytes: Uint8Array): string {
  const decoder = new TextDecoder('utf-8');
  const out: string[] = [];
  let start = -1;

  const pushRun = (end: number) => {
    if (start < 0 || end - start < 6) {
      return;
    }
    const text = decoder.decode(bytes.subarray(start, end)).trim();
    if (isHumanReadableText(text)) {
      out.push(text);
    }
  };

  for (let index = 0; index < bytes.length; index++) {
    const byte = bytes[index] ?? 0;
    const printable = byte === 9 || byte === 10 || byte === 13 || (byte >= 32 && byte !== 127);
    if (printable || byte >= 0x80) {
      if (start < 0) {
        start = index;
      }
      continue;
    }
    pushRun(index);
    start = -1;
  }
  pushRun(bytes.length);

  return out.join('\n');
}

function extractUtf16Runs(bytes: Uint8Array): string {
  const decoder = new TextDecoder('utf-16le');
  const out: string[] = [];
  let start = -1;

  const pushRun = (end: number) => {
    if (start < 0 || end - start < 8) {
      return;
    }
    const text = decoder.decode(bytes.subarray(start, end)).trim();
    if (isHumanReadableText(text)) {
      out.push(text);
    }
  };

  for (let index = 0; index + 1 < bytes.length; index += 2) {
    const low = bytes[index] ?? 0;
    const high = bytes[index + 1] ?? 0;
    const printableAscii = high === 0 && (low === 9 || low === 10 || low === 13 || (low >= 32 && low !== 127));
    const extendedLatin = high >= 1 && high <= 5 && low !== 0;
    if (printableAscii || extendedLatin) {
      if (start < 0) {
        start = index;
      }
      continue;
    }
    pushRun(index);
    start = -1;
  }
  pushRun(bytes.length - (bytes.length % 2));

  return out.join('\n');
}

function extractLegacyBinaryText(bytes: Uint8Array): string {
  const parts = [extractUtf16Runs(bytes), extractUtf8Runs(bytes)].filter(
    (part) => part.length > 0
  );
  return parts.join('\n\n');
}

/* ---------------------------------------------------------------------------- */
/* Workers AI vision OCR                                                         */
/* ---------------------------------------------------------------------------- */

async function extractImageTextWithVision(
  ai: WorkersAiBinding,
  bytes: Uint8Array
): Promise<string> {
  if (bytes.length > MAX_VISION_IMAGE_BYTES) {
    return '';
  }

  const result = await ai.run(VISION_MODEL, {
    prompt: VISION_PROMPT,
    image: Array.from(bytes),
    max_tokens: 2048,
  });

  return (result?.response ?? result?.description ?? '').trim();
}

/* ---------------------------------------------------------------------------- */
/* Public extraction entry point                                                 */
/* ---------------------------------------------------------------------------- */

export type ExtractionMethod =
  | 'plain-text'
  | 'client'
  | 'docx-xml'
  | 'xlsx-xml'
  | 'pdf-stream'
  | 'binary-scan'
  | 'vision'
  | 'none';

export interface ExtractionInput {
  extension: KnowledgeExtension;
  mimeType: string;
  bytes?: Uint8Array;
  text?: string;
  clientExtractedText?: string;
  ai?: WorkersAiBinding;
}

export interface ExtractionResult {
  text: string;
  method: ExtractionMethod;
  note?: string;
}

/**
 * Extracts readable text from an uploaded knowledge file.
 *
 * The returned `note` is surfaced to the admin panel whenever extraction could not produce
 * text (binary/scanned files, missing vision binding); the document is then stored as a draft
 * so a human must paste or review the content before Tusi can use it.
 */
export async function extractKnowledgeDocumentText(
  input: ExtractionInput
): Promise<ExtractionResult> {
  const clientText = normalizeExtractedText(input.clientExtractedText ?? '');
  const providedText = normalizeExtractedText(input.text ?? '');
  const bytes = input.bytes;

  if (IMAGE_EXTENSIONS.has(input.extension)) {
    // Admin-pasted text always wins over OCR: it is the reviewed source of truth.
    if (providedText) {
      return { text: providedText, method: 'plain-text' };
    }
    if (!input.ai) {
      return {
        text: '',
        method: 'none',
        note: 'Şəkil üçün AI Vision (env.AI) aktiv deyil. Mətni əl ilə əlavə edin.',
      };
    }
    if (!bytes || bytes.length === 0) {
      return { text: '', method: 'none', note: 'Şəkil məlumatı boşdur.' };
    }

    try {
      const visionText = normalizeExtractedText(await extractImageTextWithVision(input.ai, bytes));
      if (visionText) {
        return { text: visionText, method: 'vision' };
      }
      return {
        text: '',
        method: 'none',
        note: 'AI Vision bu şəkildən mətn çıxara bilmədi. Daha aydın şəkil yükləyin və ya mətni əl ilə əlavə edin.',
      };
    } catch (err) {
      console.error('Vision extraction failed:', err);
      return {
        text: '',
        method: 'none',
        note: 'AI Vision xətası baş verdi. Mətni əl ilə əlavə edin.',
      };
    }
  }

  if (PLAIN_TEXT_EXTENSIONS.has(input.extension)) {
    const decoded = providedText
      || (bytes && bytes.length > 0
        ? normalizeExtractedText(new TextDecoder('utf-8').decode(bytes))
        : '');
    if (decoded) {
      return { text: decoded, method: 'plain-text' };
    }
    return { text: '', method: 'none', note: 'Fayl boşdur.' };
  }

  if (!OFFICE_EXTENSIONS.has(input.extension)) {
    return { text: '', method: 'none', note: 'Bu fayl növü dəstəklənmir.' };
  }

  let serverText = '';
  let serverMethod: ExtractionMethod = 'none';

  if (bytes && bytes.length > 0) {
    try {
      if (input.extension === 'pdf') {
        serverText = normalizeExtractedText(await extractPdfText(bytes));
        serverMethod = serverText ? 'pdf-stream' : 'none';
      } else if (input.extension === 'docx') {
        serverText = normalizeExtractedText(await extractDocxText(bytes));
        serverMethod = serverText ? 'docx-xml' : 'none';
      } else if (input.extension === 'xlsx') {
        serverText = normalizeExtractedText(await extractXlsxText(bytes));
        serverMethod = serverText ? 'xlsx-xml' : 'none';
      } else {
        serverText = normalizeExtractedText(extractLegacyBinaryText(bytes));
        serverMethod = serverText ? 'binary-scan' : 'none';
      }
    } catch (err) {
      console.error('Server-side text extraction failed:', err);
    }
  }

  if (clientText && clientText.length >= serverText.length) {
    return { text: clientText, method: 'client' };
  }
  if (serverText) {
    return { text: serverText, method: serverMethod };
  }
  if (providedText) {
    return { text: providedText, method: 'plain-text' };
  }

  return {
    text: '',
    method: 'none',
    note: 'Fayldan mətn avtomatik çıxarıla bilmədi (binary və ya skan edilmiş səhifə). Sənədi redaktə edib mətni əlavə edin və ya səhifələri şəkil kimi yükləyin (OCR).',
  };
}
