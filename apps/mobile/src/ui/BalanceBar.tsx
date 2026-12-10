import { View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { radius } from '../theme/tokens';

export interface BalanceBarProps {
  /** Bu günkü dəqiqə. */
  value: number;
  /** Tövsiyə olunan aralıq (yaşıl zona). */
  min: number;
  max: number;
  /** Bu dəyərdən sonra qırmızı zona bitir (default = 1.5 × max). */
  ceiling?: number;
}

/**
 * Oxuma balansı zolağı: boz (az) → yaşıl (balans) → qırmızı (həddən artıq) + cari mövqe nişanı.
 * Şagirdə "nə qədər oxumaq kifayətdir" hissini verən əsas vizual element.
 */
export function BalanceBar({ value, min, max, ceiling }: BalanceBarProps) {
  const { p } = useTheme();
  const top = ceiling ?? Math.round(max * 1.5);
  const clamp = (n: number) => Math.max(0, Math.min(1, n / top));

  const minPct = clamp(min) * 100;
  const maxPct = clamp(max) * 100;
  const pos = clamp(value) * 100;

  const markerColor = value > max ? p.negative : value >= min ? p.positive : p.textTertiary;

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: top, now: Math.min(value, top) }}
      style={{ height: 20, justifyContent: 'center' }}
    >
      <View style={{ flexDirection: 'row', height: 8, gap: 3 }}>
        <View style={{ width: `${minPct}%`, backgroundColor: p.hairline, borderRadius: radius.pill }} />
        <View style={{ width: `${maxPct - minPct}%`, backgroundColor: p.positive, borderRadius: radius.pill }} />
        <View style={{ flex: 1, backgroundColor: p.negative, borderRadius: radius.pill }} />
      </View>
      <View
        style={{
          position: 'absolute',
          left: `${pos}%`,
          marginLeft: -10,
          width: 20,
          height: 20,
          borderRadius: radius.pill,
          backgroundColor: p.surface,
          borderWidth: 4,
          borderColor: markerColor,
        }}
      />
    </View>
  );
}
