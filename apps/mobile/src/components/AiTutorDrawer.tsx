import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Modal, Pressable, ScrollView, View } from 'react-native';
import { useRouter } from 'expo-router';
import { MessageCircle, X } from 'lucide-react-native';
import { AI_DAILY_QUOTA } from '@biliklab/shared';
import type { AiQuotaDto } from '@biliklab/shared';
import { ApiError, api } from '../lib/api';
import { ROUTES } from '../lib/routes';
import { useAppStore } from '../store/useAppStore';
import { useTheme } from '../theme/ThemeProvider';
import { floatingShadow, radius, space } from '../theme/tokens';
import { Button, Card, IconButton, Txt } from '../ui';
import { FormattedText } from './FormattedText';

/** Müəllimin cavab verə bilməsi üçün cari sual konteksti. */
export interface AiTutorQuestionContext {
  questionId: string;
  topicTitleAz: string | null;
  promptAz: string;
  /** Seçilmiş variant — varsa "niyə səhvdir" izahı istənilir. */
  chosenKey: string | null;
}

export interface AiTutorDrawerProps {
  visible: boolean;
  onClose: () => void;
  context: AiTutorQuestionContext | null;
  /** İpucu uğurla alındıqda çağırılır (məşqdə "ipucu istifadə edildi" işarəsi üçün). */
  onHintUsed?: () => void;
}

type State = 'idle' | 'loading' | 'ready' | 'error' | 'exhausted';

function buildPrompt(context: AiTutorQuestionContext): {
  interactionType: 'hint' | 'explain_mistake';
  userPrompt: string;
} {
  const short = context.promptAz.replace(/\s+/g, ' ').slice(0, 150);

  if (context.chosenKey) {
    return {
      interactionType: 'explain_mistake',
      userPrompt: `"${context.chosenKey}" variantı niyə səhvdir? Sual: ${short}`,
    };
  }

  return {
    interactionType: 'hint',
    userPrompt: `${context.topicTitleAz ?? 'Bu mövzu'} üzrə sualda ilk addımı göstər: ${short}`,
  };
}

/**
 * Müəllim çekmecesi: alt panel (bottom sheet), real `/ai/tutor` cavabı və gündəlik ipucu limiti.
 * Cavab vermir — yalnız növbəti addımı göstərir.
 */
export function AiTutorDrawer({ visible, onClose, context, onHintUsed }: AiTutorDrawerProps) {
  const { p, isDark } = useTheme();
  const router = useRouter();

  const accessToken = useAppStore((state) => state.accessToken);
  const setAiQuota = useAppStore((state) => state.setAiQuota);
  const storedUsed = useAppStore((state) => state.aiHintsUsedToday);
  const storedLimit = useAppStore((state) => state.aiQuotaLimit);

  const [state, setState] = useState<State>('idle');
  const [hintText, setHintText] = useState<string | null>(null);
  const [errorText, setErrorText] = useState<string | null>(null);
  const [quota, setQuota] = useState<AiQuotaDto | null>(null);

  const remaining = quota
    ? Math.max(0, quota.textLimit - quota.textUsed)
    : Math.max(0, storedLimit - storedUsed);
  const proTextLimit = AI_DAILY_QUOTA.pro.text;

  const loadHint = useCallback(async () => {
    if (!context) return;
    if (!accessToken) {
      setState('error');
      setErrorText('İpucu üçün hesabına daxil ol.');
      return;
    }

    setState('loading');
    setErrorText(null);

    const { interactionType, userPrompt } = buildPrompt(context);

    try {
      const response = await api.ai.tutor(
        {
          questionId: context.questionId,
          interactionType,
          userPrompt,
          studentWrongAnswer: context.chosenKey ?? undefined,
        },
        accessToken
      );
      setHintText(response.response);
      setQuota(response.quota);
      setAiQuota(response.quota);
      setState('ready');
      onHintUsed?.();
    } catch (error) {
      if (error instanceof ApiError && (error.code === 'AI_QUOTA_EXCEEDED' || error.code === 'PRO_REQUIRED')) {
        setState('exhausted');
        return;
      }
      setState('error');
      setErrorText(
        error instanceof ApiError ? error.message : 'İpucu alınmadı. Bağlantını yoxla.'
      );
    }
  }, [accessToken, context, onHintUsed, setAiQuota]);

  /**
   * İpucu yalnız panel açılanda və ya sual dəyişəndə bir dəfə istənilir.
   * `loadHint` hər renderdə yeni funksiya olduğu üçün ref-də saxlanılır — təkrar sorğu dövrəsi olmasın.
   */
  const loadHintRef = useRef(loadHint);
  loadHintRef.current = loadHint;

  const requestKey =
    visible && context ? `${context.questionId}:${context.chosenKey ?? 'none'}` : null;

  useEffect(() => {
    if (!requestKey) {
      setState('idle');
      setHintText(null);
      setErrorText(null);
      return;
    }
    void loadHintRef.current();
  }, [requestKey]);

  useEffect(() => {
    if (!visible || !accessToken) return;
    let active = true;
    void api.ai
      .quota(accessToken)
      .then((next) => {
        if (!active) return;
        setQuota(next);
        setAiQuota(next);
      })
      .catch(() => {
        // Limit göstərilmirsə mövcud dəyər saxlanılır.
      });
    return () => {
      active = false;
    };
  }, [visible, accessToken, setAiQuota]);

  return (
    <Modal visible={visible} animationType="slide" transparent onRequestClose={onClose}>
      <View style={{ flex: 1, justifyContent: 'flex-end' }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Paneli bağla"
          onPress={onClose}
          style={{ position: 'absolute', top: 0, right: 0, bottom: 0, left: 0, backgroundColor: p.scrim }}
        />

        <View
          style={[
            {
              maxHeight: '82%',
              backgroundColor: p.surface,
              borderTopLeftRadius: radius.lg,
              borderTopRightRadius: radius.lg,
              paddingHorizontal: space.screen,
              paddingTop: space.md,
              paddingBottom: space.xxl,
              gap: space.md,
            },
            floatingShadow(p, isDark),
          ]}
        >
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <View style={{ flex: 1 }}>
              <Txt variant="title3" accessibilityRole="header">
                Tusi
              </Txt>
              <Txt variant="footnote" tone="secondary">
                {remaining > 0 ? `Bu gün ${remaining} ipucu qalıb` : 'İpucu limiti bitdi'}
              </Txt>
            </View>
            <IconButton
              icon={<MessageCircle size={18} color={p.textSecondary} />}
              onPress={() => {
                onClose();
                router.push(ROUTES.tutor);
              }}
              accessibilityLabel="Tusi ilə söhbəti aç"
            />
            <IconButton
              icon={<X size={18} color={p.textSecondary} />}
              onPress={onClose}
              accessibilityLabel="Bağla"
            />
          </View>

          {!context ? (
            <Txt variant="footnote" tone="secondary">
              Sual seçilməyib. Əvvəlcə bir sual aç, sonra ipucu istə.
            </Txt>
          ) : null}

          {context && (state === 'loading' || state === 'idle') ? (
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingVertical: space.lg }}>
              <ActivityIndicator color={p.accent} />
              <Txt variant="footnote" tone="secondary">
                Tusi suala baxır…
              </Txt>
            </View>
          ) : null}

          {state === 'ready' && hintText ? (
            <ScrollView showsVerticalScrollIndicator={false} style={{ maxHeight: 320 }}>
              <FormattedText text={hintText} variant="body" />
            </ScrollView>
          ) : null}

          {state === 'exhausted' ? (
            <Card tone="filled" padding="md" style={{ gap: space.xxs }}>
              <Txt variant="callout">Bu gün ipucu limiti bitdi</Txt>
              <Txt variant="footnote" tone="secondary">
                Sabah yenidən açılır. Pro abunəsində gündə {proTextLimit} ipucu olur. Addım-addım həll və səhv
                variant izahı həmişə açıqdır.
              </Txt>
            </Card>
          ) : null}

          {state === 'error' ? (
            <View style={{ gap: space.sm }}>
              <Txt variant="footnote" tone="negative">
                {errorText ?? 'İpucu alınmadı.'}
              </Txt>
              <Button label="Yenidən cəhd et" variant="secondary" size="md" onPress={() => void loadHint()} />
            </View>
          ) : null}

          <Txt variant="caption" tone="tertiary">
            Tusi cavabı hazır vermir, yalnız növbəti addımı göstərir.
          </Txt>
        </View>
      </View>
    </Modal>
  );
}

export default AiTutorDrawer;
