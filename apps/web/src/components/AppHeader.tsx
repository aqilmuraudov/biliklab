import { ArrowLeft } from 'lucide-react';
import type { PortalDataSource } from '../lib/portalApi';
import { PATHS, navigate } from '../lib/router';
import { ThemeToggle } from './ThemeToggle';
import { TusiMascot } from './TusiMascot';

export interface AppHeaderProps {
  tagline?: string;
  compact?: boolean;
  source?: PortalDataSource | null;
  onBack?: () => void;
}

/** Tusi Gentle üst paneli: Tusi maskotu, qısa keçidlər və Açıq/Qaranlıq tema düyməsi. */
export function AppHeader({ tagline, onBack, compact = false }: AppHeaderProps) {
  return (
    <header
      className="sticky top-0 z-30 border-b border-line"
      style={{
        background: 'var(--bg-dock)',
        backdropFilter: 'blur(18px)',
        WebkitBackdropFilter: 'blur(18px)',
      }}
    >
      <div className="mx-auto flex max-w-shell items-center gap-3 px-5 py-3">
        {onBack ? (
          <button
            type="button"
            onClick={onBack}
            aria-label="Əsas səhifəyə qayıt"
            className="flex h-9 items-center gap-1.5 rounded-pill border border-line bg-surface px-3.5 text-[12.5px] font-semibold text-muted transition-colors hover:text-ink"
          >
            <ArrowLeft size={15} strokeWidth={2} />
            {!compact && 'Geri'}
          </button>
        ) : null}

        <button
          type="button"
          onClick={() => navigate(PATHS.landing)}
          className="flex items-center gap-2.5 text-left transition-opacity hover:opacity-90"
        >
          <span
            className="flex h-10 w-10 items-center justify-center rounded-2xl"
            style={{ backgroundColor: 'var(--brand-soft)' }}
            aria-hidden
          >
            <TusiMascot size={32} />
          </span>
          <div className="leading-tight">
            <p className="font-display text-[16px] font-extrabold text-ink">Tusi</p>
            {tagline && <p className="text-[11.5px] font-medium text-muted">{tagline}</p>}
          </div>
        </button>

        <nav aria-label="Əsas keçidlər" className="ml-auto flex items-center gap-1.5 sm:gap-2">
          {!compact && <button
            type="button"
            onClick={() => navigate(PATHS.student)}
            className="hidden h-9 items-center rounded-pill px-3.5 text-[13px] font-semibold text-muted transition-colors hover:bg-subtle hover:text-ink sm:inline-flex"
          >
            Şagird
          </button>}
          {!compact && <button
            type="button"
            onClick={() => navigate(PATHS.admin)}
            className="hidden h-9 items-center rounded-pill px-3.5 text-[13px] font-semibold text-muted transition-colors hover:bg-subtle hover:text-ink sm:inline-flex"
          >
            Admin Kitabxana
          </button>}
          <ThemeToggle />
        </nav>
      </div>
    </header>
  );
}

export default AppHeader;
