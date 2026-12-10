import { useCallback, useEffect, useState } from 'react';
import { Award, Building2, Clock, Flame, KeyRound, Loader2, Target, TrendingUp } from 'lucide-react';
import type {
  BillingStatusDto,
  DashboardSummaryDto,
  UniversityMajorDto,
  UserProfile,
} from '@biliklab/shared';
import { SUBJECT_META, SUBSCRIPTION_PRICE_QEPIK } from '@biliklab/shared';
import { StatCard } from '../StatCard';
import { ApiClientError, apiClient } from '../../lib/apiClient';
import { Badge, ErrorNote, Meter, PanelHeading, PrimaryButton, SuccessNote, TextInput } from './BetaUi';

export interface TodayTabProps {
  token: string;
  user: UserProfile;
  billing: BillingStatusDto | null;
  onBillingChange: (billing: BillingStatusDto) => void;
}

function formatAzDate(iso: string | null): string {
  if (!iso) {
    return '—';
  }

  const [year, month, day] = iso.slice(0, 10).split('-');
  return year && month && day ? `${day}.${month}.${year}` : iso;
}

/** Bu gün: canlı dashboard, hədəf universitetlər və Pro promo aktivləşdirmə. */
export function TodayTab({ token, user, billing, onBillingChange }: TodayTabProps) {
  const [summary, setSummary] = useState<DashboardSummaryDto | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<string | null>(null);

  const [majors, setMajors] = useState<UniversityMajorDto[] | null>(null);
  const [majorsLoading, setMajorsLoading] = useState(true);
  const [majorsError, setMajorsError] = useState<string | null>(null);

  const [promo, setPromo] = useState('');
  const [redeeming, setRedeeming] = useState(false);
  const [promoNote, setPromoNote] = useState<{ tone: 'success' | 'error'; text: string } | null>(null);

  const monthlyAz = SUBSCRIPTION_PRICE_QEPIK / 100;

  const loadSummary = useCallback(async () => {
    setSummaryLoading(true);
    setSummaryError(null);

    try {
      setSummary(await apiClient.dashboard.summary(token));
    } catch (reason) {
      setSummaryError(reason instanceof ApiClientError ? reason.message : 'Dashboard yüklənmədi.');
    } finally {
      setSummaryLoading(false);
    }
  }, [token]);

  const loadMajors = useCallback(async () => {
    setMajorsLoading(true);
    setMajorsError(null);

    try {
      setMajors(await apiClient.majors.list({ examGroup: user.examGroup, limit: 6 }));
    } catch (reason) {
      setMajorsError(reason instanceof ApiClientError ? reason.message : 'Universitet siyahısı yüklənmədi.');
    } finally {
      setMajorsLoading(false);
    }
  }, [user.examGroup]);

  useEffect(() => {
    void loadSummary();
  }, [loadSummary]);

  useEffect(() => {
    void loadMajors();
  }, [loadMajors]);

  const handleRedeem = async () => {
    const code = promo.trim();
    if (code.length < 3) {
      setPromoNote({ tone: 'error', text: 'Promo kod minimum 3 simvol olmalıdır.' });
      return;
    }

    setRedeeming(true);
    setPromoNote(null);

    try {
      const next = await apiClient.billing.redeemPromo(code, token);
      onBillingChange(next);
      setPromoNote({
        tone: 'success',
        text: `BilikLab Pro aktivləşdirildi (${code.toUpperCase()}). AI limiti 15 sorğuya, bütün sınaqlar açıldı.`,
      });
    } catch (reason) {
      setPromoNote({
        tone: 'error',
        text: reason instanceof ApiClientError ? reason.message : 'Promo kod tətbiq olunmadı.',
      });
    } finally {
      setRedeeming(false);
    }
  };

  const streakDays = summary?.streakDays ?? user.streakDays;
  const totalXp = summary?.totalXp ?? user.totalXp;
  const predicted = summary ? Math.round(summary.predictedBuraxilisScore) : null;
  const weakTopics = summary?.weakTopics ?? [];
  const groupLabel = `${user.examGroup} qrup`;

  return (
    <div className="space-y-4">
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Streak"
          value={String(streakDays)}
          unit="gün"
          hint="Ardıcıl aktivlik — hər gün 1 dəqiqə də sayılır."
          icon={Flame}
          accent="var(--accent-streak)"
        />
        <StatCard
          label="XP"
          value={String(totalXp)}
          unit="XP"
          hint="Diaqnostika, dərs və sınaqlardan toplanır."
          icon={Award}
          accent="var(--brand-primary)"
        />
        <StatCard
          label="Proqnoz Bal"
          value={predicted === null ? '—' : String(predicted)}
          unit="/ 300"
          hint="Son nəticələrə görə DİM buraxılış proqnozu."
          icon={Target}
          accent="var(--status-success)"
        />
        <StatCard
          label="Bugün"
          value={summary ? String(summary.todayQuestionsSolved) : '0'}
          unit="sual"
          hint={summary ? `${summary.todayStudyMinutes} dəqiqə aktiv oxu` : 'Canlı statistika gözlənilir.'}
          icon={Clock}
          accent="var(--text-secondary)"
        />
      </section>

      {summaryLoading ? (
        <div className="flex items-center gap-2 text-[12px] text-muted">
          <Loader2 size={14} strokeWidth={2} className="animate-spin" />
          Canlı dashboard yüklənir…
        </div>
      ) : null}

      {summaryError ? <ErrorNote message={summaryError} onRetry={() => void loadSummary()} /> : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <section className="bl-card p-4 sm:p-5">
          <PanelHeading
            title="Zəif Mövzular"
            caption="Canlı mastery hesablaması — DİM buraxılışında ən çox itki verən mövzular."
            action={<Badge tone={weakTopics.length > 0 ? 'warn' : 'success'}>{weakTopics.length} mövzu</Badge>}
          />

          <div className="mt-3 space-y-2.5">
            {weakTopics.length === 0 ? (
              <p className="text-[12px] leading-snug text-muted">
                Hələ zəif mövzu yoxdur. “Öyrən & Diaqnostika” tabından adaptiv diaqnostika keçin — baza
                boşluqları burada görünəcək.
              </p>
            ) : (
              weakTopics.slice(0, 5).map((topic) => (
                <div key={topic.topicId}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[12.5px] font-semibold leading-snug text-ink">
                      {topic.titleAz}
                      <span className="ml-1.5 text-[11px] font-medium text-muted">
                        {SUBJECT_META[topic.subjectId]?.shortNameAz ?? topic.subjectId}
                      </span>
                    </p>
                    <span className="bl-figure text-[12px] font-semibold text-muted">
                      {Math.round(topic.masteryScore)}%
                    </span>
                  </div>
                  <div className="mt-1">
                    <Meter
                      value={topic.masteryScore}
                      max={100}
                      color={topic.masteryScore < 50 ? 'var(--status-error)' : 'var(--accent-streak)'}
                    />
                  </div>
                </div>
              ))
            )}
          </div>
        </section>

        <section className="bl-card p-4 sm:p-5">
          <PanelHeading
            title="Hədəf Universitetlər"
            caption={`${groupLabel} üzrə keçən ilin keçid balları (canlı /majors).`}
            action={<Badge tone="brand">Ixtisas seçimi</Badge>}
          />

          <div className="mt-3 space-y-2">
            {majorsLoading ? (
              <div className="flex items-center gap-2 text-[12px] text-muted">
                <Loader2 size={14} strokeWidth={2} className="animate-spin" />
                Universitetlər yüklənir…
              </div>
            ) : majorsError ? (
              <ErrorNote message={majorsError} onRetry={() => void loadMajors()} />
            ) : (majors ?? []).length === 0 ? (
              <p className="text-[12px] leading-snug text-muted">
                Bu qrup üçün ixtisas məlumatı hələ doldurulmayıb.
              </p>
            ) : (
              (majors ?? []).map((major) => (
                <article
                  key={major.id}
                  className="rounded-control border border-line bg-subtle px-3 py-2.5"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <p className="flex items-center gap-1.5 text-[12.5px] font-bold leading-tight text-ink">
                        <Building2 size={12} strokeWidth={2} className="shrink-0 text-brand" />
                        {major.universityAz}
                      </p>
                      <p className="mt-0.5 truncate text-[11.5px] text-muted">{major.majorAz}</p>
                    </div>
                    <div className="shrink-0 text-right">
                      <p className="bl-figure text-[13px] font-semibold text-ink">{major.lastYearMinScore}</p>
                      <p className="text-[10px] uppercase tracking-wide text-muted">
                        {major.tuitionType === 'state_funded' ? 'Dövlət' : 'Ödənişli'} · {major.academicYear}
                      </p>
                    </div>
                  </div>
                </article>
              ))
            )}
          </div>
        </section>
      </div>

      <section className="bl-card p-4 sm:p-5">
        <PanelHeading
          title={`BilikLab Pro — ${monthlyAz} AZN / ay`}
          caption="Bütün Pro sınaqlar, AI Repetitor 15 sorğu/gün və limitsiz mikrodərs dəstləri."
          action={
            billing?.isPro ? (
              <Badge tone="success">Pro aktiv</Badge>
            ) : (
              <Badge tone="warn">Pulsuz plan</Badge>
            )
          }
        />

        {billing?.isPro ? (
          <div className="mt-3 space-y-2">
            <SuccessNote
              message={`Pro plan aktivdir${billing.provider ? ` (${billing.provider})` : ''}${
                billing.expiresAt ? ` · bitmə tarixi: ${formatAzDate(billing.expiresAt)}` : ''
              }. Buraxılış Sınağı tabında Pro imtahanlar açıqdır.`}
            />
            <p className="flex items-center gap-1.5 text-[11.5px] text-muted">
              <TrendingUp size={13} strokeWidth={2} className="text-success" />
              AI Repetitor limiti Pro üçün 15 sorğu / gün.
            </p>
          </div>
        ) : (
          <div className="mt-3 space-y-2.5">
            <TextInput
              id="beta-promo-code"
              label="Promo kod"
              value={promo}
              onChange={(value) => setPromo(value.toUpperCase())}
              placeholder="Promo kod"
              hint="Promo kodunuz varsa daxil edin — Pro dərhal aktivləşir."
              mono
            />

            <PrimaryButton onClick={() => void handleRedeem()} busy={redeeming}>
              <KeyRound size={14} strokeWidth={2} />
              Aktivləşdir
            </PrimaryButton>

            {promoNote ? (
              promoNote.tone === 'success' ? (
                <SuccessNote message={promoNote.text} />
              ) : (
                <ErrorNote message={promoNote.text} />
              )
            ) : null}
          </div>
        )}
      </section>
    </div>
  );
}

export default TodayTab;
