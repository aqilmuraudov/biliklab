import { useCallback, useEffect, useState } from 'react';
import {
  adminKnowledgeApi, type TusiConfig, type TusiConfigValue,
  type TusiKnowledgePreview, type TusiModelAvailability, type TusiSettingsRevision,
} from '../lib/adminKnowledgeApi';

type Section = 'prompt' | 'runtime' | 'knowledge' | 'history';
const sections: Array<{ id: Section; label: string }> = [
  { id: 'prompt', label: 'Sistem promptu' },
  { id: 'runtime', label: 'Model və limitlər' },
  { id: 'knowledge', label: 'Bilik və yaddaş' },
  { id: 'history', label: 'Versiyalar' },
];
const labelText: Record<string, string> = {
  teachingGuidance: 'Əlavə tədris göstərişi',
  persona: 'Tusi-nin rolu və üslubu',
  basePersona: 'Tusi-nin rolu və üslubu',
  scopeInstructions: 'Mövzu və fəaliyyət sərhədləri',
  questionModeInstructions: 'Sual üzərində iş',
  conceptModeInstructions: 'Anlayış və çalışma planı',
  'prompts.conceptFallback': 'Model cavab verməyəndə anlayış üçün mətn',
  'prompts.mistakeFallback': 'Məlum olmayan səhv üçün ehtiyat mətn',
  'prompts.hintFallback': 'İlk addım məlum olmayanda ehtiyat ipucu',
  security: 'Promptda təhlükəsizlik qaydaları',
  rules: 'Cavab qaydaları',
  responseRules: 'Cavab qaydaları',
  questionMode: 'Sual üzrə tədris qaydaları',
  generalMode: 'Ümumi söhbət qaydaları',
  hintMode: 'İpucu qaydaları',
  explainMistakeMode: 'Səhvi izah etmə qaydaları',
  conceptMode: 'Anlayışı izah etmə qaydaları',
  primaryModel: 'Əsas model',
  fallbackModel: 'Ehtiyat model',
  temperature: 'Cavabın dəyişkənliyi (temperature)',
  maxTokens: 'Maksimum cavab tokeni',
  topP: 'Söz seçimi həddi (top-p)',
  cacheTtlSeconds: 'Keşin müddəti (saniyə)',
  enabled: 'Aktiv',
  topChunks: 'Modelə verilən maksimum bilik hissəsi',
  maxTotalChars: 'Modelə verilən bilik mətninin simvol həddi',
  minScore: 'Bilik hissəsi üçün minimum uyğunluq',
  recentChatTurnLimit: 'Nəzərə alınan son mesaj cütləri',
  recentAttemptLimit: 'Nəzərə alınan son məşq nəticələri',
  historyTurnsLimit: 'Son dialoq cütlərinin sayı',
  includeStudentProfile: 'Şagird profilini və nəticələrini əlavə et',
  includeStudentMemory: 'Davamlı söhbət yaddaşını əlavə et',
  routingMode: 'Cavab marşrutu',
  gatewayModel: 'Əsas modelin ID-si',
  workersAiModel: 'Workers AI modelinin ID-si',
  freeTextDailyLimit: 'Pulsuz planda gündəlik mətn sorğusu',
  proTextDailyLimit: 'Pro planda gündəlik mətn sorğusu',
  freePhotoDailyLimit: 'Pulsuz planda gündəlik şəkil həddi',
  proPhotoDailyLimit: 'Pro planda gündəlik şəkil həddi',
  chargeCachedResponses: 'Keşdən gələn cavabı limitə say',
  consumeFallbackQuota: 'Daxili ehtiyat cavabı limitə say',
  queryLimit: 'Uyğunluq üçün yoxlanılan maksimum hissə',
  weakSubjectBoost: 'Zəif fənnə uyğunluq əlavəsi',
  keywordLimit: 'Maksimum axtarış sözü',
  minKeywordLength: 'Axtarış sözünün minimum uzunluğu',
  minChunkBudget: 'Yeni bilik hissəsi üçün minimum simvol ehtiyatı',
  weakTopicThreshold: 'Zəif mövzu həddi (%)',
  strongTopicThreshold: 'Güclü mövzu həddi (%)',
  weakSubjectScoreThreshold: 'Zəif fənn üçün diaqnostika həddi (%)',
  weakTopicLimit: 'Maksimum zəif mövzu sayı',
  strongTopicLimit: 'Maksimum güclü mövzu sayı',
  memorySummaryChars: 'Yaddaş xülasəsinin simvol həddi',
  memorySnippetChars: 'Yaddaşa düşən bir mesajın simvol həddi',
  memoryTopicLimit: 'Yaddaşda saxlanan maksimum mövzu sayı',
  math: 'Riyaziyyat',
  az_lang: 'Azərbaycan dili',
  english: 'İngilis dili',
};
const groupText: Record<string, string> = {
  prompts: 'Təlimat mətnləri',
  prompt: 'Təlimat mətnləri',
  generation: 'Cavabın yaradılması',
  models: 'Modellər',
  model: 'Model bağlantısı',
  quota: 'İstifadə hədləri',
  limits: 'İstifadə hədləri',
  knowledge: 'Kitabxana axtarışı',
  memory: 'Söhbət yaddaşı',
  personalization: 'Şagirdə uyğunlaşdırma',
};
const fieldClass = 'w-full rounded-xl border border-black/15 bg-transparent p-2.5 text-sm dark:border-white/20';
const secondaryButton = 'rounded-xl border border-black/15 px-3 py-2 text-sm font-semibold hover:bg-black/5 disabled:opacity-50 dark:border-white/20 dark:hover:bg-white/10';
const primaryButton = 'rounded-xl bg-[#C24C1B] px-4 py-2 text-sm font-bold text-white disabled:opacity-50';

type Field = { path: string[]; value: Exclude<TusiConfigValue, TusiConfig> };

function flatten(config: TusiConfig, parent: string[] = []): Field[] {
  return Object.entries(config).flatMap(([key, value]) => {
    const path = [...parent, key];
    return value && typeof value === 'object' ? flatten(value, path) : [{ path, value }];
  });
}

function update(config: TusiConfig, [key, ...rest]: string[], value: Field['value']): TusiConfig {
  if (!key) return config;
  if (!rest.length) return { ...config, [key]: value };
  const group = config[key];
  return { ...config, [key]: update(group && typeof group === 'object' ? group : {}, rest, value) };
}

function displayName(key: string) {
  return key.replace(/([a-z])([A-Z])/g, '$1 $2');
}

function fieldLabel(path: string[]) {
  const key = path[path.length - 1]!;
  return labelText[path.join('.')] ?? labelText[key] ?? displayName(key);
}

function fieldSection(path: string[]): Section {
  const id = path.join('.').toLowerCase();
  if (/prompt|guidance|persona|response.?rules|mode.?rules/.test(id)) return 'prompt';
  if (/knowledge|memory|student|personalization|history|weak|strong|retriev/.test(id)) return 'knowledge';
  return 'runtime';
}

function FieldEditor({ field, onChange, disabled, modelAvailability }: {
  field: Field;
  onChange: (value: Field['value']) => void;
  disabled: boolean;
  modelAvailability?: TusiModelAvailability;
}) {
  const { value, path } = field;
  const key = path.at(-1);
  const optionalNumber = key === 'topP';
  const placeholder = key === 'gatewayModel' ? modelAvailability?.defaultGatewayModel
    : key === 'workersAiModel' ? modelAvailability?.defaultWorkersAiModel
    : optionalNumber ? 'Provayderin standartı' : undefined;
  const multiline = fieldSection(path) === 'prompt' || (typeof value === 'string' && value.includes('\n'));
  return (
    <label className={multiline ? 'block sm:col-span-2' : 'block'}>
      <span className="mb-1 block text-sm font-semibold">{fieldLabel(path)}</span>
      {key === 'routingMode' ? (
        <select value={String(value)} disabled={disabled} className={fieldClass} onChange={(event) => onChange(event.target.value)}>
          <option value="auto">Avtomatik · əsas, Workers AI, daxili ehtiyat</option>
          <option value="gateway_only">Yalnız əsas model</option>
          <option value="workers_ai_only">Yalnız Workers AI</option>
          <option value="fallback_only">Daxili pedaqoji cavab</option>
        </select>
      ) : typeof value === 'boolean' ? (
        <span className="inline-flex min-h-10 items-center gap-2">
          <input type="checkbox" checked={value} disabled={disabled} onChange={(event) => onChange(event.target.checked)} />
          <span className="text-sm">{value ? 'Aktivdir' : 'Sönülüdür'}</span>
        </span>
      ) : multiline ? (
        <textarea value={value ?? ''} disabled={disabled} rows={Math.max(4, Math.min(14, String(value ?? '').split('\n').length + 2))}
          className={fieldClass} onChange={(event) => onChange(event.target.value)} spellCheck={false} />
      ) : (
        <input value={value ?? ''} disabled={disabled} className={fieldClass} placeholder={placeholder}
          type={typeof value === 'number' || optionalNumber ? 'number' : 'text'} step="any"
          onChange={(event) => {
            if (optionalNumber && !event.target.value) onChange(null);
            else if (typeof value !== 'number' && !optionalNumber) onChange(event.target.value || null);
            else if (Number.isFinite(event.target.valueAsNumber)) onChange(event.target.valueAsNumber);
          }} />
      )}
    </label>
  );
}

export function AdminTusiSettings({ token, onOpenLibrary }: { token: string; onOpenLibrary: () => void }) {
  const [section, setSection] = useState<Section>('prompt');
  const [current, setCurrent] = useState<TusiSettingsRevision>();
  const [defaults, setDefaults] = useState<TusiSettingsRevision>();
  const [modelAvailability, setModelAvailability] = useState<TusiModelAvailability>();
  const [enforcement, setEnforcement] = useState<{ systemGuard: string; responseGuard: string }>();
  const [history, setHistory] = useState<TusiSettingsRevision[]>([]);
  const [config, setConfig] = useState<TusiConfig>({});
  const [guidance, setGuidance] = useState('');
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');
  const [query, setQuery] = useState('');
  const [preview, setPreview] = useState<TusiKnowledgePreview>();
  const [previewBusy, setPreviewBusy] = useState(false);
  const [previewError, setPreviewError] = useState('');
  const [promptMode, setPromptMode] = useState<'concept_qa' | 'hint'>('concept_qa');
  const [promptTopic, setPromptTopic] = useState('');
  const [promptResult, setPromptResult] = useState<{ value: string; config: TusiConfig; guidance: string; mode: string; topic: string }>();
  const [promptBusy, setPromptBusy] = useState(false);
  const [promptError, setPromptError] = useState('');

  function loadDraft(revision: TusiSettingsRevision) {
    setGuidance(revision.teachingGuidance);
    setConfig(revision.config ?? {});
    setReview(false);
    setError('');
    setNotice('');
  }

  const load = useCallback(async () => {
    setBusy(true);
    setError('');
    try {
      const data = await adminKnowledgeApi.getTusiSettings(token);
      setCurrent(data.current);
      setDefaults(data.defaults);
      setModelAvailability(data.modelAvailability);
      setEnforcement(data.enforcement);
      setHistory(data.history);
      loadDraft(data.current);
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Ayarlar yüklənmədi.');
    } finally {
      setBusy(false);
    }
  }, [token]);

  useEffect(() => { void load(); }, [load]);

  async function publish() {
    if (!current || !review || busy) return;
    setBusy(true);
    setError('');
    try {
      const revision = await adminKnowledgeApi.updateTusiSettings(token, guidance.trim(), current.revision, config);
      setCurrent(revision);
      setHistory((previous) => [revision, ...previous].slice(0, 20));
      loadDraft(revision);
      setNotice('Tusi-nin yeni ayarları tətbiq edildi.');
    } catch (reason) {
      setError(reason instanceof Error ? reason.message : 'Ayarlar saxlanmadı.');
    } finally {
      setBusy(false);
    }
  }

  async function searchKnowledge() {
    setPreviewBusy(true);
    setPreviewError('');
    try {
      setPreview(await adminKnowledgeApi.previewTusiKnowledge(token, query.trim(), config));
    } catch (reason) {
      setPreviewError(reason instanceof Error ? reason.message : 'Bilik axtarışı alınmadı.');
    } finally {
      setPreviewBusy(false);
    }
  }

  async function previewPrompt() {
    setPromptBusy(true);
    setPromptError('');
    setPromptResult(undefined);
    try {
      const { prompt } = await adminKnowledgeApi.previewTusiPrompt(token, guidance, config, promptMode, promptTopic);
      setPromptResult({ value: prompt, config, guidance, mode: promptMode, topic: promptTopic });
    } catch (reason) {
      setPromptError(reason instanceof Error ? reason.message : 'Sistem promptu hazırlana bilmədi.');
    } finally {
      setPromptBusy(false);
    }
  }

  const fields = flatten(config);
  const oldValues = new Map(flatten(current?.config ?? {}).map((field) => [field.path.join('.'), field.value]));
  const changes = fields.filter((field) => field.value !== oldValues.get(field.path.join('.')));
  if (current && guidance.trim() !== current.teachingGuidance) {
    changes.unshift({ path: ['teachingGuidance'], value: guidance.trim() });
    oldValues.set('teachingGuidance', current.teachingGuidance);
  }
  const groups = new Map<string, Field[]>();
  for (const field of fields.filter((item) => fieldSection(item.path) === section)) {
    const group = field.path.length > 1 ? field.path[0]! : '';
    groups.set(group, [...groups.get(group) ?? [], field]);
  }

  return (
    <section aria-labelledby="tusi-settings-heading" className="mt-6 space-y-5 rounded-[22px] border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-[#191916]">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 id="tusi-settings-heading" className="font-display text-xl font-extrabold">Tusi idarəetməsi</h2>
          {current && <p className="mt-1 text-sm opacity-70">Aktiv versiya {current.revision || '· Standart'}</p>}
        </div>
        <button type="button" disabled={busy || changes.length > 0} onClick={() => void load()} className={secondaryButton}>Yenilə</button>
      </div>
      {error && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{error}</p>}
      {notice && <p role="status" className="text-sm text-green-700 dark:text-green-300">{notice}</p>}
      {!current && busy && <p role="status" className="text-sm">Ayarlar yüklənir…</p>}
      {current && <>
        <nav aria-label="Tusi ayarlarının bölmələri" className="flex flex-wrap gap-2 border-b border-black/10 pb-3 dark:border-white/10">
          {sections.map(({ id, label }) => (
            <button type="button" key={id} aria-pressed={section === id} disabled={review}
              onClick={() => { setSection(id); if (id === 'knowledge' && !preview) void searchKnowledge(); }}
              className={section === id ? primaryButton : secondaryButton}>{label}</button>
          ))}
        </nav>
        {review ? (
          <div className="space-y-4">
            <h3 className="font-bold">Dəyişiklikləri yoxla</h3>
            {changes.map((field) => (
              <div key={field.path.join('.')} className="rounded-xl border p-3 text-sm dark:border-white/20">
                <p className="font-semibold">{fieldLabel(field.path)}</p>
                <dl className="mt-2 grid gap-3 sm:grid-cols-2">
                  <div><dt className="font-semibold">İndi</dt><dd className="whitespace-pre-wrap break-words">{String(oldValues.get(field.path.join('.')) ?? '—') || '—'}</dd></div>
                  <div><dt className="font-semibold">Təklif</dt><dd className="whitespace-pre-wrap break-words">{String(field.value ?? '—') || '—'}</dd></div>
                </dl>
              </div>
            ))}
            <div className="flex flex-wrap gap-2">
              <button type="button" disabled={busy} className={primaryButton} onClick={() => void publish()}>Təsdiqlə və tətbiq et</button>
              <button type="button" disabled={busy} className={secondaryButton} onClick={() => setReview(false)}>Redaktəyə qayıt</button>
            </div>
          </div>
        ) : <>
          {[...groups.entries()].map(([group, grouped]) => (
            <fieldset key={group} className="grid gap-4 rounded-2xl border border-black/10 p-4 sm:grid-cols-2 dark:border-white/10">
              {group && <legend className="px-2 font-bold">{groupText[group] ?? displayName(group)}</legend>}
              {grouped.map((field) => <FieldEditor key={field.path.join('.')} field={field} disabled={busy} modelAvailability={modelAvailability}
                onChange={(value) => setConfig((previous) => update(previous, field.path, value))} />)}
            </fieldset>
          ))}
          {section === 'prompt' && (
            <>
              <FieldEditor field={{ path: ['teachingGuidance'], value: guidance }} disabled={busy} onChange={(value) => setGuidance(String(value ?? ''))} />
              {enforcement && <details className="rounded-xl border border-black/15 p-3 text-sm dark:border-white/20">
                <summary className="cursor-pointer font-semibold">Platformanın məcburi təhlükəsizlik qaydaları</summary>
                <pre className="mt-3 whitespace-pre-wrap break-words font-sans">{enforcement.systemGuard}</pre>
                <p className="mt-3">{enforcement.responseGuard}</p>
              </details>}
              <form onSubmit={(event) => { event.preventDefault(); void previewPrompt(); }} className="space-y-3 rounded-2xl border border-black/10 p-4 dark:border-white/10">
                <h3 className="font-bold">Yekun sistem promptu</h3>
                <p className="text-sm opacity-75">Qaralama ayarlarını nümunə şagirdlə birləşdir və modelə gedəcək mətni yoxla.</p>
                <div className="grid gap-2 sm:grid-cols-2">
                  <label className="text-sm">Cavab rejimi
                    <select className={fieldClass} value={promptMode} onChange={(event) => setPromptMode(event.target.value as 'concept_qa' | 'hint')}>
                      <option value="concept_qa">Ümumi söhbət</option>
                      <option value="hint">Məşq ipucusu</option>
                    </select>
                  </label>
                  <label className="text-sm">Mövzu (istəyə bağlı)
                    <input className={fieldClass} value={promptTopic} maxLength={500} onChange={(event) => setPromptTopic(event.target.value)} />
                  </label>
                </div>
                <button className={secondaryButton} disabled={promptBusy}>{promptBusy ? 'Hazırlanır…' : 'Tam prompta bax'}</button>
                {promptError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{promptError}</p>}
                {promptResult && promptResult.config === config && promptResult.guidance === guidance &&
                  promptResult.mode === promptMode && promptResult.topic === promptTopic && (
                  <textarea readOnly value={promptResult.value} rows={14} className={fieldClass + ' font-mono'} aria-label="Yekun sistem promptu" />
                )}
              </form>
            </>
          )}
          {section === 'runtime' && modelAvailability && (
            <p className="text-sm opacity-75">Əsas bağlantı {modelAvailability.gatewayConfigured ? 'qurulub' : 'qurulmayıb'}. Workers AI {modelAvailability.workersAiConfigured ? 'qurulub' : 'qurulmayıb'}.</p>
          )}
          {section === 'knowledge' && (
            <div className="space-y-4 rounded-2xl border border-black/10 p-4 dark:border-white/10">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold">Tusi hansı məlumatdan istifadə edir?</h3>
                <button type="button" className={secondaryButton} onClick={onOpenLibrary}>Bilik kitabxanasını aç</button>
              </div>
              {preview?.context.map(({ label, description }) => <p key={label} className="text-sm"><strong>{label}</strong> {description}</p>)}
              {!!preview?.subjects.length && <ul className="grid gap-2 sm:grid-cols-3">
                {preview.subjects.map(({ id, title, documents, chunks }) => (
                  <li key={id} className="rounded-xl bg-black/5 p-3 text-sm dark:bg-white/5">
                    <strong className="block">{title}</strong>{documents} təsdiqli sənəd, {chunks} bilik hissəsi
                  </li>
                ))}
              </ul>}
              <form onSubmit={(event) => { event.preventDefault(); void searchKnowledge(); }} className="space-y-2">
                <label className="block text-sm font-semibold" htmlFor="tusi-knowledge-query">Mövzu üzrə Tusi-yə veriləcək bilik hissələri</label>
                <div className="flex flex-col gap-2 sm:flex-row">
                  <input id="tusi-knowledge-query" maxLength={300} value={query} onChange={(event) => setQuery(event.target.value)}
                    placeholder="Məsələn, kvadrat tənlik" className={fieldClass} />
                  <button className={secondaryButton} disabled={previewBusy || !query.trim()}>{previewBusy ? 'Yoxlanır…' : 'Axtar'}</button>
                </div>
              </form>
              {previewError && <p role="alert" className="text-sm text-red-700 dark:text-red-300">{previewError}</p>}
              {preview?.matches.map((match) => <details key={match.id} className="rounded-xl border p-3 text-sm dark:border-white/20">
                <summary className="cursor-pointer font-semibold">{match.sourceRef || match.subjectId}</summary>
                <p className="mt-2 whitespace-pre-wrap break-words">{match.content}</p>
              </details>)}
            </div>
          )}
          {section === 'history' && (
            <div className="space-y-2">
              {defaults && <button type="button" disabled={busy} className={secondaryButton} onClick={() => { loadDraft(defaults); setSection('prompt'); }}>Standart ayarları qaralamaya yüklə</button>}
              {history.map((revision) => <div key={revision.revision} className="flex flex-wrap items-center justify-between gap-2 rounded-xl border p-3 text-sm dark:border-white/20">
                <span>Versiya {revision.revision}{revision.changedAt && ` · ${new Date(revision.changedAt).toLocaleString('az-AZ')}`}</span>
                {revision.revision === current.revision
                  ? <strong>Aktiv</strong>
                  : <button type="button" disabled={busy} className={secondaryButton} onClick={() => { loadDraft(revision); setSection('prompt'); }}>Qaralamaya yüklə</button>}
              </div>)}
            </div>
          )}
          <div className="flex flex-wrap items-center gap-3 border-t border-black/10 pt-4 dark:border-white/10">
            <button type="button" disabled={busy || !changes.length} onClick={() => setReview(true)} className={primaryButton}>Dəyişikliklərə bax{changes.length > 0 && ` (${changes.length})`}</button>
            {changes.length > 0 && <button type="button" disabled={busy} onClick={() => loadDraft(current)} className={secondaryButton}>Qaralamanı sıfırla</button>}
          </div>
        </>}
      </>}
      </section>
  );
}
