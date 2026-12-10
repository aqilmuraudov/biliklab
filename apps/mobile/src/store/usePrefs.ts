import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';
import { appStorage } from '../lib/storage';

/** Cihaz üzrə tətbiq ayarları (hesabdan asılı deyil). */
export interface PrefsState {
  /** Toxunuşda yüngül titrəmə. */
  haptics: boolean;
  /** Animasiyaları minimuma endir (sistem ayarı ilə birlikdə nəzərə alınır). */
  reduceMotion: boolean;
  setHaptics: (value: boolean) => void;
  setReduceMotion: (value: boolean) => void;
}

export const usePrefs = create<PrefsState>()(
  persist(
    (set) => ({
      haptics: true,
      reduceMotion: false,
      setHaptics: (haptics) => set({ haptics }),
      setReduceMotion: (reduceMotion) => set({ reduceMotion }),
    }),
    {
      name: 'biliklab.prefs.v1',
      version: 1,
      storage: createJSONStorage(() => appStorage),
    }
  )
);
