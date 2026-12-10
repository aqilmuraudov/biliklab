import { useEffect, useState } from 'react';
import { AccessibilityInfo, Easing } from 'react-native';
import { usePrefs } from '../store/usePrefs';

/**
 * Hərəkət sistemi — bütün animasiyalar eyni yumşaq ritmdə.
 * Qayda: heç nə sıçramır, heç nə 450 ms-dən uzun çəkmir (fon döngüləri istisna).
 */
export const motion = {
  /** Ekrana daxil olma, kartlar. */
  enter: { duration: 380, easing: Easing.bezier(0.22, 1, 0.36, 1) },
  /** Kiçik vəziyyət dəyişiklikləri (seçim, rəng). */
  quick: { duration: 180, easing: Easing.out(Easing.quad) },
  /** Yay — toxunuş geri cavabı, tab göstəricisi. */
  spring: { damping: 18, stiffness: 200, mass: 0.8 },
  /** Siyahıda elementlər arası gecikmə. */
  stagger: 45,
  /** Fon döngüsü (nəfəs alma, buludlar) — çox yavaş və sakit. */
  breathe: { duration: 2200, easing: Easing.inOut(Easing.sin) },
} as const;

/** İstifadəçi (Ayarlar) və ya sistem animasiyanı azaltmağı istəyirsə true. */
export function useReducedMotion(): boolean {
  const pref = usePrefs((s) => s.reduceMotion);
  const [system, setSystem] = useState(false);

  useEffect(() => {
    let active = true;
    void AccessibilityInfo.isReduceMotionEnabled()
      .then((value) => {
        if (active) setSystem(value);
      })
      .catch(() => undefined);
    const sub = AccessibilityInfo.addEventListener('reduceMotionChanged', setSystem);
    return () => {
      active = false;
      sub.remove();
    };
  }, []);

  return pref || system;
}
