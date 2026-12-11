import type { ReactNode } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { View } from 'react-native';
import Svg, { Ellipse } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { radius, space } from '../theme/tokens';
import { Txt } from './Txt';

export interface ChalkBoardProps {
  children: ReactNode;
  /** Lövhənin yuxarı solunda təbaşirlə yazılmış kiçik başlıq. */
  title?: string;
  style?: StyleProp<ViewStyle>;
  /** Daxili boşluq (default: space.md). */
  padding?: number;
}

/**
 * Təbaşir lövhəsi: taxta çərçivə, tünd yaşıl səth və yüngül təbaşir tozu.
 * Riyaziyyat alətləri üçün "canlı dəftər" fonu.
 */
export function ChalkBoard({ children, title, style, padding = space.md }: ChalkBoardProps) {
  const { p } = useTheme();

  return (
    <View
      style={[
        {
          backgroundColor: p.boardEdge,
          borderRadius: radius.lg,
          padding: 8,
        },
        style,
      ]}
    >
      <View
        style={{
          backgroundColor: p.board,
          borderRadius: radius.md,
          padding,
          overflow: 'hidden',
          gap: space.sm,
        }}
      >
        {/* Təbaşir tozu — yalnız dekorasiya, toxunuşa mane olmur */}
        <Svg
          pointerEvents="none"
          width="100%"
          height="100%"
          viewBox="0 0 300 400"
          preserveAspectRatio="none"
          style={{ position: 'absolute', left: 0, top: 0, right: 0, bottom: 0 }}
        >
          <Ellipse cx={58} cy={70} rx={52} ry={16} fill={p.chalk} opacity={0.035} />
          <Ellipse cx={238} cy={150} rx={40} ry={26} fill={p.chalk} opacity={0.03} />
          <Ellipse cx={140} cy={330} rx={70} ry={18} fill={p.chalk} opacity={0.025} />
        </Svg>

        {title ? (
          <Txt variant="caption" color={p.chalkDim}>
            {title}
          </Txt>
        ) : null}

        {children}
      </View>
    </View>
  );
}

/** Lövhədə təbaşir yazısı üçün standart mətn. */
export function ChalkText({
  children,
  variant = 'title2',
  dim = false,
  accent = false,
  align,
}: {
  children: ReactNode;
  variant?: 'display' | 'title1' | 'title2' | 'title3' | 'body' | 'callout' | 'footnote' | 'caption';
  dim?: boolean;
  accent?: boolean;
  align?: 'left' | 'center' | 'right';
}) {
  const { p } = useTheme();
  return (
    <Txt variant={variant} align={align} color={accent ? p.chalkAccent : dim ? p.chalkDim : p.chalk}>
      {children}
    </Txt>
  );
}
