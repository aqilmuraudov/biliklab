import { View } from 'react-native';
import { Check, Lock, Play } from 'lucide-react-native';
import type { TopicSummary } from '@biliklab/shared';
import { PathNode, Txt, space, withAlpha } from '../../ui';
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
  onSelect: (topic: TopicSummary, status: TopicStatus, step: PathStepContext) => void;
}

/** Panel üçün addım məntiqi: bölmə daxilində yer və növbəti mövzu. */
export interface PathStepContext {
  position: number;
  total: number;
  nextTitle: string | null;
}

/**
 * Duolingo tipli tərəqqi yolu: yalnız növbə ilə sağa-sola sürüşən dairə düyünlər.
 * Mövzu adı, bölmə, müddət və növbəti addım toxunanda açılan paneldə (TopicSheet)
 * göstərilir — yol ekranı yalnız istiqaməti və tərəqqini saxlayır.
 */
export function TopicPath({ rows, color, onSelect }: TopicPathProps) {
  const { p } = useTheme();
  return (
    <View style={{ alignItems: 'center', marginTop: space.md }}>
      {rows.map((row, index) => {
        const state = row.status.state;
        const nodeState: PathNodeState = state;
        const step: PathStepContext = {
          position: index + 1,
          total: rows.length,
          nextTitle: rows[index + 1]?.topic.titleAz ?? null,
        };

        return (
          <View
            key={row.topic.id}
            style={{
              alignItems: 'center',
              marginTop: index === 0 ? space.sm : space.md,
              transform: [{ translateX: OFFSETS[index % OFFSETS.length] }],
            }}
          >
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
                onSelect(row.topic, row.status, step);
              }}
            />
          </View>
        );
      })}
    </View>
  );
}
