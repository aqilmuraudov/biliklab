import { View } from 'react-native';
import { Check, Lock, Play } from 'lucide-react-native';
import type { TopicSummary } from '@biliklab/shared';
import { PathNode, PathStartBadge, Txt, space, withAlpha } from '../../ui';
import type { PathNodeState } from '../../ui';
import type { TopicStatus } from './roadmap';
import { tapFeedback } from '../../lib/haptics';
import { useTheme } from '../../theme/ThemeProvider';

/** Yolun qıvrılması: hər 4 düyündə bir təkrar olunan üfüqi sürüşmə. */
const OFFSETS = [0, 44, 6, -40];

const STATE_LABEL: Record<PathNodeState, string> = {
  done: 'tamamlanıb',
  current: 'növbəti',
  open: 'açıq',
  locked: 'kilidli',
};

export interface TopicPathProps {
  rows: Array<{ topic: TopicSummary; status: TopicStatus; number: number }>;
  color: string;
  onSelect: (topic: TopicSummary, status: TopicStatus) => void;
}

/**
 * Duolingo tipli tərəqqi yolu: növbə ilə sağa-sola sürüşən dairə düyünlər,
 * altında mövzu adı. Toxunanda aşağı panel açılır (TopicSheet).
 */
export function TopicPath({ rows, color, onSelect }: TopicPathProps) {
  const { p } = useTheme();
  return (
    <View style={{ alignItems: 'center', marginTop: space.md }}>
      {rows.map((row, index) => {
        const state = row.status.state;
        const nodeState: PathNodeState = state;
        const labelTone = state === 'locked' ? 'tertiary' : state === 'done' ? 'secondary' : 'primary';

        return (
          <View
            key={row.topic.id}
            style={{
              alignItems: 'center',
              gap: space.xs,
              marginTop: index === 0 ? 0 : space.lg,
              transform: [{ translateX: OFFSETS[index % OFFSETS.length] }],
            }}
          >
            {state === 'current' ? <PathStartBadge color={color} /> : null}

            <PathNode
              state={nodeState}
              color={color}
              icon={
                state === 'done' ? (
                  <Check size={30} color={p.textOnAccent} strokeWidth={3} />
                ) : state === 'locked' ? (
                  <Lock size={24} color={withAlpha(color, 0.65)} />
                ) : state === 'current' ? (
                  <Play size={28} color={p.textOnAccent} fill={p.textOnAccent} strokeWidth={0} />
                ) : (
                  <Txt variant="title2" tone="onAccent" tabular>
                    {row.number}
                  </Txt>
                )
              }
              accessibilityLabel={`${row.number}. ${row.topic.titleAz}, ${STATE_LABEL[nodeState]}`}
              onPress={() => {
                tapFeedback('select');
                onSelect(row.topic, row.status);
              }}
            />

            <View style={{ width: 208, alignItems: 'center' }}>
              <Txt variant="footnote" align="center" tone={labelTone}>
                {row.topic.titleAz}
              </Txt>
            </View>
          </View>
        );
      })}
    </View>
  );
}
