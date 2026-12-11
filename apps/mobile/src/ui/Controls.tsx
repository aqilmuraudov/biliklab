import type { ReactNode } from 'react';
import { Pressable, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { hitSize, radius, space } from '../theme/tokens';
import { Txt } from './Txt';

/* ---------- Chip: kiçik pill (tövsiyə, filtr) ---------- */
export interface ChipProps {
  label: string;
  icon?: ReactNode;
  selected?: boolean;
  onPress?: () => void;
}

export function Chip({ label, icon, selected = false, onPress }: ChipProps) {
  const { p } = useTheme();
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ selected }}
      accessibilityLabel={label}
      onPress={onPress}
      disabled={!onPress}
      hitSlop={6}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: 6,
        paddingHorizontal: space.sm,
        height: 36,
        borderRadius: radius.pill,
        backgroundColor: selected ? p.accentSoft : pressed ? p.cardPressed : p.card,
      })}
    >
      {icon}
      <Txt variant="footnote" tone={selected ? 'accent' : 'primary'}>
        {label}
      </Txt>
    </Pressable>
  );
}

/* ---------- SegmentedControl: Həftə / Ay / İl ---------- */
export interface SegmentedControlProps<T extends string> {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}

export function SegmentedControl<T extends string>({ options, value, onChange }: SegmentedControlProps<T>) {
  const { p } = useTheme();
  return (
    <View
      accessibilityRole="tablist"
      style={{ flexDirection: 'row', backgroundColor: p.card, borderRadius: radius.pill, padding: 3 }}
    >
      {options.map((opt) => {
        const active = opt.value === value;
        return (
          <Pressable
            key={opt.value}
            accessibilityRole="tab"
            accessibilityState={{ selected: active }}
            onPress={() => onChange(opt.value)}
            style={{
              flex: 1,
              height: 34,
              borderRadius: radius.pill,
              alignItems: 'center',
              justifyContent: 'center',
              backgroundColor: active ? p.surface : 'transparent',
            }}
          >
            <Txt variant="footnote" tone={active ? 'primary' : 'secondary'}>
              {opt.label}
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

/* ---------- IconButton: dairəvi ikon düyməsi ---------- */
export interface IconButtonProps {
  icon: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  tone?: 'card' | 'surface' | 'accent';
}

export function IconButton({ icon, onPress, accessibilityLabel, tone = 'card' }: IconButtonProps) {
  const { p } = useTheme();
  const bg = { card: p.control, surface: p.surface, accent: p.accentSoft }[tone];
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      onPress={onPress}
      hitSlop={4}
      style={({ pressed }) => ({
        width: 40,
        height: 40,
        borderRadius: radius.pill,
        backgroundColor: pressed ? p.controlPressed : bg,
        alignItems: 'center',
        justifyContent: 'center',
      })}
    >
      {icon}
    </Pressable>
  );
}

/* ---------- Avatar: ad baş hərfləri ---------- */
export function Avatar({ name, onPress, size = 40 }: { name: string; onPress?: () => void; size?: number }) {
  const { p } = useTheme();
  const initials =
    name
      .trim()
      .split(/\s+/)
      .slice(0, 2)
      .map((w) => w[0]?.toLocaleUpperCase('az'))
      .join('') || '?';
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel="Profil"
      onPress={onPress}
      disabled={!onPress}
      hitSlop={Math.max(0, (hitSize - size) / 2)}
      style={{
        width: size,
        height: size,
        borderRadius: radius.pill,
        backgroundColor: p.accentSoft,
        alignItems: 'center',
        justifyContent: 'center',
      }}
    >
      <Txt variant="footnote" tone="accent">
        {initials}
      </Txt>
    </Pressable>
  );
}

/* ---------- SectionHeader ---------- */
export function SectionHeader({
  title,
  actionLabel,
  onAction,
}: {
  title: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'space-between',
        marginBottom: space.sm,
      }}
    >
      <Txt variant="title3" accessibilityRole="header">
        {title}
      </Txt>
      {actionLabel && onAction ? (
        <Pressable accessibilityRole="button" onPress={onAction} hitSlop={12}>
          <Txt variant="footnote" tone="accent">
            {actionLabel}
          </Txt>
        </Pressable>
      ) : null}
    </View>
  );
}

/* ---------- ProgressSegments: hər addım üçün bir seqment (dərs oxuyucusu) ---------- */
export function ProgressSegments({
  total,
  index,
  color,
}: {
  total: number;
  /** Cari addımın indeksi (0-dan). Bitibsə total-1 ötür. */
  index: number;
  color?: string;
}) {
  const { p } = useTheme();
  return (
    <View
      accessibilityRole="progressbar"
      accessibilityValue={{ min: 0, max: total, now: Math.min(total, index + 1) }}
      style={{ flexDirection: 'row', gap: 5 }}
    >
      {Array.from({ length: Math.max(1, total) }).map((_, i) => (
        <View
          key={i}
          style={{
            flex: 1,
            height: 8,
            borderRadius: radius.pill,
            backgroundColor: i <= index ? (color ?? p.accent) : p.hairline,
          }}
        />
      ))}
    </View>
  );
}

/* ---------- ProgressLine: sadə tərəqqi xətti ---------- */
export function ProgressLine({ value, color }: { value: number; color?: string }) {
  const { p } = useTheme();
  const pct = Math.max(0, Math.min(100, value));
  return (
    <View style={{ height: 6, borderRadius: radius.pill, backgroundColor: p.hairline, overflow: 'hidden' }}>
      <View style={{ width: `${pct}%`, height: '100%', borderRadius: radius.pill, backgroundColor: color ?? p.accent }} />
    </View>
  );
}
