import { Pressable, View } from 'react-native';
import { Check, X } from 'lucide-react-native';
import type { QuestionOption } from '@biliklab/shared';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, space } from '../../theme/tokens';
import { Txt } from '../../ui';
import { FormattedText } from '../../components/FormattedText';

export interface OptionListProps {
  options: QuestionOption[];
  /** Seçilmiş variant açarı. */
  selectedKey: string | null;
  onSelect: (key: string) => void;
  /** Yoxlamadan sonra açıq olur — düzgün/səhv rəngləri göstərilir. */
  revealed?: boolean;
  /** Düzgün cavabın açarı (revealed olduqda mütləq). */
  correctKey?: string | null;
  disabled?: boolean;
}

type OptionState = 'idle' | 'selected' | 'correct' | 'wrong';

/** A–E variantları: tam enli, 56px hündürlük, solda hərf dairəsi. */
export function OptionList({
  options,
  selectedKey,
  onSelect,
  revealed = false,
  correctKey = null,
  disabled = false,
}: OptionListProps) {
  const { p } = useTheme();

  const stateOf = (key: string): OptionState => {
    if (revealed) {
      if (correctKey && key === correctKey) return 'correct';
      if (selectedKey === key) return 'wrong';
      return 'idle';
    }
    return selectedKey === key ? 'selected' : 'idle';
  };

  const bgOf = (state: OptionState) => {
    if (state === 'selected') return p.accentSoft;
    if (state === 'correct') return p.positiveSoft;
    if (state === 'wrong') return p.negativeSoft;
    return p.card;
  };

  const borderOf = (state: OptionState) => {
    if (state === 'selected') return p.accent;
    if (state === 'correct') return p.positive;
    if (state === 'wrong') return p.negative;
    return 'transparent';
  };

  return (
    <View style={{ gap: space.xs }}>
      {options.map((option) => {
        const state = stateOf(option.key);
        const letterColor =
          state === 'correct'
            ? p.positive
            : state === 'wrong'
              ? p.negative
              : state === 'selected'
                ? p.accent
                : p.textSecondary;

        return (
          <Pressable
            key={option.key}
            accessibilityRole="radio"
            accessibilityState={{ selected: selectedKey === option.key, disabled: disabled || revealed }}
            accessibilityLabel={option.text}
            disabled={disabled || revealed}
            onPress={() => onSelect(option.key)}
            style={({ pressed }) => ({
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.sm,
              minHeight: 56,
              paddingHorizontal: space.md,
              paddingVertical: space.sm,
              borderRadius: radius.md,
              backgroundColor: pressed && !revealed ? p.cardPressed : bgOf(state),
              borderWidth: 1.5,
              borderColor: borderOf(state),
            })}
          >
            <View
              style={{
                width: 32,
                height: 32,
                borderRadius: radius.pill,
                backgroundColor: p.surface,
                alignItems: 'center',
                justifyContent: 'center',
              }}
            >
              <Txt variant="callout" color={letterColor}>
                {option.key}
              </Txt>
            </View>

            <View style={{ flex: 1 }}>
              <FormattedText text={option.text} variant="body" />
            </View>

            {state === 'correct' ? <Check size={20} color={p.positive} /> : null}
            {state === 'wrong' ? <X size={20} color={p.negative} /> : null}
          </Pressable>
        );
      })}
    </View>
  );
}

export default OptionList;
