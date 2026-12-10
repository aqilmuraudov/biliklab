import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { radius, space } from '../theme/tokens';

export interface CardProps {
  children: ReactNode;
  /** `filled` (default) — boz, kölgəsiz. `surface` — ağ, incə xətli (boz fon üzərində). `accent` / `positive` — vurğulu kart. */
  tone?: 'filled' | 'surface' | 'accent' | 'positive';
  padding?: keyof typeof space | 0;
  onPress?: () => void;
  accessibilityLabel?: string;
  style?: StyleProp<ViewStyle>;
}

export function Card({
  children,
  tone = 'filled',
  padding = 'md',
  onPress,
  accessibilityLabel,
  style,
}: CardProps) {
  const { p } = useTheme();

  const bg = {
    filled: p.card,
    surface: p.surface,
    accent: p.accent,
    positive: p.positive,
  }[tone];

  const base: ViewStyle = {
    backgroundColor: bg,
    borderRadius: radius.lg,
    padding: padding === 0 ? 0 : space[padding],
    borderWidth: tone === 'surface' ? 1 : 0,
    borderColor: p.hairline,
  };

  if (!onPress) {
    return <View style={[base, style]}>{children}</View>;
  }

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      style={({ pressed }) => [
        base,
        pressed && tone === 'filled' ? { backgroundColor: p.cardPressed } : null,
        pressed && tone !== 'filled' ? { opacity: 0.88 } : null,
        style,
      ]}
    >
      {children}
    </Pressable>
  );
}
