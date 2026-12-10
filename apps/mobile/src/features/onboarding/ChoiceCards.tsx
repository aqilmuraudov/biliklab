import { Pressable, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, space } from '../../theme/tokens';
import { Txt } from '../../ui';
import { tapFeedback } from '../../lib/haptics';

export interface ChoiceOption<T extends string | number> {
  value: T;
  title: string;
  subtitle?: string;
  accessibilityLabel?: string;
}

export interface ChoiceCardsProps<T extends string | number> {
  options: ReadonlyArray<ChoiceOption<T>>;
  value: T | null;
  onChange: (value: T) => void;
  /** Bir sırada neçə kart (qalanları növbəti sıraya keçir). */
  columns?: number;
  minHeight?: number;
}

/** Böyük seçim kartları (sinif, qrup, cins, yaş) — bir toxunuşla seçilir. */
export function ChoiceCards<T extends string | number>({
  options,
  value,
  onChange,
  columns = options.length,
  minHeight = 88,
}: ChoiceCardsProps<T>) {
  const { p } = useTheme();
  const rows: ChoiceOption<T>[][] = [];
  for (let i = 0; i < options.length; i += columns) rows.push(options.slice(i, i + columns));

  return (
    <View style={{ gap: space.xs }} accessibilityRole="radiogroup">
      {rows.map((row, r) => (
        <View key={r} style={{ flexDirection: 'row', gap: space.xs }}>
          {row.map((option) => {
            const active = option.value === value;
            return (
              <Pressable
                key={String(option.value)}
                accessibilityRole="radio"
                accessibilityState={{ selected: active }}
                accessibilityLabel={option.accessibilityLabel ?? option.title}
                onPress={() => {
                  if (!active) tapFeedback('select');
                  onChange(option.value);
                }}
                style={({ pressed }) => ({
                  flex: 1,
                  minHeight,
                  paddingVertical: space.sm,
                  paddingHorizontal: space.xs,
                  borderRadius: radius.lg,
                  alignItems: 'center',
                  justifyContent: 'center',
                  gap: space.xxs,
                  backgroundColor: pressed ? p.cardPressed : active ? p.accentSoft : p.card,
                  borderWidth: 1.5,
                  borderColor: active ? p.accent : 'transparent',
                  transform: [{ scale: pressed ? 0.97 : 1 }],
                })}
              >
                <Txt variant="title2" tone={active ? 'accent' : 'primary'} tabular align="center">
                  {option.title}
                </Txt>
                {option.subtitle ? (
                  <Txt variant="caption" tone="secondary" align="center">
                    {option.subtitle}
                  </Txt>
                ) : null}
              </Pressable>
            );
          })}
          {/* Natamam sırada kartlar eyni enli qalsın */}
          {Array.from({ length: columns - row.length }).map((_, i) => (
            <View key={`pad-${i}`} style={{ flex: 1, paddingHorizontal: space.xs, borderWidth: 1.5, borderColor: 'transparent' }} />
          ))}
        </View>
      ))}
    </View>
  );
}

export default ChoiceCards;
