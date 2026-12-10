import { useState, type FormEvent } from 'react';
import type { SubjectId } from '@biliklab/shared';
import { adminKnowledgeApi } from '../lib/adminKnowledgeApi';

type Mode = 'chat' | 'research' | 'code';
type Message = { role: 'user' | 'assistant'; content: string; mode?: Mode; sources?: Array<{title: string; url: string}>; suggestedLinks?: string[]; knowledgeSources?: Array<{id: string; sourceRef: string; subjectId: string}>; searchStatus?: string };

export function AdminAssistant({ token, onDraftSaved }: { token: string; onDraftSaved: (id: string, subject: SubjectId) => void }) {
  const [messages, setMessages] = useState<Message[]>([]);
  const [draft, setDraft] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [mode, setMode] = useState<Mode>('chat');
  const [codeFile, setCodeFile] = useState<File | null>(null);
  const [repoFiles, setRepoFiles] = useState('');
  const [runUrl, setRunUrl] = useState('');
  const [material, setMaterial] = useState('');
  const [materialTitle, setMaterialTitle] = useState('');
  const [subject, setSubject] = useState<SubjectId>('math');
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState('');

  async function queueRepoTask() {
    const files = repoFiles.split(',').map((file) => file.trim()).filter(Boolean);
    if (!draft.trim() || !files.length || busy) return;
    setBusy(true);
    setError('');
    setRunUrl('');
    try {
      const result = await adminKnowledgeApi.queueCodeWorkflow(token, draft.trim(), files);
      setRunUrl(result.url);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Kod işi başlamadı.');
    } finally {
      setBusy(false);
    }
  }

  function prepareMaterial(message: Message) {
    const sources = message.sources?.map(({ title, url }) => `- ${title}: ${url}`) ?? [];
    const library = message.knowledgeSources?.map(({ sourceRef, subjectId }) => `- ${sourceRef || subjectId}`) ?? [];
    const references = [...sources, ...library];
    setMaterial(references.length ? `${message.content}\n\nMənbələr\n${references.join('\n')}` : message.content);
    setMaterialTitle('');
    setSaveError('');
  }

  async function saveMaterial(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!material.trim() || !materialTitle.trim() || saving) return;
    setSaving(true);
    setSaveError('');
    try {
      const file = new File([material], 'ai-material.md', { type: 'text/markdown' });
      const result = await adminKnowledgeApi.uploadDocument(token, {
        file, subjectId: subject, title: materialTitle, clientExtractedText: material,
      });
      setMaterial('');
      onDraftSaved(result.document.id, subject);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Qaralama saxlanmadı.');
    } finally {
      setSaving(false);
    }
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const content = draft.trim();
    if (!content || busy) return;
    const next: Message[] = [...messages, { role: 'user' as const, content }].slice(-11);
    setBusy(true);
    setError('');
    try {
      let codeContext: string | undefined;
      if (mode === 'code' && codeFile) {
        if (codeFile.size > 39000 || !/\.(tsx?|jsx?|css|sql|md)$/i.test(codeFile.name)) {
          throw new Error('39 KB-dan kiçik dəstəklənən mətn faylı seç.');
        }
        codeContext = JSON.stringify({ name: codeFile.name, content: await codeFile.text() });
        if (codeContext.length > 40000) throw new Error('Fayl çox uzundur. Lazım olan hissəni ayrıca saxlayıb seç.');
      }
      const history = next.map(({ role, content: text }) => ({ role, content: text.slice(0, 4000) }));
      const result = await adminKnowledgeApi.askAssistant(token, history, mode, codeContext);
      let searchStatus: string | undefined;
      if (mode !== 'code') {
        if (!result.searched) searchStatus = 'Bu cavab üçün internet axtarışı aparılmayıb.';
        else if (result.sources.length) searchStatus = 'İnternet axtarışı aparılıb.';
        else searchStatus = result.suggestedLinks.length
          ? 'İnternet axtarışı aparılıb. Təklif olunan keçidləri yoxla.'
          : 'İnternet axtarışı aparılıb. Mənbə keçidi qaytarılmayıb.';
      }
      setMessages([...next, { role: 'assistant', mode, content: result.answer, sources: result.sources, suggestedLinks: result.suggestedLinks, knowledgeSources: result.knowledgeSources, searchStatus }]);
      setDraft('');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Cavab alınmadı. Yenidən cəhd et.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 rounded-[22px] border border-black/10 bg-white p-5 shadow-sm dark:border-white/10 dark:bg-[#191916]" aria-labelledby="assistant-title">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div><h2 id="assistant-title" className="font-display text-lg font-bold">AI köməkçi</h2>
          <p className="mt-1 text-sm text-[#6E6A61] dark:text-[#B9B4AA]">İnternetdə və Bilik Kitabxanasında axtar. Nəticəni baxış üçün qaralama kimi saxla.</p></div>
        {messages.length > 0 && <button type="button" disabled={busy} onClick={() => setMessages([])} className="text-sm font-semibold text-[#C8531E] disabled:opacity-50">Yeni söhbət</button>}
      </div>
      {messages.length > 0 && <div className="mt-4 max-h-96 space-y-3 overflow-y-auto" aria-live="polite">
        {messages.map((message, index) => <div key={index} className="rounded-2xl bg-[#FBFAF8] p-3 text-sm dark:bg-white/5"><strong>{message.role === 'user' ? 'Sən' : 'Köməkçi'}</strong><p className="mt-1 whitespace-pre-wrap break-words">{message.content}</p>
          {message.searchStatus && <p className="mt-2 text-xs">{message.searchStatus}</p>}
          {!!message.sources?.length && <div className="mt-2"><strong>Mənbələr</strong><ul className="list-inside list-disc">{message.sources.map((source) => <li key={source.url}><a className="text-[#C8531E] underline" href={source.url} target="_blank" rel="noopener noreferrer">{source.title}</a></li>)}</ul></div>}
          {!!message.suggestedLinks?.length && <div className="mt-2"><strong>Yoxlamaq üçün keçidlər</strong><ul>{message.suggestedLinks.map((url) => <li key={url}><a className="break-all text-[#C8531E] underline" href={url} target="_blank" rel="noopener noreferrer">{url}</a></li>)}</ul></div>}
          {!!message.knowledgeSources?.length && <div className="mt-2"><strong>İstifadəyə təqdim edilmiş kitabxana hissələri</strong><ul className="list-inside list-disc">{message.knowledgeSources.map((source) => <li key={source.id}>{source.sourceRef || source.subjectId}</li>)}</ul></div>}
          {message.role === 'assistant' && message.mode !== 'code' && <button type="button" disabled={saving} onClick={() => prepareMaterial(message)} className="mt-2 font-semibold underline">Qaralama hazırla</button>}
        </div>)}
      </div>}
      <form onSubmit={submit} className="mt-4 space-y-3">
        <label htmlFor="assistant-mode" className="block text-sm font-semibold">İş rejimi</label>
        <select id="assistant-mode" value={mode} disabled={busy} onChange={(event) => {
          setMode(event.target.value as Mode);
          setMessages([]);
          setError('');
        }} className="rounded-xl border border-black/15 bg-transparent p-2 text-sm dark:border-white/20">
          <option value="chat">Söhbət, internet və kitabxana</option>
          <option value="research">Ətraflı araşdırma</option>
          <option value="code">Kod təklifi</option>
        </select>
        {mode === 'code' && (
          <div className="space-y-2">
            <label className="block text-sm">
              Mənbə faylı (istəyə bağlı). Açar və şəxsi məlumat olan faylları göndərmə.
              <input type="file" disabled={busy} accept=".ts,.tsx,.js,.jsx,.css,.sql,.md"
                onChange={(event) => setCodeFile(event.target.files?.[0] ?? null)} className="mt-1 block w-full" />
            </label>
            <a href="https://github.com/aqilmuraudov/biliklab/actions/workflows/tusi-code-worker.yml"
              target="_blank" rel="noopener noreferrer" className="text-sm font-semibold underline">
              Repo üzərində kod işi və testlər
            </a>
            <label className="block text-sm">
              Repoda fayl yolları (vergüllə ayır)
              <input value={repoFiles} onChange={(event) => setRepoFiles(event.target.value)} maxLength={1200}
                placeholder="apps/web/src/lib/formatText.ts" className="mt-1 block w-full rounded-xl border bg-transparent p-2" />
            </label>
            <button type="button" disabled={busy || !draft.trim() || !repoFiles.trim()}
              onClick={() => void queueRepoTask()} className="block text-sm font-semibold underline disabled:opacity-50">
              Repoda dəyişiklik təklifi və test hazırla
            </button>
            {runUrl && <a href={runUrl} target="_blank" rel="noopener noreferrer" className="block text-sm font-semibold underline">İşin vəziyyətinə bax</a>}
          </div>
        )}
        <label htmlFor="assistant-message" className="block text-sm font-semibold">Tapşırığın</label>
        <textarea id="assistant-message" value={draft} onChange={(event) => setDraft(event.target.value)} maxLength={4000} rows={3} className="w-full rounded-2xl border border-black/15 bg-transparent p-3 text-sm dark:border-white/20" placeholder="Məsələn: 9-cu sinif üçün dərs planı təklif et" />
        {error && <p role="alert" className="text-sm text-red-600">{error}</p>}
        <button disabled={busy || !draft.trim()} className="rounded-full bg-[#F2743A] px-5 py-2.5 text-sm font-bold text-white disabled:opacity-50">{busy ? 'Hazırlanır…' : 'Göndər'}</button>
      </form>
      {material && (
        <form onSubmit={saveMaterial} className="mt-5 space-y-3 border-t border-black/10 pt-4 dark:border-white/10">
          <h3 className="font-bold">Kitabxana qaralaması</h3>
          <label className="block text-sm">Sənədin adı
            <input required maxLength={120} value={materialTitle} onChange={(event) => setMaterialTitle(event.target.value)} className="mt-1 block w-full rounded-xl border bg-transparent p-2" />
          </label>
          <label className="block text-sm">Fənn
            <select value={subject} onChange={(event) => setSubject(event.target.value as SubjectId)} className="ml-2 rounded-lg border bg-transparent p-2">
              <option value="math">Riyaziyyat</option><option value="az_lang">Azərbaycan dili</option><option value="english">İngilis dili</option>
            </select>
          </label>
          <label className="block text-sm">Mətn və mənbələr
            <textarea required value={material} onChange={(event) => setMaterial(event.target.value)} rows={6} className="mt-1 block w-full rounded-xl border bg-transparent p-2" />
          </label>
          <p className="text-sm">Tusi materialı kitabxanada təsdiqlədikdən sonra istifadə edə biləcək.</p>
          {saveError && <p role="alert" className="text-sm text-red-600">{saveError}</p>}
          <button disabled={saving} className="mr-4 text-sm font-bold underline">{saving ? 'Saxlanır…' : 'Qaralamanı saxla'}</button>
          <button type="button" disabled={saving} onClick={() => setMaterial('')} className="text-sm">Bağla</button>
        </form>
      )}
    </section>
  );
}
