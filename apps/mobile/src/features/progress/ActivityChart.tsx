import { useState } from 'react';
import { View } from 'react-native';
import Svg, { Line, Rect } from 'react-native-svg';
import { DEFAULT_DAILY_GOAL_MINUTES } from '@biliklab/shared';
import { useTheme } from '../../theme/ThemeProvider';
import { Txt, space } from '../../ui';

export interface ActivityChartBucket {
  label: string;
  studyMinutes: number;
}

export interface ActivityChartProps {
  buckets: ActivityChartBucket[];
  /** Gündəlik hədəf xətti (dəqiqə). `null` — xətt göstərilmir (illik görünüş). */
  goalMinutes?: number | null;
  /** Neçə çubuqdan bir x etiketi göstərilsin (ay görünüşü üçün). */
  labelStep?: number;
}

const CHART_HEIGHT = 128;
const ZERO_BAR_HEIGHT = 3;

/**
 * Oxuma dəqiqələrinin sütun diaqramı. Y oxu yoxdur — yalnız ən yüksək gün etiketi,
 * hədəf xətti (yaşıl, kəsikli) və alt oxda qısa tarix etiketləri.
 */
export function ActivityChart({
  buckets,
  goalMinutes = DEFAULT_DAILY_GOAL_MINUTES,
  labelStep = 1,
}: ActivityChartProps) {
  const { p } = useTheme();
  const [width, setWidth] = useState(0);

  const dataMax = buckets.reduce((max, bucket) => Math.max(max, bucket.studyMinutes), 0);
  const scaleMax = Math.max(dataMax, goalMinutes ?? 0, 1);
  const count = Math.max(buckets.length, 1);
  const slot = width / count;
  const barWidth = Math.max(3, Math.min(20, slot * 0.56));
  const goalY = goalMinutes === null ? 0 : CHART_HEIGHT - (goalMinutes / scaleMax) * CHART_HEIGHT;
  const currentIndex = buckets.length - 1;

  return (
    <View>
      {dataMax > 0 ? (
        <Txt variant="caption" tone="tertiary" tabular style={{ marginBottom: space.xxs }}>
          Ən yüksək gün: {dataMax} dəq
        </Txt>
      ) : null}

      <View onLayout={(event) => setWidth(event.nativeEvent.layout.width)}>
        {width > 0 ? (
          <Svg width={width} height={CHART_HEIGHT}>
            {goalMinutes === null ? null : (
              <Line
                x1={0}
                y1={goalY}
                x2={width}
                y2={goalY}
                stroke={p.positive}
                strokeWidth={1.5}
                strokeDasharray="5 5"
              />
            )}
            {buckets.map((bucket, index) => {
              const isZero = bucket.studyMinutes <= 0;
              const height = isZero
                ? ZERO_BAR_HEIGHT
                : Math.max(4, (bucket.studyMinutes / scaleMax) * CHART_HEIGHT);
              const x = index * slot + (slot - barWidth) / 2;
              const y = CHART_HEIGHT - height;

              return (
                <Rect
                  key={`${bucket.label}-${index}`}
                  x={x}
                  y={y}
                  width={barWidth}
                  height={height}
                  rx={Math.min(barWidth / 2, 8)}
                  fill={isZero ? p.hairline : index === currentIndex ? p.accentPressed : p.accent}
                />
              );
            })}
          </Svg>
        ) : (
          <View style={{ height: CHART_HEIGHT }} />
        )}
      </View>

      <View style={{ flexDirection: 'row', marginTop: space.xxs }}>
        {buckets.map((bucket, index) => (
          <View key={`label-${bucket.label}-${index}`} style={{ flex: 1 }}>
            {index % labelStep === 0 ? (
              <Txt variant="caption" tone={index === currentIndex ? 'accent' : 'tertiary'} align="center" numberOfLines={1}>
                {bucket.label}
              </Txt>
            ) : null}
          </View>
        ))}
      </View>
    </View>
  );
}
