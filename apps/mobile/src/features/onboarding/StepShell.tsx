import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { ArrowLeft } from 'lucide-react-native';
import { useTheme } from '../../theme/ThemeProvider';
import { space } from '../../theme/tokens';
import { Button, IconButton } from '../../ui';
import { ProgressDots } from './ProgressDots';

export interface StepShellProps {
  step: number;
  total: number;
  onBack?: () => void;
  children: ReactNode;
  /** Ekranın altında sabit qalan əsas hərəkət. */
  footer: {
    label: string;
    onPress: () => void;
    disabled?: boolean;
    loading?: boolean;
  };
}

/**
 * Onboarding addımları üçün qabıq: yuxarıda addım göstəricisi (və geri düyməsi),
 * ortada sürüşən məzmun, altda tək əsas düymə.
 */
export function StepShell({ step, total, onBack, children, footer }: StepShellProps) {
  const { p } = useTheme();

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            paddingHorizontal: space.screen,
            paddingTop: space.xs,
            paddingBottom: space.md,
          }}
        >
          {onBack ? (
            <IconButton
              icon={<ArrowLeft size={18} color={p.text} />}
              onPress={onBack}
              accessibilityLabel="Geri"
            />
          ) : (
            <View style={{ width: 40 }} />
          )}
          <ProgressDots total={total} current={step} />
        </View>

        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: space.screen,
            paddingBottom: space.xxl,
            gap: space.lg,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {children}
        </ScrollView>

        <View style={{ paddingHorizontal: space.screen, paddingBottom: space.md, paddingTop: space.sm }}>
          <Button
            label={footer.label}
            onPress={footer.onPress}
            disabled={footer.disabled}
            loading={footer.loading}
          />
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

export default StepShell;
