import { useEffect, useRef } from 'react';
import { Animated, Modal, Pressable, useWindowDimensions, View } from 'react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { radius, space } from '../../theme/tokens';
import { Button, Mascot, Txt } from '../../ui';
import { motion, useReducedMotion } from '../../ui/motion';
import { tapFeedback } from '../../lib/haptics';

export interface WrongAnswerMomentProps {
  visible: boolean;
  correctAnswerText?: string | null;
  onClose: () => void;
}

/**
 * Səhv cavab anı: ekranın ortasında iri, üzgün Tusi və yumşaq status mətni.
 * "İzaha bax" ilə bağlanır — altında həll yolu artıq hazırdır.
 */
export function WrongAnswerMoment({ visible, correctAnswerText, onClose }: WrongAnswerMomentProps) {
  const { p } = useTheme();
  const reduce = useReducedMotion();
  const { width, height } = useWindowDimensions();
  const progress = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!visible) return;
    tapFeedback('error');
    progress.setValue(reduce ? 1 : 0);
    if (!reduce) Animated.timing(progress, { toValue: 1, ...motion.enter, useNativeDriver: true }).start();
  }, [progress, reduce, visible]);

  const close = () => {
    if (reduce) {
      onClose();
      return;
    }
    Animated.timing(progress, { toValue: 0, ...motion.quick, useNativeDriver: true }).start(() => onClose());
  };

  const mascotSize = Math.round(Math.min(width * 0.62, height * 0.32, 260));

  return (
    <Modal visible={visible} transparent animationType="none" statusBarTranslucent onRequestClose={close}>
      <Animated.View style={{ flex: 1, backgroundColor: p.canvas, opacity: progress }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Bağla və izaha bax"
          onPress={close}
          style={{ flex: 1, justifyContent: 'center', paddingHorizontal: space.screen }}
        >
          <Animated.View
            style={{
              alignItems: 'center',
              transform: [{ translateY: progress.interpolate({ inputRange: [0, 1], outputRange: [28, 0] }) }],
            }}
          >
            <Mascot mood="sad" size={mascotSize} />

            <View style={{ alignItems: 'center', gap: space.xs, marginTop: space.lg, maxWidth: 340 }}>
              <Txt variant="title1" align="center" accessibilityRole="header">
                Bu dəfə alınmadı
              </Txt>
              <Txt variant="body" tone="secondary" align="center">
                Narahat olma. Səhvlər yadda daha yaxşı qalır. Həll yoluna bax, növbəti dəfə alınacaq.
              </Txt>
            </View>

            {correctAnswerText ? (
              <View
                style={{
                  marginTop: space.lg,
                  paddingVertical: space.sm,
                  paddingHorizontal: space.lg,
                  borderRadius: radius.pill,
                  backgroundColor: p.positiveSoft,
                }}
              >
                <Txt variant="callout" tone="positive" align="center">
                  Düzgün cavab: {correctAnswerText}
                </Txt>
              </View>
            ) : null}
          </Animated.View>
        </Pressable>

        <View style={{ paddingHorizontal: space.screen, paddingBottom: space.xxl }}>
          <Button label="İzaha bax" onPress={close} />
        </View>
      </Animated.View>
    </Modal>
  );
}

export default WrongAnswerMoment;
