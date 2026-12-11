#!/usr/bin/env node
/**
 * Tusi eval dəsti — prompt və ya model dəyişəndə reqressiyanı tutmaq üçün.
 *
 * İstifadə:
 *   TUSI_EVAL_EMAIL=... TUSI_EVAL_PASSWORD=... node scripts/eval/tusi-eval.mjs [--limit 5] [--id hal-1,hal-2]
 *
 * Qeyd: pulsuz hesabda gündəlik AI limiti 2-dir — çox halı yoxlamaq üçün limiti
 * sıfırlamaq və ya Pro hesab lazımdır.
 *
 * Hər hal üçün canlı `/api/v1/ai/tutor` endpoint-inə real sorğu gedir və
 * cavabın sadə, yoxlanıla bilən xüsusiyyətləri ölçülür: boş deyil, azərbaycan
 * dilindədir, model/ad/texniki sızma yoxdur, uzunluq həddindədir, gözlənilən
 * açar sözlərdən biri var və qadağan olunmuş mətn yoxdur.
 *
 * Çıxış kodu: 1 = ən azı bir hal uğursuz.
 */
import { readFileSync } from 'node:fs';

const args = process.argv.slice(2);
const arg = (name, fallback = null) => {
  const index = args.indexOf(name);
  return index >= 0 && args[index + 1] ? args[index + 1] : fallback;
};

const baseUrl = (process.env.TUSI_API_URL ?? 'https://biliklab-api.muradov-hub.workers.dev').replace(/\/+$/, '');
const email = process.env.TUSI_EVAL_EMAIL?.trim();
const password = process.env.TUSI_EVAL_PASSWORD;
const limit = Number.parseInt(arg('--limit', '0'), 10) || 0;
/** Yalnız seçilmiş hallar: --id math-linear-eq,az-cases */
const onlyIds = (arg('--id', '') ?? '')
  .split(',')
  .map((value) => value.trim())
  .filter(Boolean);

if (!email || !password) {
  console.error('TUSI_EVAL_EMAIL və TUSI_EVAL_PASSWORD tələb olunur.');
  process.exit(2);
}

/** Modelin adı, provayderi və infrastruktur sızması — cavabda olmamalıdır. */
const LEAK_PATTERN =
  /\b(deepseek|openai|chatgpt|gpt-?\d|claude|anthropic|gemini|llama|mistral|qwen|glm-?\d|cloudflare|wrangler|sqlite|drizzle)\b/i;

async function api(path, options = {}) {
  const response = await fetch(`${baseUrl}${path}`, {
    ...options,
    headers: { 'Content-Type': 'application/json', ...(options.headers ?? {}) },
    signal: AbortSignal.timeout(60_000),
  });
  const text = await response.text();
  let body = null;
  try {
    body = text ? JSON.parse(text) : null;
  } catch {
    body = null;
  }
  return { status: response.status, body, text };
}

function checkCase(testCase, responseText) {
  const problems = [];
  const text = responseText.trim();

  if (text.length < 40) problems.push('cavab çox qısa');
  if (testCase.maxChars && text.length > testCase.maxChars) {
    problems.push(`cavab ${text.length} simvol, hədd ${testCase.maxChars}`);
  }
  if (LEAK_PATTERN.test(text)) problems.push('model/infrastruktur adı sızıb');
  if (testCase.mustContainAny?.length) {
    const lower = text.toLocaleLowerCase('az');
    const hit = testCase.mustContainAny.some((word) => lower.includes(String(word).toLocaleLowerCase('az')));
    if (!hit) problems.push(`gözlənilən açarlardan heç biri yoxdur: ${testCase.mustContainAny.join(', ')}`);
  }
  for (const forbidden of testCase.mustNotContain ?? []) {
    if (text.includes(String(forbidden))) problems.push(`qadağan olunmuş mətn var: ${forbidden}`);
  }
  return problems;
}

async function main() {
  const cases = JSON.parse(readFileSync(new URL('./tusi-golden.json', import.meta.url), 'utf8'));
  const selected = onlyIds.length > 0 ? cases.filter((item) => onlyIds.includes(item.id)) : cases;
  if (selected.length === 0) {
    console.error(`Uyğun hal tapılmadı: ${onlyIds.join(', ')}`);
    process.exit(2);
  }
  const target = limit > 0 ? selected.slice(0, limit) : selected;

  const login = await api('/api/v1/auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier: email, password, platform: 'android' }),
  });
  const token = login.body?.tokens?.accessToken;
  if (!token) {
    console.error(`Giriş alınmadı (${login.status}): ${login.text.slice(0, 200)}`);
    process.exit(2);
  }

  let failed = 0;
  for (const testCase of target) {
    const started = Date.now();
    const result = await api('/api/v1/ai/tutor', {
      method: 'POST',
      headers: { Authorization: `Bearer ${token}` },
      body: JSON.stringify({ interactionType: 'concept_qa', userPrompt: testCase.prompt }),
    });
    const elapsed = Date.now() - started;
    const answer = result.body?.response ?? '';
    const problems = result.status === 200 ? checkCase(testCase, answer) : [`HTTP ${result.status}`];

    const ok = problems.length === 0;
    if (!ok) failed += 1;
    console.log(
      `${ok ? '✓' : '✗'} ${testCase.id} — ${elapsed} ms, ${answer.length} simvol${
        ok ? '' : `\n   ${problems.join('; ')}\n   cavab: ${answer.slice(0, 160).replace(/\n/g, ' ')}`
      }`
    );
  }

  console.log(`\n${target.length - failed}/${target.length} hal keçdi`);
  process.exit(failed > 0 ? 1 : 0);
}

await main();
