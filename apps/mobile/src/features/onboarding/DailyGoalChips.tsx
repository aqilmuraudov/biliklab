import { View } from 'react-native';
import { space } from '../../theme/tokens';
import { Chip } from '../../ui';

export interface DailyGoalChipsProps {
  value: number;
  onChange: (minutes: number) => void;
  options?: number[];
}

const DEFAULT_OPTIONS = [20, 30, 45, 60];

/** Gündəlik hədəf: 20 / 30 / 45 / 60 dəqiqə. */
export function DailyGoalChips({ value, onChange, options = DEFAULT_OPTIONS }: DailyGoalChipsProps) {
  return (
    <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
      {options.map((minutes) => (
        <Chip
          key={minutes}
          label={`${minutes} dəq`}
          selected={minutes === value}
          onPress={() => onChange(minutes)}
        />
      ))}
    </View>
  );
}

export default DailyGoalChips;
