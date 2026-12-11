import { Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Clock3, Lock, X } from 'lucide-react-native';
import type { TopicSummary } from '@biliklab/shared';
import { Button, IconButton, Txt, radius, space, withAlpha } from '../../ui';
import type { TopicStatus } from './roadmap';
import { useTheme } from '../../theme/ThemeProvider';

export interface TopicSheetProps {
  topic: TopicSummary | null;
  status: TopicStatus | null;
  color: string;
  /** Addım məntiqi: bölmə daxilində yer və növbəti mövzu. */
  step?: {
    position: number;
    total: number;
    nextTitle: string | null;
    unitTitle: string;
    unitIndex: number;
  } | null;
  onClose: () => void;
  onOpenLesson: (topicId: string) => void;
  onPractice: (topic: TopicSummary) => void;
}

/** Düyünə toxunanda açılan alt panel: mövzu adı, müddət, vəziyyət və hərəkət. */
export function TopicSheet({
  topic,
  status,
  color,
  step,
  onClose,
  onOpenLesson,
  onPractice,
}: TopicSheetProps) {
  const { p } = useTheme();
  const insets = useSafeAreaInsets();

  const state = status?.state ?? 'open';
  const locked = state === 'locked';
  const done = state === 'done';

  const stateLabel = done ? 'TAMAMLANIB' : locked ? 'KİLİDLİ' : state === 'current' ? 'NÖVBƏTİ' : 'AÇIQ';
  const stateTone = done ? p.positive : locked ? p.textTertiary : color;

  return (
    <Modal visible={topic !== null} transparent animationType="fade" onRequestClose={onClose} statusBarTranslucent>
      <Pressable
        accessibilityRole="button"
        accessibilityLabel="Paneli bağla"
        style={{ flex: 1, backgroundColor: p.scrim, justifyContent: 'flex-end' }}
        onPress={onClose}
      >
        <Pressable
          onPress={() => undefined}
          style={{
            backgroundColor: p.canvas,
            borderTopLeftRadius: radius.lg,
            borderTopRightRadius: radius.lg,
            paddingHorizontal: space.screen,
            paddingTop: space.md,
            paddingBottom: insets.bottom + space.lg,
            gap: space.sm,
          }}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
            <View
              style={{
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.xxs,
                backgroundColor: withAlpha(stateTone, 0.14),
                borderRadius: radius.pill,
                paddingHorizontal: space.sm,
                paddingVertical: space.xxs,
              }}
            >
              {locked ? <Lock size={12} color={stateTone} /> : null}
              <Txt variant="caption" color={stateTone}>
                {stateLabel}
              </Txt>
            </View>
            <IconButton icon={<X size={20} color={p.text} />} onPress={onClose} accessibilityLabel="Paneli bağla" />
          </View>

          {topic ? (
            <>
              {step ? (
                <View style={{ gap: 2 }}>
                  <Txt variant="caption" tone="secondary">
                    BÖLMƏ {step.unitIndex + 1} · {step.position}/{step.total}
                  </Txt>
                  <Txt variant="footnote" tone="secondary">
                    {step.unitTitle}
                  </Txt>
                </View>
              ) : null}

              <Txt variant="title2">{topic.titleAz}</Txt>

              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs }}>
                <Clock3 size={14} color={p.textSecondary} />
                <Txt variant="footnote" tone="secondary">
                  {topic.estimatedMinutes} dəqiqə mikro-dərs
                </Txt>
              </View>

              <Txt variant="footnote" tone="secondary">
                {locked
                  ? status?.lockedBy
                    ? `Əvvəlcə «${status.lockedBy.titleAz}» mövzusunu bitir, sonra bu mövzu açılır.`
                    : 'Əvvəlki mövzunu bitirdikdən sonra açılır.'
                  : done
                    ? 'Bu mövzunu bitirmisən. İstəsən yenidən oxu, istəsən suallarla möhkəmlət.'
                    : 'Kart-kart oxuyacaqsan, sonunda qısa yoxlama sualı olacaq.'}
              </Txt>

              {step ? (
                <View
                  style={{
                    backgroundColor: p.surface,
                    borderRadius: radius.md,
                    padding: space.sm,
                    gap: 2,
                  }}
                >
                  <Txt variant="caption" tone="secondary">
                    NÖVBƏTİ ADDIM
                  </Txt>
                  <Txt variant="footnote">
                    {step.nextTitle
                      ? `Sonra «${step.nextTitle}» gəlir.`
                      : 'Bölmənin sonuncu mövzusudur.'}
                  </Txt>
                </View>
              ) : null}

              <View style={{ gap: space.xs, marginTop: space.xs }}>
                <Button
                  label={locked ? 'Hələ kilidlidir' : done ? 'Yenidən oxu' : 'Dərsi aç'}
                  disabled={locked}
                  onPress={() => onOpenLesson(topic.id)}
                />
                {!locked ? (
                  <Button
                    label="Mövzu üzrə məşq et"
                    variant="secondary"
                    onPress={() => onPractice(topic)}
                  />
                ) : null}
              </View>
            </>
          ) : null}
        </Pressable>
      </Pressable>
    </Modal>
  );
}
