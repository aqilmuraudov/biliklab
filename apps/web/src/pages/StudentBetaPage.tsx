import { useCallback, useEffect, useState } from 'react';
import { AlertCircle, BookOpen, BrainCircuit, CalendarCheck, FileCheck2, LogOut, RefreshCw } from 'lucide-react';
import type { AuthResponse, BillingStatusDto, UserProfile } from '@biliklab/shared';
import { AppHeader } from '../components/AppHeader';
import { AiTutorTab } from '../components/beta/AiTutorTab';
import { BetaAuthGate } from '../components/beta/BetaAuthGate';
import { ExamsTab } from '../components/beta/ExamsTab';
import { GhostButton, LoadingRow } from '../components/beta/BetaUi';
import { LearnTab } from '../components/beta/LearnTab';
import { TodayTab } from '../components/beta/TodayTab';
import { ApiClientError, apiClient, readStoredToken, storeToken } from '../lib/apiClient';
import { navigate, PATHS } from '../lib/router';

type TabKey = 'today' | 'learn' | 'exams' | 'ai';

const TABS: Array<{ key: TabKey; label: string; icon: typeof BookOpen }> = [
  { key: 'today', label: 'Bu gün', icon: CalendarCheck },
  { key: 'learn', label: 'Öyrən', icon: BookOpen },
  { key: 'exams', label: 'Sınaq', icon: FileCheck2 },
  { key: 'ai', label: 'AI Müəllim', icon: BrainCircuit },
];

/** `/app` — Şagird Web Beta: giriş qapısı + 4 canlı tab. */
export function StudentBetaPage() {
  const [token, setToken] = useState<string | null>(() => readStoredToken('student'));
  const [user, setUser] = useState<UserProfile | null>(null);
  const [billing, setBilling] = useState<BillingStatusDto | null>(null);
  const [sessionLoading, setSessionLoading] = useState<boolean>(Boolean(token));
  const [sessionError, setSessionError] = useState<string | null>(null);
  const [tab, setTab] = useState<TabKey>('today');

  const loadSession = useCallback(async (activeToken: string) => {
    setSessionLoading(true);
    setSessionError(null);

    try {
      const profile = await apiClient.auth.me(activeToken);
      setUser(profile);
      setBilling(await apiClient.billing.status(activeToken).catch(() => null));
    } catch (reason) {
      if (reason instanceof ApiClientError && reason.status === 401) {
        storeToken('student', null);
        setToken(null);
        setUser(null);
        setBilling(null);
      } else {
        setSessionError(
          reason instanceof ApiClientError ? reason.message : 'Sessiya məlumatları yüklənmədi.'
        );
      }
    } finally {
      setSessionLoading(false);
    }
  }, []);

  useEffect(() => {
    if (!token) {
      setSessionLoading(false);
      return;
    }

    void loadSession(token);
  }, [loadSession, token]);

  const handleAuthenticated = (result: AuthResponse) => {
    storeToken('student', result.tokens.accessToken);
    setToken(result.tokens.accessToken);
    setUser(result.user);
    setTab('today');
    void loadSession(result.tokens.accessToken);
  };

  const handleLogout = () => {
    storeToken('student', null);
    setToken(null);
    setUser(null);
    setBilling(null);
    setSessionError(null);
    setTab('today');
  };

  const handleBillingChange = (next: BillingStatusDto) => {
    setBilling(next);
    setUser((current) => (current ? { ...current, isPro: next.isPro } : current));
  };

  if (!token) {
    return (
      <div className="flex min-h-screen flex-col">
        <AppHeader tagline="Şagird Kabineti" onBack={() => navigate(PATHS.landing)} />
        <main className="mx-auto w-full max-w-shell flex-1 px-5 py-10 sm:py-14">
          <BetaAuthGate onAuthenticated={handleAuthenticated} />
        </main>
      </div>
    );
  }

  if (sessionLoading && !user) {
    return (
      <div className="flex min-h-screen flex-col">
        <AppHeader tagline="Şagird Kabineti" onBack={() => navigate(PATHS.landing)} />
        <main className="mx-auto w-full max-w-shell flex-1 px-5 py-8">
          <div className="bl-card p-6">
            <LoadingRow label="Kabinet açılır…" />
          </div>
        </main>
      </div>
    );
  }

  if (!user) {
    return (
      <div className="flex min-h-screen flex-col">
        <AppHeader tagline="Şagird Kabineti" onBack={() => navigate(PATHS.landing)} />
        <main className="mx-auto w-full max-w-shell flex-1 px-5 py-8">
          <div className="bl-card p-6">
            <div className="flex items-center gap-2">
              <AlertCircle size={17} strokeWidth={2} className="text-danger" />
              <h1 className="font-display text-[17px] font-bold text-ink">Sessiya açılmadı</h1>
            </div>
            <p className="mt-2 text-[12.5px] leading-snug text-muted">
              {sessionError ?? 'Token etibarsızdır. Yenidən daxil olun.'}
            </p>
            <div className="mt-4 flex flex-wrap gap-2">
              <GhostButton onClick={handleLogout}>
                <LogOut size={14} strokeWidth={2} />
                Girişə qayıt
              </GhostButton>
              <GhostButton onClick={() => void loadSession(token)}>
                <RefreshCw size={14} strokeWidth={2} />
                Yenidən yoxla
              </GhostButton>
            </div>
          </div>
        </main>
      </div>
    );
  }

  const isPro = billing?.isPro ?? user.isPro;

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader tagline="Şagird Kabineti" onBack={() => navigate(PATHS.landing)} />

      <main className="mx-auto w-full max-w-shell flex-1 px-5 py-5 sm:py-7">
        <section className="bl-card flex flex-wrap items-center gap-3 px-4 py-3">
          <span
            className="flex h-10 w-10 items-center justify-center rounded-pill text-[13px] font-bold"
            style={{ backgroundColor: 'var(--brand-soft)', color: 'var(--brand-primary)' }}
            aria-hidden
          >
            {user.fullName
              .split(' ')
              .filter((part) => part.length > 0)
              .map((part) => part.charAt(0))
              .join('')
              .slice(0, 2)
              .toUpperCase()}
          </span>

          <div className="min-w-0 flex-1">
            <p className="truncate text-[14px] font-bold text-ink">{user.fullName}</p>
            <p className="mt-0.5 truncate text-[11.5px] text-muted">
              {user.grade}-ci sinif · {user.examGroup} qrup · Hədəf {user.targetScore} bal
            </p>
          </div>

          <span className="bl-pill bl-figure text-muted">ID: {user.studentUid}</span>
          <span className="bl-pill" style={{ color: isPro ? 'var(--status-success)' : 'var(--text-secondary)' }}>
            {isPro ? 'Pro üzv' : 'Pulsuz plan'}
          </span>

          <button
            type="button"
            onClick={handleLogout}
            className="flex h-10 items-center gap-1.5 rounded-pill border border-line bg-surface px-3 text-[12px] font-semibold text-muted transition-colors hover:text-ink"
          >
            <LogOut size={14} strokeWidth={2} />
            Çıxış
          </button>
        </section>

        {sessionError ? (
          <p className="mt-3 rounded-control border border-line bg-subtle px-3 py-2 text-[11.5px] text-muted">
            {sessionError}
          </p>
        ) : null}

        <nav
          className="bl-dock mt-5 flex gap-1.5 overflow-x-auto rounded-pill p-1.5"
          aria-label="Əsas bölmələr"
        >
          {TABS.map((item) => {
            const active = tab === item.key;

            return (
              <button
                key={item.key}
                type="button"
                onClick={() => setTab(item.key)}
                aria-pressed={active}
                className={`flex min-h-[42px] flex-1 shrink-0 items-center justify-center gap-2 rounded-pill px-4 text-[13px] font-semibold transition-all ${
                  active ? 'text-brand' : 'text-muted hover:text-ink'
                }`}
                style={active ? { backgroundColor: 'var(--brand-soft)' } : undefined}
              >
                <item.icon size={15} strokeWidth={active ? 2.2 : 1.8} />
                {item.label}
              </button>
            );
          })}
        </nav>

        <div className="mt-5">
          {tab === 'today' ? (
            <TodayTab token={token} user={user} billing={billing} onBillingChange={handleBillingChange} />
          ) : null}
          {tab === 'learn' ? <LearnTab token={token} /> : null}
          {tab === 'exams' ? <ExamsTab token={token} isPro={isPro} /> : null}
          {tab === 'ai' ? <AiTutorTab token={token} isPro={isPro} /> : null}
        </div>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-shell items-center justify-between px-5 py-4 text-[12px] text-muted">
          <p>© {new Date().getFullYear()} BilikLab</p>
          <p>DİM 2026 Hazırlıq Platforması</p>
        </div>
      </footer>
    </div>
  );
}

export default StudentBetaPage;
