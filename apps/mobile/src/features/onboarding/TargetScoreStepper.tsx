import { View } from 'react-native';
import { Minus, Plus } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { space } from '../../theme/tokens';
import { IconButton, Metric, Txt } from '../../ui';

export interface TargetScoreStepperProps {
  value: number;
  onChange: (value: number) => void;
  min?: number;
  max?: number;
  step?: number;
}

/** Hədəf bal: böyük rəqəm + 10 bal addımlı azalt/artır. */
export function TargetScoreStepper({
  value,
  onChange,
  min = 100,
  max = 300,
  step = 10,
}: TargetScoreStepperProps) {
  const { p } = useTheme();

  return (
    <View style={{ alignItems: 'center', gap: space.sm }}>
      <Metric label="Hədəf bal" parts={[{ value, unit: '/ 300' }]} size="display" align="center" />

      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.lg }}>
        <IconButton
          icon={<Minus size={20} color={value <= min ? p.textTertiary : p.text} />}
          onPress={() => onChange(Math.max(min, value - step))}
          accessibilityLabel="Balı azalt"
        />
        <Txt variant="footnote" tone="secondary" tabular>
          {min}–{max}
        </Txt>
        <IconButton
          icon={<Plus size={20} color={value >= max ? p.textTertiary : p.text} />}
          onPress={() => onChange(Math.min(max, value + step))}
          accessibilityLabel="Balı artır"
        />
      </View>
    </View>
  );
}

export default TargetScoreStepper;
