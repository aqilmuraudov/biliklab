import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { radius, space } from '../theme/tokens';
import { Txt } from './Txt';

export interface ButtonProps {
  label: string;
  onPress: () => void;
  /** primary = narıncı (ekranda 1 dənə). positive = yaşıl təsdiq. secondary = boz. ghost = yalnız mətn. */
  variant?: 'primary' | 'positive' | 'secondary' | 'ghost';
  size?: 'lg' | 'md';
  icon?: ReactNode;
  /** İkonun yeri: "Növbəti →" üçün right. */
  iconPosition?: 'left' | 'right';
  disabled?: boolean;
  loading?: boolean;
  fullWidth?: boolean;
  style?: StyleProp<ViewStyle>;
}

export function Button({
  label,
  onPress,
  variant = 'primary',
  size = 'lg',
  icon,
  iconPosition = 'left',
  disabled = false,
  loading = false,
  fullWidth = true,
  style,
}: ButtonProps) {
  const { p } = useTheme();

  const palette = {
    primary: { bg: p.accent, pressed: p.accentPressed, fg: 'onAccent' as const },
    positive: { bg: p.positive, pressed: p.positive, fg: 'onAccent' as const },
    secondary: { bg: p.control, pressed: p.controlPressed, fg: 'primary' as const },
    ghost: { bg: 'transparent', pressed: p.card, fg: 'accent' as const },
  }[variant];

  const inactive = disabled || loading;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={label}
      accessibilityState={{ disabled: inactive, busy: loading }}
      disabled={inactive}
      onPress={onPress}
      style={({ pressed }) => [
        {
          minHeight: size === 'lg' ? 56 : 44,
          paddingHorizontal: size === 'lg' ? space.xl : space.md,
          paddingVertical: space.xs,
          borderRadius: radius.pill,
          backgroundColor: pressed ? palette.pressed : palette.bg,
          alignSelf: fullWidth ? 'stretch' : 'flex-start',
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.4 : 1,
          transform: [{ scale: pressed ? 0.98 : 1 }],
        },
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={variant === 'primary' || variant === 'positive' ? p.textOnAccent : p.accent} />
      ) : (
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, maxWidth: '100%' }}>
          {iconPosition === 'left' ? icon : null}
          <Txt variant="callout" tone={palette.fg} align="center" style={{ flexShrink: 1 }}>
            {label}
          </Txt>
          {iconPosition === 'right' ? icon : null}
        </View>
      )}
    </Pressable>
  );
}
