import { useEffect, useRef, useState } from 'react';
import { ActivityIndicator, Platform, View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ShieldAlert } from 'lucide-react-native';
import { ApiError, api } from '../src/lib/api';
import { ROUTES } from '../src/lib/routes';
import { useAppStore } from '../src/store/useAppStore';
import { useTheme } from '../src/theme/ThemeProvider';
import { Button, Card, IconTile, Screen, Txt, space } from '../src/ui';

type CallbackParams = { code?: string; error?: string; isNew?: string };

/** `?x=a&x=b` halında da ilk dəyəri götürür. */
function firstValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) return value[0];
  return value ?? undefined;
}

/**
 * `biliklab://auth-callback?code=...&isNew=true` deep link ekranı.
 * Google OAuth kodunu sessiyaya dəyişir və istifadəçini əsas ekrana aparır.
 */
export default function AuthCallbackScreen() {
  const { p } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<CallbackParams>();

  const setSession = useAppStore((state) => state.setSession);
  const completeOnboarding = useAppStore((state) => state.completeOnboarding);
  const setDashboardSummary = useAppStore((state) => state.setDashboardSummary);
  const setAiQuota = useAppStore((state) => state.setAiQuota);

  const code = firstValue(params.code);
  const errorParam = firstValue(params.error);
  const isNew = firstValue(params.isNew) === 'true' || firstValue(params.isNew) === '1';

  const [busy, setBusy] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const startedRef = useRef(false);

  const hydrate = async (accessToken: string) => {
    const [summary, quota] = await Promise.allSettled([
      api.dashboard.summary(accessToken),
      api.ai.quota(accessToken),
    ]);
    if (summary.status === 'fulfilled') setDashboardSummary(summary.value);
    if (quota.status === 'fulfilled') setAiQuota(quota.value);
  };

  useEffect(() => {
    if (startedRef.current) return;
    startedRef.current = true;

    if (errorParam) {
      setBusy(false);
      setError('Google ilə giriş tamamlanmadı. Yenidən cəhd et.');
      return;
    }

    if (!code) {
      setBusy(false);
      setError('Giriş kodu tapılmadı. Yenidən Google ilə daxil ol.');
      return;
    }

    const exchange = async (authCode: string) => {
      const prefs = useAppStore.getState().user;
      const onboardingPrefs = isNew
        ? {
            ...(prefs.fullName ? { fullName: prefs.fullName } : {}),
            ...(prefs.gender ? { gender: prefs.gender } : {}),
            ...(prefs.birthYear ? { birthYear: prefs.birthYear } : {}),
            grade: prefs.grade,
            examGroup: prefs.examGroup,
            ...(prefs.targetScore > 0 ? { targetScore: prefs.targetScore } : {}),
            ...(prefs.dailyGoalMinutes ? { dailyGoalMinutes: prefs.dailyGoalMinutes } : {}),
          }
        : {};

      try {
        const result = await api.auth.googleExchange({
          code: authCode,
          platform: Platform.OS === 'ios' ? 'ios' : 'android',
          ...onboardingPrefs,
        });

        setSession({
          accessToken: result.tokens.accessToken,
          refreshToken: result.tokens.refreshToken,
          user: result.user,
        });
        completeOnboarding();

        await hydrate(result.tokens.accessToken);
        router.replace(ROUTES.today);
      } catch (reason) {
        setBusy(false);
        setError(
          reason instanceof ApiError
            ? reason.message
            : 'Google girişi təsdiqlənmədi. Yenidən cəhd et.'
        );
      }
    };

    void exchange(code);
  }, [code, errorParam, isNew, completeOnboarding, router, setAiQuota, setDashboardSummary, setSession]);

  return (
    <Screen scroll={false}>
      <View style={{ flex: 1, justifyContent: 'center', gap: space.lg }}>
        {busy ? (
          <Card tone="surface">
            <View style={{ alignItems: 'center', gap: space.sm }}>
              <ActivityIndicator color={p.accent} />
              <Txt variant="callout" align="center">
                Google hesabın təsdiqlənir
              </Txt>
              <Txt variant="footnote" tone="secondary" align="center">
                Bir neçə saniyə çəkəcək. Tətbiqi bağlama.
              </Txt>
            </View>
          </Card>
        ) : (
          <Card tone="surface">
            <View style={{ alignItems: 'center', gap: space.sm }}>
              <IconTile icon={ShieldAlert} color={p.negative} size={40} />
              <Txt variant="title3" align="center" accessibilityRole="header">
                Giriş tamamlanmadı
              </Txt>
              <Txt variant="footnote" tone="secondary" align="center">
                {error ?? 'Naməlum xəta baş verdi. Yenidən cəhd et.'}
              </Txt>
            </View>
          </Card>
        )}

        {busy ? null : (
          <Button
            label="Girişə qayıt"
            onPress={() => {
              router.replace(ROUTES.login);
            }}
          />
        )}
      </View>
    </Screen>
  );
}
