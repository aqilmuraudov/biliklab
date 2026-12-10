import { View } from 'react-native';
import { SUBJECT_META } from '@biliklab/shared';
import type { SubjectId } from '@biliklab/shared';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, space } from '../../theme/tokens';
import { Txt } from '../../ui';

export interface QuestionHeaderProps {
  subjectId: SubjectId;
  /** Mövzu adı (varsa). */
  topicTitleAz?: string | null;
  /** 1-dən başlayan sual nömrəsi. Ekranın üst zolağında sayğac varsa, ötürmə. */
  index?: number;
  total?: number;
}

/** Sualın üst zolağı: fənn nöqtəsi + adı, mövzu və "5 / 10" sayğacı. */
export function QuestionHeader({ subjectId, topicTitleAz, index, total }: QuestionHeaderProps) {
  const { subjectColor } = useTheme();

  return (
    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
      <View
        style={{
          width: 8,
          height: 8,
          borderRadius: radius.pill,
          backgroundColor: subjectColor(subjectId),
        }}
      />
      <View style={{ flex: 1 }}>
        <Txt variant="footnote">
          {SUBJECT_META[subjectId].nameAz}
        </Txt>
        {topicTitleAz ? (
          <Txt variant="footnote" tone="tertiary">
            {topicTitleAz}
          </Txt>
        ) : null}
      </View>
      {index != null && total != null ? (
        <Txt variant="caption" tone="secondary" tabular>
          {index} / {total}
        </Txt>
      ) : null}
    </View>
  );
}

export default QuestionHeader;
