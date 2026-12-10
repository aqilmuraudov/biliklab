import { Moon, Sun } from 'lucide-react';
import { useThemeMode } from '../lib/theme';

/** Gündüz "İlıq Kağız" ↔ Gecə "Dərin Göy Slate" keçidi. */
export function ThemeToggle() {
  const { mode, toggle } = useThemeMode();
  const isDark = mode === 'dark';

  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={isDark ? 'Gündüz rejiminə keç' : 'Gecə rejiminə keç'}
      title={isDark ? 'Gündüz rejimi' : 'Gecə rejimi'}
      className="flex h-10 w-10 items-center justify-center rounded-pill border border-line bg-surface text-muted transition-colors hover:text-ink"
    >
      {isDark ? (
        <Sun size={17} strokeWidth={2} className="text-streak" />
      ) : (
        <Moon size={17} strokeWidth={2} />
      )}
    </button>
  );
}

export default ThemeToggle;
