import { createContext, useCallback, useContext, useEffect, useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { useColorScheme } from 'react-native';
import { appStorage } from '../lib/storage';
import { palettes, subjectColors } from './tokens';
import type { Palette, ThemeMode } from './tokens';
import type { SubjectId } from '@biliklab/shared';

export type { ThemeMode } from './tokens';

const THEME_STORAGE_KEY = 'biliklab.theme.v2';

/** İstifadəçi seçimi: sistemə uy, həmişə açıq, həmişə qaranlıq. */
export type ThemePreference = 'system' | ThemeMode;

export interface ThemeContextValue {
  mode: ThemeMode;
  preference: ThemePreference;
  setPreference: (preference: ThemePreference) => void;
  isDark: boolean;
  /** Yeni palitra — bütün yeni kod bunu istifadə edir. */
  p: Palette;
  /** Fənn vurğu rəngi cari rejimə görə. */
  subjectColor: (id: SubjectId) => string;
  toggleTheme: () => void;
  setMode: (mode: ThemeMode) => void;
}

const ThemeContext = createContext<ThemeContextValue | null>(null);

export function ThemeProvider({ children }: { children: ReactNode }) {
  const system = useColorScheme();
  const [override, setOverride] = useState<ThemeMode | null>(null);

  useEffect(() => {
    let active = true;
    void appStorage.getItem(THEME_STORAGE_KEY).then((saved) => {
      if (active && (saved === 'light' || saved === 'dark')) setOverride(saved);
      // 'system' və ya boş → override yoxdur
    });
    return () => {
      active = false;
    };
  }, []);

  const mode: ThemeMode = override ?? (system === 'dark' ? 'dark' : 'light');

  const setMode = useCallback((next: ThemeMode) => {
    setOverride(next);
    void appStorage.setItem(THEME_STORAGE_KEY, next);
  }, []);

  const setPreference = useCallback((next: ThemePreference) => {
    if (next === 'system') {
      setOverride(null);
      void appStorage.setItem(THEME_STORAGE_KEY, 'system');
      return;
    }
    setOverride(next);
    void appStorage.setItem(THEME_STORAGE_KEY, next);
  }, []);

  const toggleTheme = useCallback(() => {
    setMode(mode === 'light' ? 'dark' : 'light');
  }, [mode, setMode]);

  const value = useMemo<ThemeContextValue>(() => {
    const p = palettes[mode];
    return {
      mode,
      preference: override ?? 'system',
      setPreference,
      isDark: mode === 'dark',
      p,
      subjectColor: (id) => subjectColors[id][mode],
      toggleTheme,
      setMode,
    };
  }, [mode, override, setPreference, toggleTheme, setMode]);

  return <ThemeContext.Provider value={value}>{children}</ThemeContext.Provider>;
}

export function useTheme(): ThemeContextValue {
  const context = useContext(ThemeContext);
  if (!context) {
    throw new Error('useTheme yalnız BilikLab ThemeProvider daxilində çağırıla bilər.');
  }
  return context;
}
