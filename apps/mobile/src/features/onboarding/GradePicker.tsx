import { Pressable, View } from 'react-native';
import { GRADES } from '@biliklab/shared';
import type { Grade } from '@biliklab/shared';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, space } from '../../theme/tokens';
import { Txt } from '../../ui';
import { ordinalAz } from '../../lib/format';

export interface GradePickerProps {
  value: Grade | null;
  onChange: (grade: Grade) => void;
}

/** Sinif seçimi: 9-cu, 10-cu, 11-ci — üç böyük kart. */
export function GradePicker({ value, onChange }: GradePickerProps) {
  const { p } = useTheme();

  return (
    <View style={{ flexDirection: 'row', gap: space.xs }}>
      {GRADES.map((grade) => {
        const active = grade === value;
        return (
          <Pressable
            key={grade}
            accessibilityRole="radio"
            accessibilityState={{ selected: active }}
            accessibilityLabel={`${ordinalAz(grade)} sinif`}
            onPress={() => onChange(grade)}
            style={({ pressed }) => ({
              flex: 1,
              minHeight: 96,
              paddingVertical: space.md,
              borderRadius: radius.lg,
              alignItems: 'center',
              justifyContent: 'center',
              gap: space.xxs,
              backgroundColor: pressed ? p.cardPressed : active ? p.accentSoft : p.card,
              borderWidth: 1.5,
              borderColor: active ? p.accent : 'transparent',
            })}
          >
            <Txt variant="title2" tone={active ? 'accent' : 'primary'} tabular>
              {ordinalAz(grade)}
            </Txt>
            <Txt variant="footnote" tone="secondary">
              sinif
            </Txt>
          </Pressable>
        );
      })}
    </View>
  );
}

export default GradePicker;
