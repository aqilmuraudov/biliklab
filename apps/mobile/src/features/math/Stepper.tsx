import { Pressable, View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { ChalkText, Txt, radius } from '../../ui';
import { useTheme } from '../../theme/ThemeProvider';

/** Təbaşir lövhəsində rəqəm dəyişmək üçün kiçik stepper. */
export function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  small = false,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
  min: number;
  max: number;
  step?: number;
  small?: boolean;
}) {
  const { p } = useTheme();
  const size = small ? 26 : 32;

  const button = (direction: 'minus' | 'plus') => {
    const disabled = direction === 'minus' ? value <= min : value >= max;
    const next = direction === 'minus' ? Math.max(min, value - step) : Math.min(max, value + step);

    return (
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${label} ${direction === 'minus' ? 'azalt' : 'artır'}`}
        disabled={disabled}
        onPress={() => onChange(next)}
        style={{
          width: size,
          height: size,
          borderRadius: radius.pill,
          borderWidth: 1,
          borderColor: p.chalkDim,
          alignItems: 'center',
          justifyContent: 'center',
          opacity: disabled ? 0.35 : 1,
        }}
      >
        {direction === 'minus' ? (
          <Minus size={small ? 12 : 15} color={p.chalk} />
        ) : (
          <Plus size={small ? 12 : 15} color={p.chalk} />
        )}
      </Pressable>
    );
  };

  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <ChalkText variant="caption" dim>
        {label}
      </ChalkText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        {button('minus')}
        <Txt variant={small ? 'callout' : 'title2'} color={p.chalk} tabular>
          {value < 0 ? `−${Math.abs(value)}` : value}
        </Txt>
        {button('plus')}
      </View>
    </View>
  );
}
