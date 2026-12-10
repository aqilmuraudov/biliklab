import { useState } from 'react';
import type { FormEvent } from 'react';
import {
  ArrowRight,
  BookOpen,
  GraduationCap,
  Layers,
  Lock,
  ShieldCheck,
  Sparkles,
  Wallet,
} from 'lucide-react';
import { SUBSCRIPTION_PRICE_QEPIK } from '@biliklab/shared';
import { AppHeader } from '../components/AppHeader';
import { TusiMascot } from '../components/TusiMascot';
import { DEMO_PORTAL_TOKEN, DEMO_STUDENT_UID } from '../lib/demoPortal';
import { PATHS, navigate, pathForPortal } from '../lib/router';

const PILLARS = [
  {
    icon: Wallet,
    title: `${SUBSCRIPTION_PRICE_QEPIK / 100} AZN / ay`,
    body: 'Repetitor keyfiyyətində DİM Buraxılış hazırlığı — gizli ödənişsiz, vahid aylıq abunəlik.',
    tintBg: 'var(--brand-soft)',
    tintColor: 'var(--brand-primary)',
  },
  {
    icon: Layers,
    title: 'Adaptiv Diaqnostika',
    body: '5–8-ci sinif baza boşluqlarını avtomatik aşkarlayır və fərdi tədris yolu qurur.',
    tintBg: 'var(--accent-indigo-soft)',
    tintColor: 'var(--accent-indigo)',
  },
  {
    icon: ShieldCheck,
    title: '100% Təsdiqlənmiş DİM Bazası',
    body: 'Tusi AI cavablarını rəsmi təsdiqlənmiş DİM kitabxanasına əsaslanıb verir.',
    tintBg: 'rgba(17, 163, 151, 0.12)',
    tintColor: '#11A397',
  },
];

const PORTALS = [
  {
    icon: GraduationCap,
    tag: 'Şagird',
    title: 'Şagird Kabineti',
    body: 'Gündəlik plan, 3 fənn üzrə qısa dərslər, DİM sınaqları və fərdi Tusi AI repetitoru.',
    cta: 'Kabinetə daxil ol',
    primary: true,
    path: PATHS.student,
    tintBg: 'var(--brand-soft)',
    tintColor: 'var(--brand-primary)',
  },
  {
    icon: ShieldCheck,
    tag: 'Valideyn',
    title: 'Valideyn Portalı',
    body: 'Həftəlik irəliləyiş, zəif mövzular və kilidli bildiriş ayarları — şəffaf izləmə.',
    cta: 'Nümunə panelə bax',
    primary: false,
    path: pathForPortal(DEMO_PORTAL_TOKEN),
    tintBg: 'rgba(17, 163, 151, 0.12)',
    tintColor: '#11A397',
  },
  {
    icon: BookOpen,
    tag: 'İdarəetmə',
    title: 'Admin Bilik Kitabxanası',
    body: 'DİM dərslikləri, test blankları və OCR mətnlərinin yüklənməsi və təsdiqlənməsi.',
    cta: 'Admin panelə keç',
    primary: false,
    path: PATHS.admin,
    tintBg: 'var(--accent-indigo-soft)',
    tintColor: 'var(--accent-indigo)',
  },
];

/** Tusi əsas səhifəsi — mobil Tusi Gentle dizayn sistemi ilə vahid üslub. */
export function LandingPage() {
  const [code, setCode] = useState('');
  const [error, setError] = useState<string | null>(null);

  const openPortal = (rawValue: string) => {
    const value = rawValue.trim();

    if (value.length === 0) {
      setError('Valideyn linkinizdəki kodu daxil edin.');
      return;
    }

    if (/^bl-\d{5}$/i.test(value)) {
      setError(null);
      navigate(pathForPortal(DEMO_PORTAL_TOKEN));
      return;
    }

    if (value.length < 8) {
      setError('Kod ən azı 8 simvol olmalıdır.');
      return;
    }

    setError(null);
    navigate(pathForPortal(value));
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    openPortal(code);
  };

  return (
    <div className="flex min-h-screen flex-col">
      <AppHeader tagline="DİM İmtahan Hazırlığı" />

      <main className="mx-auto w-full max-w-shell flex-1 px-5 py-8 sm:py-12">
        {/* Tusi Sky Hero */}
        <section className="mx-auto max-w-3xl text-center">
          <div className="mx-auto mb-4 flex justify-center">
            <TusiMascot size={108} />
          </div>

          <span className="bl-pill text-muted">
            <Sparkles size={13} strokeWidth={2.2} className="text-brand" />
            9–11-ci siniflər · DİM 2027
          </span>

          <h1 className="mt-5 font-display text-[32px] font-extrabold leading-[1.12] tracking-tight text-ink sm:text-[48px]">
            DİM hazırlığını sakit, sistemli və əlçatan edirik.
          </h1>

          <p className="mx-auto mt-4 max-w-[54ch] text-[15.5px] leading-relaxed text-muted sm:text-[16.5px]">
            Riyaziyyat, Azərbaycan dili və İngilis dili üzrə 6 dəqiqəlik mikro-dərslər,
            rəsmi DİM bazasına əsaslanan Tusi AI repetitoru və valideynlər üçün şəffaf izləmə paneli.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => navigate(PATHS.student)}
              className="bl-btn-gradient inline-flex min-h-[52px] items-center gap-2.5 px-8 text-[15px]"
            >
              Hazırlığa başla
              <ArrowRight size={17} strokeWidth={2.4} />
            </button>

            <button
              type="button"
              onClick={() => navigate(pathForPortal(DEMO_PORTAL_TOKEN))}
              className="inline-flex min-h-[52px] items-center gap-2 rounded-pill border border-line bg-surface px-6 text-[14.5px] font-semibold text-ink transition-colors hover:bg-subtle"
            >
              Valideyn panelinə bax
            </button>
          </div>
        </section>

        {/* 3 Role Portals */}
        <section aria-label="Bölmələr" className="mt-12 grid gap-4 sm:grid-cols-3">
          {PORTALS.map((portal) => (
            <article key={portal.title} className="bl-card flex flex-col p-6">
              <div className="flex items-center gap-3.5">
                <span
                  className="flex h-11 w-11 shrink-0 items-center justify-center rounded-2xl"
                  style={{
                    backgroundColor: portal.tintBg,
                    color: portal.tintColor,
                  }}
                >
                  <portal.icon size={20} strokeWidth={2.1} />
                </span>
                <div>
                  <p className="text-[11.5px] font-semibold text-muted">{portal.tag}</p>
                  <h2 className="font-display text-[16px] font-bold text-ink">{portal.title}</h2>
                </div>
              </div>

              <p className="mt-3.5 flex-1 text-[13.5px] leading-relaxed text-muted">{portal.body}</p>

              <button
                type="button"
                onClick={() => navigate(portal.path)}
                className={
                  portal.primary
                    ? 'bl-btn-gradient mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 px-4 text-[13.5px]'
                    : 'mt-5 inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-pill border border-line bg-subtle px-4 text-[13.5px] font-semibold text-ink transition-colors hover:opacity-85'
                }
              >
                {portal.cta}
                <ArrowRight size={14} strokeWidth={2.2} />
              </button>
            </article>
          ))}
        </section>

        {/* Parent Portal Code Lookup */}
        <section className="bl-card mt-8 grid gap-6 p-6 sm:grid-cols-[1.1fr_0.9fr] sm:items-center sm:p-8">
          <div>
            <div className="inline-flex items-center gap-1.5 text-[12.5px] font-semibold text-brand">
              <Lock size={13} strokeWidth={2.2} />
              Şəxsi Valideyn Linki
            </div>
            <h2 className="mt-2 font-display text-[21px] font-bold text-ink">
              Övladınızın nəticəsini bir kodla izləyin
            </h2>
            <p className="mt-2 text-[14px] leading-relaxed text-muted">
              Hesabatda gələn şagird kodunu ({DEMO_STUDENT_UID}) və ya portal tokenini
              daxil edib həftəlik irəliləyişi dərhal görün.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-3" noValidate>
            <input
              type="text"
              value={code}
              onChange={(event) => {
                setCode(event.target.value);
                if (error) setError(null);
              }}
              placeholder={`Məsələn: ${DEMO_STUDENT_UID}`}
              className="bl-figure min-h-[48px] w-full rounded-2xl border border-line bg-subtle px-4 text-[14px] text-ink placeholder:text-muted focus:border-brand focus:outline-none"
            />
            {error ? <p className="text-[12px] text-danger">{error}</p> : null}
            <button
              type="submit"
              className="bl-btn-gradient inline-flex min-h-[46px] w-full items-center justify-center gap-2 px-5 text-[14px]"
            >
              Valideyn panelini aç
              <ArrowRight size={15} strokeWidth={2.2} />
            </button>
          </form>
        </section>

        {/* 3 Value Pillars */}
        <section className="mt-8 grid gap-4 sm:grid-cols-3">
          {PILLARS.map((pillar) => (
            <div key={pillar.title} className="bl-card p-6">
              <span
                className="inline-flex h-10 w-10 items-center justify-center rounded-2xl"
                style={{ backgroundColor: pillar.tintBg, color: pillar.tintColor }}
              >
                <pillar.icon size={19} strokeWidth={2.1} />
              </span>
              <h3 className="mt-3.5 font-display text-[15.5px] font-bold text-ink">{pillar.title}</h3>
              <p className="mt-1.5 text-[13px] leading-relaxed text-muted">{pillar.body}</p>
            </div>
          ))}
        </section>
      </main>

      <footer className="border-t border-line">
        <div className="mx-auto flex max-w-shell flex-wrap items-center justify-between gap-2 px-5 py-4 text-[12.5px] text-muted">
          <p>© {new Date().getFullYear()} Tusi · DİM İmtahan Hazırlığı</p>
          <p>Azərbaycan dili · Riyaziyyat · İngilis dili</p>
        </div>
      </footer>
    </div>
  );
}

export default LandingPage;
