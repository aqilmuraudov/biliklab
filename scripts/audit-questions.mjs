#!/usr/bin/env node
/**
 * Sual bankı auditi — hər sualın düzgün cavabı, həll addımları və variantları
 * bir-biri ilə uzlaşır? Model yalnız *yoxlayır*, yeni məzmun yazmır.
 *
 * İstifadə:
 *   1) Sual bankını D1-dən JSON kimi çıxar:
 *      npx wrangler d1 execute biliklab-db --env production --remote --json \
 *        --command "SELECT q.id, q.subject_id, q.prompt_markdown, q.options_json, q.correct_answer_json, q.solution_steps_json, q.difficulty, t.title_az AS topic FROM questions q JOIN topics t ON t.id = q.topic_id WHERE q.is_published = 1" \
 *        > .scratch/questions.json
 *   2) AI_API_KEY=... node scripts/audit-questions.mjs --input .scratch/questions.json --out .scratch/audit.json
 *
 * Çıxış kodu: 1 = ən azı bir sual "broken" (buraxılmamalıdır) işarələnib.
 */
import { readFileSync, writeFileSync } from 'node:fs';

const args = process.argv.slice(2);
const arg = (name, fallback = null) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const inputPath = arg('--input');
const outPath = arg('--out', '.scratch/audit.json');
const limit = Number.parseInt(arg('--limit', '0'), 10) || 0;
const batchSize = Number.parseInt(arg('--batch', '5'), 10) || 5;

const apiKey = process.env.AI_API_KEY?.trim();
const baseUrl = (process.env.AI_BASE_URL ?? 'https://api.mistral.ai').replace(/\/+$/, '');
const model = process.env.AI_AUDIT_MODEL?.trim() || 'mistral-small-latest';

if (!inputPath) {
  console.error('--input tələb olunur (wrangler d1 execute --json çıxışı).');
  process.exit(2);
}
if (!apiKey) {
  console.error('AI_API_KEY tələb olunur.');
  process.exit(2);
}

/** wrangler `--json` çıxışı `[{ results: [...] }]` qaytarır; adi massivi də qəbul edirik. */
function loadQuestions(raw) {
  const parsed = JSON.parse(raw);
  const rows = Array.isArray(parsed) && parsed[0]?.results ? parsed[0].results : parsed;
  if (!Array.isArray(rows)) throw new Error('Gözlənilməyən JSON formatı');

  return rows.map((row) => ({
    id: String(row.id),
    subject: String(row.subject_id ?? row.subject ?? ''),
    topic: String(row.topic ?? row.topic_title ?? ''),
    prompt: String(row.prompt_markdown ?? row.prompt ?? ''),
    options: row.options_json ? safeParse(row.options_json) : null,
    correctAnswer: row.correct_answer_json ? safeParse(row.correct_answer_json) : null,
    solutionSteps: row.solution_steps_json ? safeParse(row.solution_steps_json) : [],
    difficulty: Number(row.difficulty ?? 0),
  }));
}

function safeParse(value) {
  if (typeof value !== 'string') return value;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function promptFor(batch) {
  return [
    'Sən DİM buraxılış imtahanı sual bankının redaktorusan. Yalnız yoxlayırsan, yeni sual yazmırsan.',
    'Hər sual üçün bunları yoxla:',
    '1) İşarələnmiş düzgün cavab həll addımlarından həqiqətən çıxır mı?',
    '2) Variantlar varsa: düzgün cavab onların içindədir, variantlar bir-birini təkrarlamır?',
    '3) Sual mətni tamdır, çatışmayan məlumat və ya ziddiyyət yoxdur?',
    '4) Həll addımları riyazi və dil baxımından düzgündür?',
    'Verdiktlər: "ok" = problem yoxdur, "suspect" = şübhəli/aydınlaşdırma lazımdır, "broken" = cavab və ya həll səhvdir.',
    'Əgər cavabın səhv olduğunu düşünürsənsə, düzgün cavabı "suggestedAnswer" sahəsində eyni formatda yaz (məsələn {"key":"B"} və ya "42").',
    'Yalnız əmin olduqda "confidence":"high" yaz; şübhə varsa "low" və ya "medium".',
    'Cavabı YALNIZ JSON kimi qaytar:',
    '{"results":[{"id":"sual id","verdict":"ok|suspect|broken","issue":"qısa izah, ok olduqda boş","suggestedAnswer":"düzgün cavab və ya boş","confidence":"low|medium|high"}]}',
    '',
    'Suallar:',
    JSON.stringify(
      batch.map((q) => ({
        id: q.id,
        subject: q.subject,
        topic: q.topic,
        prompt: q.prompt,
        options: q.options,
        correctAnswer: q.correctAnswer,
        solutionSteps: q.solutionSteps,
        difficulty: q.difficulty,
      })),
      null,
      1
    ),
  ].join('\n');
}

async function auditBatch(batch) {
  const body = {
    model,
    messages: [{ role: 'user', content: promptFor(batch) }],
    temperature: 0.1,
    max_tokens: 900,
    response_format: { type: 'json_object' },
  };

  for (let attempt = 0; attempt < 2; attempt += 1) {
    const response = await fetch(`${baseUrl}/v1/chat/completions`, {
      method: 'POST',
      headers: { Authorization: `Bearer ${apiKey}`, 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(60_000),
    });

    if (!response.ok) {
      const text = await response.text();
      throw new Error(`Model xətası ${response.status}: ${text.slice(0, 200)}`);
    }

    const payload = await response.json();
    const content = payload.choices?.[0]?.message?.content ?? '';
    const parsed = extractJson(content);
    if (parsed?.results && Array.isArray(parsed.results)) return parsed.results;
  }

  return batch.map((q) => ({
    id: q.id,
    verdict: 'suspect',
    issue: 'Model cavabı oxunmadı, əl ilə yoxlanmalıdır.',
  }));
}

function extractJson(raw) {
  const fenced = raw.match(/```(?:json)?\s*([\s\S]*?)```/i);
  const candidate = (fenced ? fenced[1] : raw).trim();
  const start = candidate.indexOf('{');
  const end = candidate.lastIndexOf('}');
  if (start === -1 || end <= start) return null;
  try {
    return JSON.parse(candidate.slice(start, end + 1));
  } catch {
    return null;
  }
}

/**
 * Model "broken" deyəndə də onun təklif etdiyi düzgün cavab işarələnmiş cavabla
 * eynidirsə, bu, məzmun xətası deyil — sadəcə izah qeyri-dəqiqdir. Yalnız
 * yüksək əminliklə fərqli cavab təklif olunanda "broken" saxlanılır.
 */
function normalizeVerdict(verdict, item) {
  const raw = verdict?.verdict === 'broken' || verdict?.verdict === 'suspect' ? verdict.verdict : 'ok';
  const issue = String(verdict?.issue ?? '').trim();
  const suggested = verdict?.suggestedAnswer;
  const confidence = String(verdict?.confidence ?? 'low').toLowerCase();

  if (raw === 'broken') {
    const differs = suggested !== undefined && suggested !== null && !sameAnswer(suggested, item.correctAnswer);
    if (confidence !== 'high' || !differs) {
      return { verdict: 'suspect', issue: issue || 'Model əmin deyil, əl ilə yoxlanmalıdır.' };
    }
  }

  return { verdict: raw, issue };
}

function sameAnswer(a, b) {
  const norm = (value) => {
    if (typeof value === 'string') {
      const trimmed = value.trim();
      try {
        return JSON.stringify(sortKeys(JSON.parse(trimmed)));
      } catch {
        return trimmed.toLowerCase().replace(/\s+/g, '');
      }
    }
    return JSON.stringify(sortKeys(value));
  };
  return norm(a) === norm(b);
}

function sortKeys(value) {
  if (Array.isArray(value)) return value.map(sortKeys);
  if (value && typeof value === 'object') {
    return Object.fromEntries(
      Object.keys(value)
        .sort()
        .map((key) => [key, sortKeys(value[key])])
    );
  }
  return value;
}

function chunk(items, size) {
  const out = [];
  for (let i = 0; i < items.length; i += size) out.push(items.slice(i, i + size));
  return out;
}

async function main() {
  const questions = loadQuestions(readFileSync(inputPath, 'utf8'));
  const target = limit > 0 ? questions.slice(0, limit) : questions;

  console.log(`Audit: ${target.length} sual, ${batchSize}-lik paketlər, model: ${model}`);

  const results = [];
  const batches = chunk(target, batchSize);

  for (let i = 0; i < batches.length; i += 1) {
    const batch = batches[i];
    try {
      const verdicts = await auditBatch(batch);
      for (const item of batch) {
        const verdict = verdicts.find((v) => v.id === item.id);
        results.push({
          id: item.id,
          topic: item.topic,
          subject: item.subject,
          ...normalizeVerdict(verdict, item),
        });
      }
    } catch (error) {
      console.error(`Paket ${i + 1} uğursuz: ${error.message}`);
      for (const item of batch) {
        results.push({
          id: item.id,
          topic: item.topic,
          subject: item.subject,
          verdict: 'suspect',
          issue: `Audit aparılmadı: ${error.message}`,
        });
      }
    }
    process.stdout.write(`\r${Math.min((i + 1) * batchSize, target.length)}/${target.length}`);
  }
  process.stdout.write('\n');

  const summary = {
    total: results.length,
    ok: results.filter((r) => r.verdict === 'ok').length,
    suspect: results.filter((r) => r.verdict === 'suspect').length,
    broken: results.filter((r) => r.verdict === 'broken').length,
    model,
    generatedAt: new Date().toISOString(),
  };

  writeFileSync(outPath, JSON.stringify({ summary, results }, null, 2), 'utf8');

  console.log(`\nNəticə: ${summary.ok} yaxşı, ${summary.suspect} şübhəli, ${summary.broken} səhv`);
  for (const item of results.filter((r) => r.verdict !== 'ok').slice(0, 30)) {
    console.log(`- [${item.verdict}] ${item.subject} / ${item.topic}: ${item.issue}`);
  }
  console.log(`\nHesabat: ${outPath}`);

  process.exit(summary.broken > 0 ? 1 : 0);
}

await main();
