import { View } from 'react-native';
import type { TypeVariant } from '../theme/tokens';
import { Txt } from './Txt';
import type { TxtTone } from './Txt';

export interface MetricPart {
  value: string | number;
  unit?: string;
}

export interface MetricProps {
  /** Bir və ya bir neçə "dəyər + vahid" cütü, məs. [{value: 2, unit: 's'}, {value: 46, unit: 'dəq'}]. */
  parts: MetricPart[];
  label?: string;
  size?: 'display' | 'title1' | 'title2';
  tone?: TxtTone;
  align?: 'left' | 'center';
}

/** Böyük qalın rəqəm + kiçik vahid. Dəyər yoxdursa "—" göstərilir, heç vaxt uydurma rəqəm yox. */
export function Metric({ parts, label, size = 'title2', tone = 'primary', align = 'left' }: MetricProps) {
  const unitVariant: TypeVariant = size === 'display' ? 'title3' : 'footnote';

  return (
    <View style={{ alignItems: align === 'center' ? 'center' : 'flex-start', gap: 2 }}>
      {label ? (
        <Txt variant="caption" tone="secondary">
          {label}
        </Txt>
      ) : null}
      <View style={{ flexDirection: 'row', alignItems: 'baseline', gap: 6 }}>
        {parts.map((part, i) => (
          <View key={i} style={{ flexDirection: 'row', alignItems: 'baseline', gap: 2 }}>
            <Txt variant={size} tone={tone} tabular>
              {part.value}
            </Txt>
            {part.unit ? (
              <Txt variant={unitVariant} tone={tone === 'onAccent' ? 'onAccent' : 'secondary'}>
                {part.unit}
              </Txt>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}

/** Dəqiqəni "1 s 25 dəq" formatında hissələrə bölür. */
export function minutesToParts(totalMinutes: number): MetricPart[] {
  const h = Math.floor(totalMinutes / 60);
  const m = Math.round(totalMinutes % 60);
  if (h === 0) return [{ value: m, unit: 'dəq' }];
  if (m === 0) return [{ value: h, unit: 'saat' }];
  return [
    { value: h, unit: 's' },
    { value: m, unit: 'dəq' },
  ];
}
