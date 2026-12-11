import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  TextInput,
  View,
} from 'react-native';
import { ArrowRight, Check, X } from 'lucide-react-native';
import type { MistakeExplainDto } from '@biliklab/shared';
import { ApiError, api } from '../../lib/api';
import { tapFeedback } from '../../lib/haptics';
import { useAppStore } from '../../store/useAppStore';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, space } from '../../theme/tokens';
import { Button, Card, IconButton, IconTile, Mascot, Txt } from '../../ui';
import { FormattedText } from '../../components/FormattedText';
import { inputStyle } from '../profile/input';

export interface MistakeCoachTarget {
  questionId: string;
  chosenKey: string | null;
  topicTitleAz: string;
}

export interface MistakeRetryTarget {
  topicId: string;
  titleAz: string;
  subjectId: MistakeExplainDto['retrySubjectId'];
}

export interface MistakeCoachSheetProps {
  visible: boolean;
  onClose: () => void;
  target: MistakeCoachTarget | null;
  /** "Oxşar sualı sına" — mövzu məşqini açır. */
  onRetry: (retry: MistakeRetryTarget) => void;
}

type Stage = 'loading' | 'probe' | 'explaining' | 'explained' | 'error';

/**
 * "Səhvimi tap": səhv cavabdan sonra Tusi əvvəlcə bir sual verir, şagirdin
 * izahını dinləyir və yalnız sonra ilişdiyi addımı göstərir. Alt panel kimidir.
 */
export function MistakeCoachSheet({ visible, onClose, target, onRetry }: MistakeCoachSheetProps) {
  const { p } = useTheme();
  const accessToken = useAppStore((state) => state.accessToken);

  const [stage, setStage] = useState<Stage>('loading');
  const [probeId, setProbeId] = useState<string | null>(null);
  const [probe, setProbe] = useState<string | null>(null);
  const [explanation, setExplanation] = useState<MistakeExplainDto | null>(null);
  const [reply, setReply] = useState('');
  const [errorText, setErrorText] = useState<string | null>(null);

  // Panel bir dəfə açılanda diaqnostika bir dəfə başlasın: valideyn ekranın
  // taymer re-render-ləri `target`-i yeniləyir, effect-i təkrar işə salmasın.
  const startedRef = useRef(false);

  const start = useCallback(async () => {
    if (!target || startedRef.current) return;
    startedRef.current = true;
    if (!accessToken) {
      setErrorText('Bu axın üçün hesabına daxil olmalısan.');
      setStage('error');
      return;
    }

    setStage('loading');
    setErrorText(null);
    setExplanation(null);
    setReply('');

    try {
      const probeResult = await api.ai.startMistake(
        {
          questionId: target.questionId,
          chosenAnswer: target.chosenKey ?? undefined,
        },
        accessToken
      );
      setProbeId(probeResult.id);
      setProbe(probeResult.probe);
      setStage('probe');
    } catch (error) {
      setErrorText(error instanceof ApiError ? error.message : 'Tusi cavab verə bilmədi. Bir də yoxla.');
      setStage('error');
    }
  }, [accessToken, target]);

  // Yalnız açılma anında işə düşür — taymer re-render-ləri təkrarlamır.
  useEffect(() => {
    if (!visible) return;
    void start();
  }, [visible]);

  const submitReply = async () => {
    if (!probeId || !accessToken || reply.trim().length < 2) return;
    setStage('explaining');
    setErrorText(null);
    try {
      const result = await api.ai.explainMistake(probeId, reply.trim(), accessToken);
      // Endpoint cavabı `id` ilə qaytarır; `startMistake` id-si burada istifadə olunur.
      setExplanation(result);
      setStage('explained');
      tapFeedback('success');
    } catch (error) {
      setErrorText(
        error instanceof ApiError ? error.message : 'İzah hazırlanmadı. Bir də yoxla.'
      );
      setStage('probe');
    }
  };

  const close = () => {
    startedRef.current = false;
    setStage('loading');
    setProbeId(null);
    setProbe(null);
    setExplanation(null);
    setReply('');
    setErrorText(null);
    onClose();
  };

  const title =
    stage === 'explained' ? 'İlişdiyin addım' : stage === 'explaining' ? 'Tusi düşünür' : 'Səhvimi tap';

  return (
    <Modal visible={visible} transparent animationType="slide" statusBarTranslucent onRequestClose={close}>
      <View style={{ flex: 1, justifyContent: 'flex-end', backgroundColor: p.scrim }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bağla"
          onPress={close}
          style={{ flex: 1 }}
        />
        <KeyboardAvoidingView behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <View
            style={{
              backgroundColor: p.canvas,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              paddingHorizontal: space.screen,
              paddingTop: space.md,
              paddingBottom: space.xxl,
              maxHeight: '86%',
            }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <Mascot mood={stage === 'explained' ? 'happy' : 'think'} size={48} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="title3" accessibilityRole="header">
                  {title}
                </Txt>
                <Txt variant="footnote" tone="secondary">
                  {target?.topicTitleAz ?? 'Mövzu seçilməyib'}
                </Txt>
              </View>
              <IconButton
                icon={<X size={18} color={p.textSecondary} />}
                onPress={close}
                accessibilityLabel="Paneli bağla"
              />
            </View>

            <ScrollView
              style={{ marginTop: space.md }}
              contentContainerStyle={{ gap: space.md, paddingBottom: space.sm }}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              {stage === 'loading' ? (
                <Card padding="lg" style={{ alignItems: 'center', gap: space.sm }}>
                  <ActivityIndicator color={p.accent} />
                  <Txt variant="footnote" tone="secondary">
                    Sualın addımlarına baxıram…
                  </Txt>
                </Card>
              ) : null}

              {(stage === 'probe' || stage === 'explaining') && probe ? (
                <>
                  <Card tone="surface" padding="lg" style={{ gap: space.xs }}>
                    <Txt variant="caption" tone="secondary">
                      TUSİ SORUŞUR
                    </Txt>
                    <Txt variant="body">{probe}</Txt>
                  </Card>

                  <View style={{ gap: space.xs }}>
                    <Txt variant="caption" tone="secondary">
                      SƏNİN CAVABIN
                    </Txt>
                    <TextInput
                      value={reply}
                      onChangeText={setReply}
                      placeholder="Necə düşündüyünü öz sözlərinlə yaz"
                      placeholderTextColor={p.textTertiary}
                      style={[inputStyle(p), { minHeight: 92, paddingTop: space.sm }]}
                      multiline
                      textAlignVertical="top"
                      maxLength={600}
                      editable={stage !== 'explaining'}
                    />
                    {errorText ? (
                      <Txt variant="footnote" tone="negative">
                        {errorText}
                      </Txt>
                    ) : null}
                  </View>
                </>
              ) : null}

              {stage === 'explained' && explanation ? (
                <>
                  <Card tone="surface" padding="lg" style={{ gap: space.xs }}>
                    <Txt variant="caption" tone="secondary">
                      HARADA İLİŞDİN
                    </Txt>
                    <FormattedText text={explanation.stuckPoint} variant="body" />
                  </Card>

                  <View style={{ gap: space.sm }}>
                    <Txt variant="caption" tone="secondary">
                      DÜZGÜN ADDIMLAR
                    </Txt>
                    {explanation.steps.map((step, index) => (
                      <View key={index} style={{ flexDirection: 'row', gap: space.sm }}>
                        <View
                          style={{
                            width: 24,
                            height: 24,
                            borderRadius: radius.pill,
                            backgroundColor: p.positiveSoft,
                            alignItems: 'center',
                            justifyContent: 'center',
                          }}
                        >
                          <Txt variant="caption" tone="positive" tabular>
                            {index + 1}
                          </Txt>
                        </View>
                        <View style={{ flex: 1 }}>
                          <FormattedText text={step} variant="body" />
                        </View>
                      </View>
                    ))}
                  </View>

                  <Card tone="surface" padding="md">
                    <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                      <IconTile icon={Check} color={p.positive} size={36} />
                      <View style={{ flex: 1 }}>
                        <Txt variant="footnote">
                          Bu bacarıq İnkişaf bölməsində izlənəcək.
                        </Txt>
                        <Txt variant="caption" tone="secondary">
                          Köməksiz düzgün cavab verəndə qapanır.
                        </Txt>
                      </View>
                    </View>
                  </Card>
                </>
              ) : null}

              {stage === 'error' ? (
                <Card tone="surface" padding="lg" style={{ gap: space.xs }}>
                  <Txt variant="body">{errorText ?? 'Nəsə alınmadı.'}</Txt>
                  <Txt variant="footnote" tone="secondary">
                    Məşqdən çıxmadan bir də cəhd edə bilərsən.
                  </Txt>
                </Card>
              ) : null}
            </ScrollView>

            <View style={{ gap: space.xs, marginTop: space.md }}>
              {stage === 'probe' ? (
                <Button
                  label="Cavabımı göndər"
                  onPress={() => void submitReply()}
                  disabled={reply.trim().length < 2}
                />
              ) : null}

              {stage === 'explaining' ? (
                <Button label="Tusi düşünür" loading onPress={() => undefined} />
              ) : null}

              {stage === 'explained' && explanation ? (
                <>
                  <Button
                    label="Oxşar sualı sına"
                    icon={<ArrowRight size={18} color={p.textOnAccent} />}
                    onPress={() => {
                      onRetry({
                        topicId: explanation.retryTopicId,
                        titleAz: explanation.retryTopicTitleAz,
                        subjectId: explanation.retrySubjectId,
                      });
                      close();
                    }}
                  />
                  <Button label="Sonra davam et" variant="ghost" onPress={close} />
                </>
              ) : null}

              {stage === 'error' ? (
                <>
                  <Button
                    label="Yenidən cəhd et"
                    onPress={() => {
                      startedRef.current = false;
                      void start();
                    }}
                  />
                  <Button label="Bağla" variant="ghost" onPress={close} />
                </>
              ) : null}
            </View>
          </View>
        </KeyboardAvoidingView>
      </View>
    </Modal>
  );
}
