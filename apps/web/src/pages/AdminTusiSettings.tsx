import { useState } from 'react';
import { adminKnowledgeApi, type TusiSettingsRevision } from '../lib/adminKnowledgeApi';

export function AdminTusiSettings({ token }: { token: string }) {
  const [history, setHistory] = useState<TusiSettingsRevision[]>([]);
  const [current, setCurrent] = useState<TusiSettingsRevision>();
  const [guidance, setGuidance] = useState('');
  const [review, setReview] = useState(false);
  const [busy, setBusy] = useState(false);
  const [status, setStatus] = useState('');

  async function load() {
    setBusy(true);
    setStatus('');
    try {
      const data = await adminKnowledgeApi.getTusiSettings(token);
      setCurrent(data.current);
      setHistory(data.history);
      setGuidance(data.current.teachingGuidance);
      setReview(false);
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Ayarlar yüklənmədi.');
    } finally {
      setBusy(false);
    }
  }

  async function publish() {
    if (!current || !review) return;
    setBusy(true);
    setStatus('');
    try {
      const revision = await adminKnowledgeApi.updateTusiSettings(token, guidance.trim(), current.revision);
      setCurrent(revision);
      setHistory((previous) => [revision, ...previous].slice(0, 20));
      setGuidance(revision.teachingGuidance);
      setReview(false);
      setStatus('Tədris göstərişi tətbiq edildi.');
    } catch (error) {
      setStatus(error instanceof Error ? error.message : 'Ayarlar saxlanmadı.');
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mt-6 space-y-3 rounded-[22px] border border-black/10 bg-white p-5 dark:border-white/10 dark:bg-[#191916]">
      <h2 className="font-display text-lg font-bold">Tusi-nin tədris ayarları</h2>
      <button type="button" disabled={busy} onClick={() => void load()} className="text-sm font-semibold underline">
        {current ? 'Ayarları yenilə' : 'Ayarları aç'}
      </button>
      {current && (
        <>
          <label htmlFor="tusi-guidance" className="block text-sm font-semibold">Əlavə tədris göstərişi</label>
          <textarea id="tusi-guidance" value={guidance} maxLength={2000} rows={4} disabled={busy || review}
            onChange={(event) => setGuidance(event.target.value)}
            className="w-full rounded-xl border border-black/15 bg-transparent p-3 text-sm dark:border-white/20" />
          {history.length > 0 && !review && (
            <label className="block text-sm">Əvvəlki təlimatı yüklə
              <select value="" disabled={busy} onChange={(event) => {
                const previous = history.find((item) => item.revision === Number(event.target.value));
                setGuidance(previous?.teachingGuidance ?? '');
              }} className="ml-2 rounded-lg border bg-transparent p-2">
                <option value="" disabled>Versiya seç</option>
                <option value="0">Standart göstəriş</option>
                {history.filter((item) => item.revision !== current.revision).map((item) => (
                  <option key={item.revision} value={item.revision}>Versiya {item.revision}{item.changedAt ? ` · ${new Date(item.changedAt).toLocaleString('az-AZ')}` : ''}</option>
                ))}
              </select>
            </label>
          )}
          {review ? (
            <div className="space-y-2 rounded-xl border border-black/15 p-3 text-sm dark:border-white/20">
              <p><strong>Hazırkı:</strong> {current.teachingGuidance || 'Standart göstəriş'}</p>
              <p><strong>Yeni:</strong> {guidance.trim() || 'Standart göstəriş'}</p>
              <button type="button" disabled={busy} onClick={() => void publish()} className="mr-4 font-bold underline">Təsdiqlə və tətbiq et</button>
              <button type="button" disabled={busy} onClick={() => setReview(false)}>Redaktəyə qayıt</button>
            </div>
          ) : (
            <button type="button" disabled={busy || guidance.trim() === current.teachingGuidance}
              onClick={() => setReview(true)} className="text-sm font-bold underline disabled:opacity-50">Dəyişikliyə bax</button>
          )}
        </>
      )}
      {status && <p role="status" className="text-sm">{status}</p>}
    </section>
  );
}
