import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { resolve } from 'node:path';
import { Miniflare } from 'miniflare';
import { signJwt } from '../src/lib/crypto.ts';

const jwtSecret = 'local-workflow-test-key';
const origin = 'https://admin.example.test';
const scriptPath = resolve(process.argv[2]);
let providerRequest;
const worker = new Miniflare({
  scriptPath,
  modules: true,
  compatibilityDate: '2025-03-01',
  d1Databases: { DB: 'admin-workflow-test' },
  kvNamespaces: { KV: 'admin-workflow-test' },
  bindings: {
    JWT_SECRET: jwtSecret, ADMIN_ALLOWED_ORIGINS: origin,
    AI_GATEWAY_URL: 'https://models.example.test', AI_API_KEY: 'local-test',
    ADMIN_CODE_MODEL: 'test-code-model', MISTRAL_RESEARCH_API_KEY: 'local-research-test',
    CODE_WORKER_GITHUB_TOKEN: 'local-github-test',
  },
  outboundService: async (request) => {
    providerRequest = await request.json();
    if (new URL(request.url).hostname === 'api.github.com') {
      return Response.json({ workflow_run_id: 12345 });
    }
    if (new URL(request.url).hostname === 'api.mistral.ai') {
      return Response.json({
        outputs: [
          { type: 'tool.execution', name: 'web_search' },
          { type: 'message.output', content: [
            { type: 'text', text: 'Test research' },
            { type: 'tool_reference', tool: 'web_search', url: 'https://dim.gov.az/', title: 'DİM' },
          ] },
        ],
      });
    }
    return Response.json({ choices: [{ message: { content: 'Test response' } }] });
  },
});

try {
  const db = await worker.getD1Database('DB');
  for (const file of ['0000_init.sql', '0001_promo_redemptions.sql', '0002_user_gender_birth_year.sql',
    '0003_tusi_memory.sql', '0004_knowledge_and_auth_security.sql', '0005_tusi_settings.sql', '0006_tusi_runtime_settings.sql']) {
    const sql = await readFile(new URL(`../drizzle/${file}`, import.meta.url), 'utf8');
    const statements = sql.replace(/^\s*--.*$/gm, '').split(';').map((statement) => statement.trim()).filter(Boolean);
    for (const statement of statements) await db.prepare(statement).run();
  }
  await db.prepare("INSERT INTO users(id, student_uid, full_name, role) VALUES ('admin-test', 'BL-TEST', 'Admin Test', 'admin')").run();
  await db.prepare("INSERT INTO subjects(id, name_az, short_name_az, icon_name, accent_hex, exam_stage, applicable_groups_json) VALUES ('math', 'Math', 'Math', 'math', '#000000', 'buraxilis', '[]')").run();

  const token = (role) => signJwt({ sub: 'admin-test', studentUid: 'BL-TEST', role }, jwtSecret, 60);
  const adminToken = await token('admin');
  const studentToken = await token('student');
  const send = (route, method, authorization, body) => worker.dispatchFetch(`https://worker.example.test/api/v1/admin${route}`, {
    method,
    headers: { Origin: origin, Authorization: `Bearer ${authorization}`, ...(typeof body === 'string' && { 'Content-Type': 'application/json' }) },
    body,
  });

  assert.equal((await send('/tusi-settings', 'GET', await token('student'))).status, 403);
  assert.equal((await send('/tusi-settings', 'GET', await token('editor'))).status, 403);
  const initial = await (await send('/tusi-settings', 'GET', adminToken)).json();
  assert.equal(initial.current.revision, 0);
  assert.ok(initial.current.config.prompts.basePersona.length);
  const update = (guidance, expectedRevision, config) => send('/tusi-settings', 'PATCH', adminToken,
    JSON.stringify({ teachingGuidance: guidance, expectedRevision, config }));
  const changedConfig = structuredClone(initial.current.config);
  changedConfig.generation.temperature = 0.72;
  changedConfig.prompts.basePersona = 'Explain using a simple classroom example.';
  changedConfig.knowledge.enabled = false;
  changedConfig.quota.freeTextDailyLimit = 7;
  const published = await update('Use a simple example.', 0, changedConfig);
  assert.equal(published.status, 200);
  const active = await published.json();
  assert.equal(active.teachingGuidance, 'Use a simple example.');
  assert.deepEqual(active.config, changedConfig);
  const studentResponse = await worker.dispatchFetch('https://worker.example.test/api/v1/ai/tutor', {
    method: 'POST',
    headers: { Authorization: `Bearer ${studentToken}`, 'Content-Type': 'application/json' },
    body: JSON.stringify({ interactionType: 'concept_qa', userPrompt: 'How do I solve a quadratic equation?' }),
  });
  const studentAnswer = await studentResponse.json();
  assert.equal(studentResponse.status, 200, JSON.stringify(studentAnswer));
  assert.equal(studentAnswer.quota.textLimit, 7);
  assert.equal(providerRequest.temperature, 0.72);
  assert.match(providerRequest.messages[0].content, /Explain using a simple classroom example/);
  const promptPreview = await send('/tusi-prompt-preview', 'POST', adminToken, JSON.stringify({
    teachingGuidance: 'Custom preview guidance', config: changedConfig, mode: 'hint',
  }));
  assert.equal(promptPreview.status, 200);
  const { prompt } = await promptPreview.json();
  assert.match(prompt, /Custom preview guidance/);
  assert.match(prompt, /classroom example/);
  assert.doesNotMatch(prompt, /Admin Test/);
  assert.equal((await update('Stale change.', 0)).status, 409);
  assert.equal((await update('', active.revision, initial.defaults.config)).status, 200);
  const history = await (await send('/tusi-settings', 'GET', adminToken)).json();
  assert.deepEqual(history.history.map((item) => item.teachingGuidance), ['', 'Use a simple example.']);

  const form = new FormData();
  const material = 'A quadratic equation has degree two. The leading coefficient must be nonzero.';
  form.set('file', new File([material], 'ai-material.md', { type: 'text/markdown' }));
  form.set('clientExtractedText', material);
  form.set('subjectId', 'math');
  form.set('title', 'Research draft');
  const uploaded = await send('/knowledge/upload', 'POST', adminToken, form);
  const draft = await uploaded.json();
  assert.equal(uploaded.status, 201, JSON.stringify(draft));
  assert.equal(draft.document.status, 'draft');
  assert.ok(draft.chunks.length);
  assert.ok(draft.chunks.every((chunk) => !chunk.isVerified));
  const verified = await send(`/knowledge/documents/${draft.document.id}/verify`, 'PATCH', adminToken,
    JSON.stringify({ status: 'verified' }));
  assert.equal(verified.status, 200);
  assert.ok((await verified.json()).chunks.every((chunk) => chunk.isVerified));
  await db.prepare("UPDATE knowledge_chunks SET created_at = '2000-01-01T00:00:00Z' WHERE document_id = ?").bind(draft.document.id).run();
  const newer = Array.from({ length: 70 }, (_, index) => db.prepare(
    "INSERT INTO knowledge_chunks (id, document_id, subject_id, content, is_verified) VALUES (?, ?, 'math', 'Unrelated material', 1)",
  ).bind(`newer-${index}`, draft.document.id));
  await db.batch(newer);
  const chat = await send('/assistant', 'POST', adminToken, JSON.stringify({
    messages: [{ role: 'user', content: 'quadratic' }],
  }));
  assert.equal(chat.status, 200);
  const chatResult = await chat.json();
  assert.equal(chatResult.searched, true);
  assert.ok(chatResult.knowledgeSources.length);
  assert.match(providerRequest.instructions, /quadratic equation/);
  assert.deepEqual(providerRequest.tools, [{ type: 'web_search' }]);
  const preview = await send('/tusi-knowledge-preview', 'POST', adminToken, JSON.stringify({ query: 'quadratic' }));
  assert.ok((await preview.json()).matches.length);
  const disabledPreview = await send('/tusi-knowledge-preview', 'POST', adminToken, JSON.stringify({
    query: 'quadratic', config: changedConfig,
  }));
  assert.deepEqual((await disabledPreview.json()).matches, []);
  const code = await send('/assistant', 'POST', adminToken, JSON.stringify({
    mode: 'code',
    messages: [{ role: 'user', content: 'Improve the function name.' }],
    codeContext: 'export function x() {}',
  }));
  assert.equal(code.status, 200);
  assert.equal(providerRequest.model, 'test-code-model');
  assert.match(providerRequest.messages.at(-1).content, /export function x/);
  assert.doesNotMatch(providerRequest.messages[0].content, /quadratic equation/);

  const research = await send('/assistant', 'POST', adminToken, JSON.stringify({
    mode: 'research', messages: [{ role: 'user', content: 'Find the official programme.' }],
  }));
  assert.equal(research.status, 200);
  assert.equal(providerRequest.store, false);
  assert.deepEqual((await research.json()).sources, [{ url: 'https://dim.gov.az/', title: 'DİM' }]);
  const queued = await send('/code-workflow', 'POST', adminToken, JSON.stringify({
    task: 'Refine the formatter', files: ['apps/web/src/lib/formatText.ts'],
  }));
  assert.equal(queued.status, 200);
  assert.deepEqual(providerRequest, {
    ref: 'main', inputs: { task: 'Refine the formatter', files: 'apps/web/src/lib/formatText.ts' },
  });
  assert.equal((await queued.json()).url, 'https://github.com/aqilmuraudov/biliklab/actions/runs/12345');
  const outside = await send('/code-workflow', 'POST', adminToken, JSON.stringify({
    task: 'Invalid target', files: ['apps/web/src/../../credentials.ts'],
  }));
  assert.equal(outside.status, 400);
  console.log('Admin settings, access controls, draft review, library, code proposal, and research flows passed.');
} finally {
  await worker.dispose();
}
