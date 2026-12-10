import { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  ArrowLeft,
  CalendarDays,
  Clock,
  Flame,
  ListChecks,
  Loader2,
  Lock,
  Percent,
  Target,
} from 'lucide-react';
import type { ParentPortalReportDto } from '@biliklab/shared/types';
import type { ParentPortalSettingsInput } from '@biliklab/shared/schemas';
import { AppHeader } from '../components/AppHeader';
import { SettingsPanel } from '../components/SettingsPanel';
import { StatCard } from '../components/StatCard';
import { Toast } from '../components/Toast';
import type { ToastMessage, ToastTone } from '../components/Toast';
import { WeakTopicRadar } from '../components/WeakTopicRadar';
import {
  fetchParentPortal,
  updateParentPortalSettings,
  type PortalDataSource,
} from '../lib/portalApi';
import { navigate } from '../lib/router';

export interface PortalPageProps {
  token: string;
}

function initialsOf(fullName: string): string {
  return fullName
    .split(' ')
    .filter((part) => part.length > 0)
    .map((part) => part.charAt(0))
    .join('')
    .slice(0, 2)
    .toUpperCase();
}

function formatAzDate(iso: string | null): string {
  if (!iso) {
    return 'Məlumat yoxdur';
  }

  const [year, month, day] = iso.slice(0, 10).split('-');
  if (!year || !month || !day) {
    return iso;
  }

  return `${day}.${month}.${year}`;
}

/** Valideyn paneli: şagird kartı, həftəlik KPI-lar, zəif mövzu radarı və bildiriş ayarları. */
export function PortalPage({ token }: PortalPageProps) {
  const [report, setReport] = useState<ParentPortalReportDto | null>(null);
  const [source, setSource] = useState<PortalDataSource>('live');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [toast, setToast] = useState<ToastMessage | null>(null);

  useEffect(() => {
    let cancelled = false;

    setLoading(true);
    setError(null);

    fetchParentPortal(token)
      .then((result) => {
        if (cancelled) {
          return;
        }
        setReport(result.report);
        setSource(result.source);
      })
      .catch((reason: unknown) => {
        if (cancelled) {
          return;
        }
        setError(reason instanceof Error ? reason.message : 'Panel yüklənmədi.');
      })
      .finally(() => {
        if (!cancelled) {
          setLoading(false);
        }
      });

    return () => {
      cancelled = true;
    };
  }, [token]);

  useEffect(() => {
    if (!toast) {
      return;
    }

    const timer = window.setTimeout(() => setToast(null), 4600);
    return () => window.clearTimeout(timer);
  }, [toast]);

  const pushToast = useCallback((tone: ToastTone, text: string) => {
    setToast({ id: Date.now(), tone, text });
  }, []);

  const handleSave = async (input: ParentPortalSettingsInput) => {
    if (!report || saving) {
      return;
    }

    setSaving(true);

    try {
      if (source === 'demo') {
        setReport({
          ...report,
          reportFrequency: input.reportFrequency,
          notifyInactivityDays: input.notifyInactivityDays,
        });
        pushToast('success', 'Demo önizləmə: ayarlar yalnız bu sessiyada yeniləndi.');
        return;
      }

      const updated = await updateParentPortalSettings(token, input);
      setReport(updated.report);
      setSource(updated.source);
      pushToast('success', 'Bildiriş ayarları yadda saxlanıldı.');
    } catch (reason) {
      pushToast(
        'error',
        reason instanceof Error ? reason.message : 'Ayarları yadda saxlamaq mümkün olmadı.'
      );
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader
        tagline="Valideyn Portalı"
        source={loading ? null : source}
        onBack={() => navigate('/')}
      />

      <main className="mx-auto w-full max-w-shell flex-1 px-5 py-6 sm:py-8">
        {loading ? (
          <div className="bl-card flex min-h-[220px] items-center justify-center gap-2 p-6 text-[13px] text-muted">
            <Loader2 size={16} strokeWidth={2} className="animate-spin" />
            Hesabat yüklənir…
          </div>
        ) : error ? (
          <div className="bl-card p-6">
            <div className="flex items-center gap-2">
              <AlertCircle size={17} strokeWidth={2} className="text-danger" />
              <h1 className="font-display text-[17px] font-bold text-ink">Panel açılmadı</h1>
            </div>
            <p className="mt-2 text-[13px] leading-relaxed text-muted">{error}</p>
            <p className="mt-1 text-[12px] leading-relaxed text-muted">
              Linkin tam olduğunu yoxlayın və ya WhatsApp-dan gələn ən son mesajdaki linki yenidən açın.
            </p>
            <button
              type="button"
              onClick={() => navigate('/')}
              className="mt-4 flex min-h-[48px] items-center justify-center gap-2 rounded-control border border-line bg-subtle px-4 text-[13px] font-semibold text-ink"
            >
              <ArrowLeft size={15} strokeWidth={2} />
              Giriş səhifəsinə qayıt
            </button>
          </div>
        ) : report ? (
          <div className="space-y-4">
            <section className="bl-card overflow-hidden">
              <div className="flex flex-wrap items-start gap-4 border-b border-line p-5 sm:p-6">
                <div
                  className="flex h-14 w-14 shrink-0 items-center justify-center rounded-card text-[17px] font-bold"
                  style={{ backgroundColor: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
                  aria-hidden
                >
                  {initialsOf(report.studentName)}
                </div>

                <div className="min-w-0 flex-1">
                  <h1 className="font-display text-[21px] font-extrabold leading-tight text-ink sm:text-[24px]">
                    {report.studentName}
                  </h1>
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <span className="bl-pill bl-figure text-muted">ID: {report.studentUid}</span>
                    <span className="bl-pill text-muted">{report.grade}-ci sinif</span>
                    <span className="bl-pill text-muted">{report.examGroup}-ci qrup</span>
                    <span className="bl-pill text-muted">
                      <Target size={12} strokeWidth={2} className="text-brand" />
                      Hədəf: {report.targetScore} bal
                    </span>
                    <span className="bl-pill text-muted">
                      <Flame size={12} strokeWidth={2} className="text-streak" />
                      {report.streakDays} gün ardıcıllıq
                    </span>
                  </div>
                </div>

                <div className="flex flex-col items-start gap-1.5 sm:items-end">
                  {report.isVerified && report.isLocked ? (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-[11.5px] font-bold text-white"
                      style={{ backgroundColor: 'var(--status-success)' }}
                    >
                      <Lock size={12} strokeWidth={2.5} />
                      Təsdiqlənib və Kilidlənib
                    </span>
                  ) : (
                    <span
                      className="inline-flex items-center gap-1.5 rounded-pill px-3 py-1 text-[11.5px] font-bold text-white"
                      style={{ backgroundColor: 'var(--accent-streak)' }}
                    >
                      Təsdiq gözlənilir
                    </span>
                  )}

                  <p className="text-[12px] font-medium text-muted">
                    {report.parentName} · {report.parentPhoneMasked}
                  </p>
                </div>
              </div>

              <div className="grid gap-3 p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-4">
                <div className="rounded-control bg-subtle px-3.5 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Hədəf bal
                  </p>
                  <p className="bl-figure mt-1 text-[18px] font-semibold text-ink">
                    {report.targetScore}
                    <span className="ml-1 text-[11.5px] font-medium text-muted">bal</span>
                  </p>
                </div>

                <div className="rounded-control bg-subtle px-3.5 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Ardıcıllıq
                  </p>
                  <p className="bl-figure mt-1 text-[18px] font-semibold text-ink">
                    {report.streakDays}
                    <span className="ml-1 text-[11.5px] font-medium text-muted">
                      gün · rekord {report.longestStreak}
                    </span>
                  </p>
                </div>

                <div className="rounded-control bg-subtle px-3.5 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Toplam XP
                  </p>
                  <p className="bl-figure mt-1 text-[18px] font-semibold text-ink">
                    {report.totalXp}
                    <span className="ml-1 text-[11.5px] font-medium text-muted">XP</span>
                  </p>
                </div>

                <div className="rounded-control bg-subtle px-3.5 py-3">
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    Son aktivlik
                  </p>
                  <p className="bl-figure mt-1 text-[18px] font-semibold text-ink">
                    {formatAzDate(report.lastActiveDate)}
                  </p>
                </div>
              </div>
            </section>

            <section>
              <div className="mb-2 flex flex-wrap items-baseline gap-2">
                <h2 className="font-display text-[17px] font-bold text-ink">Həftəlik aktivlik</h2>
                <p className="text-[11.5px] text-muted">
                  Son 7 gün · {report.weeklyActivitySummary.lessonsCompleted} mikro-dərs tamamlanıb
                </p>
              </div>

              <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                <StatCard
                  label="Dərs vaxtı (dəq)"
                  value={String(report.weeklyActivitySummary.studyMinutes)}
                  unit="dəq"
                  hint={`Gündəlik hədəf 25 dəq · ${report.weeklyActivitySummary.lessonsCompleted} dərs`}
                  icon={Clock}
                  accent="var(--brand-primary)"
                />
                <StatCard
                  label="Həll edilən sual"
                  value={String(report.weeklyActivitySummary.questionsSolved)}
                  unit="sual"
                  hint={`${report.weeklyActivitySummary.correctAnswers} düzgün cavab`}
                  icon={ListChecks}
                  accent="var(--brand-primary)"
                />
                <StatCard
                  label="Dəqiqlik (%)"
                  value={String(report.weeklyActivitySummary.accuracyPct)}
                  unit="%"
                  hint="Hədəf: 70%-dən yuxarı"
                  icon={Percent}
                  accent="var(--status-success)"
                />
                <StatCard
                  label="Aktiv günlər (son 7 gün)"
                  value={String(report.weeklyActivitySummary.daysActive)}
                  unit="/ 7 gün"
                  hint={`${report.weeklyActivitySummary.xpEarned} XP qazanılıb`}
                  icon={Activity}
                  accent="var(--accent-streak)"
                />
              </div>
            </section>

            <WeakTopicRadar items={report.weakTopics} />

            <SettingsPanel report={report} saving={saving} onSave={handleSave} />

            <div className="flex flex-wrap items-center gap-2 text-[11.5px] text-muted">
              <CalendarDays size={13} strokeWidth={2} />
              {source === 'demo'
                ? 'Demo önizləmə: rəqəmlər nümunə xarakterlidir, API sorğusu göndərilməyib.'
                : 'Məlumatlar real vaxt rejimində yenilənir.'}
            </div>
          </div>
        ) : null}
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-shell flex-col gap-1 px-5 py-4 text-[11.5px] text-muted sm:flex-row sm:items-center sm:justify-between">
          <p>BilikLab · Ayda 5 AZN · DİM Buraxılış hazırlığı</p>
          <p>Hesabatlar WhatsApp ilə göndərilir · Ayarlar yalnız valideyn üçündür</p>
        </div>
      </footer>

      <Toast toast={toast} onDismiss={() => setToast(null)} />
    </div>
  );
}

export default PortalPage;
