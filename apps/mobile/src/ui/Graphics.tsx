import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Animated, Easing, Pressable, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';
import type { LucideIcon } from 'lucide-react-native';
import { ChevronRight } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { radius, space, withAlpha } from '../theme/tokens';
import { useReducedMotion } from './motion';
import { Txt } from './Txt';

const AnimatedCircle = Animated.createAnimatedComponent(Circle);
const AnimatedPath = Animated.createAnimatedComponent(Path);

/** 0 → dəyər yumşaq dolma (azaldılmış hərəkətdə dərhal). */
function useFill(target: number) {
  const reduce = useReducedMotion();
  const value = useRef(new Animated.Value(reduce ? target : 0)).current;
  useEffect(() => {
    if (reduce) {
      value.setValue(target);
      return;
    }
    Animated.timing(value, {
      toValue: target,
      duration: 900,
      easing: Easing.bezier(0.22, 1, 0.36, 1),
      useNativeDriver: false,
    }).start();
  }, [reduce, target, value]);
  return value;
}

/**
 * Dairəvi irəliləyiş qrafiki. `value` null olduqda hələ məlumat yoxdur —
 * "0%" əvəzinə qırıq xətli boş halqa çəkilir.
 */
export function Ring({
  value,
  size = 72,
  stroke = 8,
  color,
  children,
}: {
  value: number | null;
  size?: number;
  stroke?: number;
  color?: string;
  children?: ReactNode;
}) {
  const { p } = useTheme();
  const r = (size - stroke) / 2;
  const c = 2 * Math.PI * r;
  const pct = value === null ? 0 : Math.max(0, Math.min(100, value));
  const fill = useFill(pct);
  const offset = fill.interpolate({ inputRange: [0, 100], outputRange: [c, 0] });
  const tint = color ?? p.accent;

  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle
          cx={size / 2}
          cy={size / 2}
          r={r}
          stroke={value === null ? p.hairline : withAlpha(tint, 0.18)}
          strokeWidth={stroke}
          strokeLinecap="round"
          fill="none"
        />
        {value !== null && pct > 0 ? (
          <AnimatedCircle
            cx={size / 2}
            cy={size / 2}
            r={r}
            stroke={tint}
            strokeWidth={stroke}
            strokeDasharray={`${c} ${c}`}
            strokeDashoffset={offset}
            strokeLinecap="round"
            fill="none"
          />
        ) : null}
      </Svg>
      {children}
    </View>
  );
}

/**
 * Yarımdairəvi göstərici (proqnoz bal). `marker` — hədəf nöqtəsi (0–1).
 */
export function HalfGauge({
  value,
  max,
  marker,
  width = 220,
  stroke = 14,
  color,
}: {
  value: number;
  max: number;
  marker?: number;
  width?: number;
  stroke?: number;
  color?: string;
}) {
  const { p } = useTheme();
  const r = (width - stroke) / 2;
  const h = r + stroke;
  const cx = width / 2;
  const cy = r + stroke / 2;
  const len = Math.PI * r;
  const d = `M ${stroke / 2} ${cy} A ${r} ${r} 0 0 1 ${width - stroke / 2} ${cy}`;
  const pct = Math.max(0, Math.min(100, (value / max) * 100));
  const fill = useFill(pct);
  const offset = fill.interpolate({ inputRange: [0, 100], outputRange: [len, 0] });
  const tint = color ?? p.accent;

  let markerNode: ReactNode = null;
  if (marker !== undefined) {
    const angle = Math.PI * (1 - Math.max(0, Math.min(1, marker)));
    const mx = cx + r * Math.cos(angle);
    const my = cy - r * Math.sin(angle);
    markerNode = <Circle cx={mx} cy={my} r={stroke / 2 + 3} fill={p.canvas} stroke={p.text} strokeWidth={3} />;
  }

  return (
    <Svg width={width} height={h}>
      <Path d={d} stroke={withAlpha(tint, 0.18)} strokeWidth={stroke} strokeLinecap="round" fill="none" />
      <AnimatedPath
        d={d}
        stroke={tint}
        strokeWidth={stroke}
        strokeLinecap="round"
        fill="none"
        strokeDasharray={`${len} ${len}`}
        strokeDashoffset={offset}
      />
      {markerNode}
    </Svg>
  );
}

/** Rəngli fonlu kvadrat ikon plitəsi. */
export function IconTile({ icon: Icon, color, size = 44 }: { icon: LucideIcon; color: string; size?: number }) {
  return (
    <View
      style={{
        width: size,
        height: size,
        borderRadius: Math.round(size * 0.32),
        backgroundColor: withAlpha(color, 0.16),
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Icon size={Math.round(size * 0.48)} color={color} strokeWidth={2.2} />
    </View>
  );
}

/** Kiçik statistika plitəsi: ikon, böyük rəqəm, etiket. */
export function StatTile({
  icon,
  color,
  value,
  unit,
  label,
  style,
}: {
  icon: LucideIcon;
  color: string;
  value: string | number;
  unit?: string;
  label: string;
  style?: StyleProp<ViewStyle>;
}) {
  const { p } = useTheme();
  return (
    <View style={[{ flex: 1, backgroundColor: p.card, borderRadius: radius.lg, padding: space.md, gap: space.sm }, style]}>
      <IconTile icon={icon} color={color} size={36} />
      <View>
        <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 3 }}>
          <Txt variant="title2" tabular>
            {value}
          </Txt>
          {unit ? (
            <Txt variant="footnote" tone="secondary">
              {unit}
            </Txt>
          ) : null}
        </View>
        <Txt variant="footnote" tone="secondary">
          {label}
        </Txt>
      </View>
    </View>
  );
}

/**
 * Böyük hərəkət kartı: ikon, tam (kəsilməyən) başlıq, meta sətir, sağda ox.
 * Dinamik başlıqları düyməyə sığışdırmaq əvəzinə bu istifadə olunur.
 */
export function ActionCard({
  icon,
  color,
  eyebrow,
  title,
  meta,
  onPress,
  emphasis = false,
  style,
}: {
  icon: LucideIcon;
  color: string;
  eyebrow?: string;
  title: string;
  meta?: string;
  onPress?: () => void;
  /** Əsas hərəkət — rəngli fon və böyük ox düyməsi. */
  emphasis?: boolean;
  style?: StyleProp<ViewStyle>;
}) {
  const { p } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={[eyebrow, title, meta].filter(Boolean).join('. ')}
      onPress={onPress}
      disabled={!onPress}
      style={({ pressed }) => [
        {
          backgroundColor: emphasis ? withAlpha(color, pressed ? 0.2 : 0.13) : pressed ? p.cardPressed : p.card,
          borderRadius: radius.lg,
          padding: emphasis ? space.lg : space.md,
          gap: space.md,
          transform: [{ scale: pressed ? 0.985 : 1 }],
        },
        style,
      ]}
    >
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
        <IconTile icon={icon} color={color} size={emphasis ? 48 : 40} />
        <View style={{ flex: 1, gap: 2 }}>
          {eyebrow ? (
            <Txt variant="caption" color={color}>
              {eyebrow.toLocaleUpperCase('az')}
            </Txt>
          ) : null}
          <Txt variant={emphasis ? 'title3' : 'callout'}>{title}</Txt>
          {meta ? (
            <Txt variant="footnote" tone="secondary">
              {meta}
            </Txt>
          ) : null}
        </View>
        {onPress ? (
          emphasis ? (
            <View
              style={{
                width: 44,
                height: 44,
                borderRadius: radius.pill,
                backgroundColor: color,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <ChevronRight size={22} color={p.textOnAccent} strokeWidth={2.6} />
            </View>
          ) : (
            <ChevronRight size={18} color={p.textTertiary} />
          )
        ) : null}
      </View>
    </Pressable>
  );
}

/** Həftəlik mini sütun qrafiki — hər gün üçün dəqiqə. */
export function WeekBars({
  days,
  goal,
  todayIndex,
  height = 72,
}: {
  days: Array<{ label: string; minutes: number }>;
  goal: number;
  todayIndex: number;
  height?: number;
}) {
  const { p } = useTheme();
  const max = Math.max(goal, ...days.map((d) => d.minutes), 1);
  return (
    <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.xs }}>
      {days.map((day, i) => {
        const h = day.minutes > 0 ? Math.max(6, Math.round((day.minutes / max) * height)) : 6;
        const reached = day.minutes >= goal;
        const bg = day.minutes === 0 ? p.hairline : reached ? p.positive : i === todayIndex ? p.accent : withAlpha(p.accent, 0.45);
        return (
          <View key={`${day.label}-${i}`} style={{ flex: 1, alignItems: 'center', gap: space.xs }}>
            <View style={{ height, justifyContent: 'flex-end', width: '100%', alignItems: 'center' }}>
              <View style={{ width: '70%', maxWidth: 28, height: h, borderRadius: 8, backgroundColor: bg }} />
            </View>
            <Txt variant="caption" tone={i === todayIndex ? 'accent' : 'tertiary'}>
              {day.label}
            </Txt>
          </View>
        );
      })}
    </View>
  );
}
