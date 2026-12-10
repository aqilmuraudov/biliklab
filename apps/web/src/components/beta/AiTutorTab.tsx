import { useCallback, useEffect, useState } from 'react';
import { Database, Loader2, Lock, Send, Sparkles, Zap } from 'lucide-react';
import type { AiQuotaDto } from '@biliklab/shared';
import { ApiClientError, apiClient } from '../../lib/apiClient';
import { Badge, ErrorNote, Meter, PanelHeading, PrimaryButton, SuccessNote } from './BetaUi';

export interface AiTutorTabProps {
  token: string;
  isPro: boolean;
}

interface ChatEntry {
  id: string;
  role: 'user' | 'assistant';
  text: string;
  cached?: boolean;
  modelUsed?: string;
}

/** AI Repetitor: canlı kvota, `/ai/tutor` cavabları və KV keş indikatoru. */
export function AiTutorTab({ token, isPro }: AiTutorTabProps) {
  const [quota, setQuota] = useState<AiQuotaDto | null>(null);
  const [quotaError, setQuotaError] = useState<string | null>(null);
  const [entries, setEntries] = useState<ChatEntry[]>([]);
  const [prompt, setPrompt] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [limitHit, setLimitHit] = useState(false);

  const loadQuota = useCallback(async () => {
    setQuotaError(null);

    try {
      setQuota(await apiClient.ai.quota(token));
    } catch (reason) {
      setQuotaError(reason instanceof ApiClientError ? reason.message : 'AI kvotası yüklənmədi.');
    }
  }, [token]);

  useEffect(() => {
    void loadQuota();
  }, [loadQuota]);

  const sendPrompt = async () => {
    const text = prompt.trim();
    if (text.length < 2) {
      setError('Sual və ya ipucu istəyi ən azı 2 simvol olmalıdır.');
      return;
    }

    setPending(true);
    setError(null);
    setLimitHit(false);
    setEntries((current) => [...current, { id: `u-${Date.now()}`, role: 'user', text }]);
    setPrompt('');

    try {
      const response = await apiClient.ai.tutor(
        { interactionType: 'concept_qa', userPrompt: text },
        token
      );

      setEntries((current) => [
        ...current,
        {
          id: response.id,
          role: 'assistant',
          text: response.response,
          cached: response.wasCached,
          modelUsed: response.modelUsed,
        },
      ]);
      setQuota(response.quota);
    } catch (reason) {
      if (reason instanceof ApiClientError) {
        if (reason.status === 429 || reason.code === 'AI_QUOTA_EXCEEDED') {
          setLimitHit(true);
        }
        setError(reason.message);
      } else {
        setError('AI Repetitor cavab vermədi.');
      }
    } finally {
      setPending(false);
    }
  };

  const usedLabel = quota ? `${quota.textUsed}/${quota.textLimit}` : '—';
  const plan = (quota?.plan ?? (isPro ? 'pro' : 'free')) === 'pro' ? 'Pro' : 'Pulsuz';
  const planLabel = quota ? `${plan} · ${quota.textLimit}` : plan;

  return (
    <div className="space-y-4">
      <section className="bl-card p-4 sm:p-5">
        <PanelHeading
          title="AI Repetitor"
          caption="DİM izahlı cavab, addım-addım həll və konsept sualları — canlı Worker üzərindən."
          action={<Badge tone={quota?.plan === 'pro' ? 'success' : 'warn'}>{planLabel}</Badge>}
        />

        <div className="mt-3 rounded-control border border-line bg-subtle px-3 py-2.5">
          <div className="flex items-baseline justify-between gap-2">
            <p className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">
              Gündəlik mətn sorğusu
            </p>
            <p className="bl-figure text-[13px] font-semibold text-ink">{usedLabel}</p>
          </div>
          <div className="mt-1.5">
            <Meter
              value={quota?.textUsed ?? 0}
              max={Math.max(1, quota?.textLimit ?? 1)}
              color={quota && quota.textRemaining === 0 ? 'var(--status-error)' : 'var(--brand-primary)'}
            />
          </div>
          <p className="mt-1.5 text-[11px] text-muted">
            {quota
              ? `${quota.textRemaining} sorğu qalıb · foto limiti: ${quota.photoLimit}`
              : 'Kvota yüklənir…'}
          </p>
        </div>

        {quotaError ? <div className="mt-2"><ErrorNote message={quotaError} onRetry={() => void loadQuota()} /></div> : null}

        <div className="mt-3 space-y-2">
          {entries.length === 0 ? (
            <p className="text-[12px] leading-snug text-muted">
              Məsələn: “Kvadrat tənliyin diskriminantı mənfi olanda kökləri necə izah edim?” və ya
              “Vyeta teoremi ilə sürətli həll göstər”.
            </p>
          ) : (
            entries.map((entry) =>
              entry.role === 'user' ? (
                <div key={entry.id} className="flex justify-end">
                  <p className="max-w-[85%] rounded-control border border-line bg-brandsoft px-3 py-2 text-[12.5px] leading-snug text-ink">
                    {entry.text}
                  </p>
                </div>
              ) : (
                <div key={entry.id} className="rounded-control border border-line bg-subtle px-3 py-2.5">
                  <div className="flex items-center gap-2">
                    <Sparkles size={13} strokeWidth={2} className="text-brand" />
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">AI Repetitor</p>
                    {entry.cached ? (
                      <span className="ml-auto flex items-center gap-1 rounded-pill border border-line bg-surface px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-success">
                        <Database size={10} strokeWidth={2} />
                        Keşdən · 0 AZN
                      </span>
                    ) : (
                      <span className="ml-auto flex items-center gap-1 rounded-pill border border-line bg-surface px-2 py-0.5 text-[10px] font-bold uppercase tracking-wide text-brand">
                        <Zap size={10} strokeWidth={2} />
                        Canlı
                      </span>
                    )}
                  </div>
                  <p className="mt-1.5 whitespace-pre-wrap text-[12.5px] leading-relaxed text-ink">
                    {entry.text}
                  </p>
                  {entry.modelUsed ? (
                    <p className="bl-figure mt-1 text-[10px] text-muted">model: {entry.modelUsed}</p>
                  ) : null}
                </div>
              )
            )
          )}
        </div>

        <form
          onSubmit={(event) => {
            event.preventDefault();
            void sendPrompt();
          }}
          className="mt-3 flex flex-col gap-2 sm:flex-row"
          noValidate
        >
          <label htmlFor="beta-ai-prompt" className="sr-only">
            AI Repetitor sualı
          </label>
          <input
            id="beta-ai-prompt"
            name="beta-ai-prompt"
            value={prompt}
            onChange={(event) => setPrompt(event.target.value)}
            placeholder="Sualınızı yazın — addım-addım izah alın"
            className="min-h-[46px] flex-1 rounded-control border border-line bg-subtle px-3.5 text-[13px] text-ink placeholder:text-muted focus:border-brand focus:outline-none"
          />
          <PrimaryButton type="submit" busy={pending}>
            <Send size={14} strokeWidth={2} />
            Göndər
          </PrimaryButton>
        </form>

        {pending ? (
          <p className="mt-2 flex items-center gap-1.5 text-[11.5px] text-muted">
            <Loader2 size={13} strokeWidth={2} className="animate-spin" />
            AI Repetitor düşünür…
          </p>
        ) : null}

        {error ? <div className="mt-2"><ErrorNote message={error} /></div> : null}

        {limitHit ? (
          <div className="mt-3 space-y-2 rounded-control border border-line bg-subtle p-3">
            <p className="flex items-center gap-1.5 text-[12.5px] font-bold text-ink">
              <Lock size={13} strokeWidth={2} className="text-streak" />
              Pulsuz limit bitdi
            </p>
            <p className="text-[11.5px] leading-snug text-muted">
              BilikLab Pro (5 AZN / ay) ilə AI Repetitor gündə 15 sorğuya, bütün Pro sınaqlar və limitsiz
              mikrodərslərə çıxış açılır. “Bu gün” bölməsindən promo kodla Pro planı dərhal aktivləşdirə bilərsiniz.
              dərhal aktivləşdirir.
            </p>
            <SuccessNote message="Pro abunəlik ilə gündəlik ipucu limiti artır." />
          </div>
        ) : null}
      </section>
    </div>
  );
}

export default AiTutorTab;
