import type { ReactNode } from 'react';
import type { StyleProp, TextStyle } from 'react-native';
import { Text } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { type as typeScale } from '../theme/tokens';
import type { TypeVariant } from '../theme/tokens';

export type TxtTone =
  | 'primary'
  | 'secondary'
  | 'tertiary'
  | 'accent'
  | 'positive'
  | 'negative'
  | 'onAccent';

export interface TxtProps {
  children: ReactNode;
  variant?: TypeVariant;
  tone?: TxtTone;
  /** Tone əvəzinə xüsusi rəng (məs. fənn rəngi). */
  color?: string;
  align?: 'left' | 'center' | 'right';
  numberOfLines?: number;
  /** Rəqəmlərin titrəməməsi üçün tabular-nums. */
  tabular?: boolean;
  style?: StyleProp<TextStyle>;
  accessibilityRole?: 'header' | 'text';
}

/** Tətbiqdə yeganə mətn komponenti. Font ölçüsü yalnız `variant` ilə seçilir. */
export function Txt({
  children,
  variant = 'body',
  tone = 'primary',
  color,
  align,
  numberOfLines,
  tabular,
  style,
  accessibilityRole,
}: TxtProps) {
  const { p } = useTheme();
  const toneColor: Record<TxtTone, string> = {
    primary: p.text,
    secondary: p.textSecondary,
    tertiary: p.textTertiary,
    accent: p.accent,
    positive: p.positive,
    negative: p.negative,
    onAccent: p.textOnAccent,
  };

  return (
    <Text
      accessibilityRole={accessibilityRole}
      numberOfLines={numberOfLines}
      style={[
        typeScale[variant],
        { color: color ?? toneColor[tone] },
        align ? { textAlign: align } : null,
        tabular ? { fontVariant: ['tabular-nums'] } : null,
        style,
      ]}
    >
      {children}
    </Text>
  );
}
