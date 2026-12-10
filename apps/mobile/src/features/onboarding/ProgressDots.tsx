import { View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, space } from '../../theme/tokens';

export interface ProgressDotsProps {
  total: number;
  /** 0-dan başlayan cari addım. */
  current: number;
}

/** Addım göstəricisi: cari addım uzadılmış narıncı pill, keçilənlər dolu nöqtə. */
export function ProgressDots({ total, current }: ProgressDotsProps) {
  const { p } = useTheme();

  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 1, max: total, now: current + 1 }}
      style={{ flexDirection: 'row', alignItems: 'center', gap: 6 }}
    >
      {Array.from({ length: total }).map((_, index) => {
        const done = index < current;
        const active = index === current;
        return (
          <View
            key={index}
            style={{
              width: active ? 24 : 8,
              height: 8,
              borderRadius: radius.pill,
              backgroundColor: active ? p.accent : done ? p.accentSoft : p.hairline,
            }}
          />
        );
      })}
    </View>
  );
}

export default ProgressDots;
