import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { ArrowLeft, ShieldAlert } from 'lucide-react-native';
import { ApiError, api } from '../../src/lib/api';
import { ROUTES } from '../../src/lib/routes';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { Button, Card, IconButton, IconTile, Mascot, Txt, space } from '../../src/ui';
import { TextField } from '../../src/features/forms/TextField';

/** Hesaba giriş: e-poçt, telefon və ya BL-XXXXX şagird kodu ilə. */
export default function LoginScreen() {
  const { p } = useTheme();
  const router = useRouter();

  const setSession = useAppStore((state) => state.setSession);
  const setDashboardSummary = useAppStore((state) => state.setDashboardSummary);
  const setAiQuota = useAppStore((state) => state.setAiQuota);
  const setParentLinkStatus = useAppStore((state) => state.setParentLinkStatus);

  const [identifier, setIdentifier] = useState('');
  const [password, setPassword] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lockedOut, setLockedOut] = useState(false);
  const [googleBusy, setGoogleBusy] = useState(false);
  const [googleNotice, setGoogleNotice] = useState<string | null>(null);

  const hydrate = async (accessToken: string) => {
    const [summary, quota, parent] = await Promise.allSettled([
      api.dashboard.summary(accessToken),
      api.ai.quota(accessToken),
      api.parent.status(accessToken),
    ]);
    if (summary.status === 'fulfilled') setDashboardSummary(summary.value);
    if (quota.status === 'fulfilled') setAiQuota(quota.value);
    if (parent.status === 'fulfilled') setParentLinkStatus(parent.value);
  };

  const signIn = async () => {
    if (identifier.trim().length < 3) {
      setError('E-poçt, telefon və ya şagird kodunu yaz.');
      return;
    }
    if (password.length < 6) {
      setError('Şifrə ən azı 6 simvol olmalıdır.');
      return;
    }

    setBusy(true);
    setError(null);
    setLockedOut(false);

    try {
      const result = await api.auth.login({
        identifier: identifier.trim(),
        password,
        platform: Platform.OS === 'ios' ? 'ios' : 'android',
      });

      setSession({
        accessToken: result.tokens.accessToken,
        refreshToken: result.tokens.refreshToken,
        user: result.user,
      });

      void hydrate(result.tokens.accessToken);
      router.replace(ROUTES.today);
    } catch (reason) {
      if (reason instanceof ApiError && (reason.status === 429 || reason.code === 'TOO_MANY_LOGIN_ATTEMPTS')) {
        setLockedOut(true);
        setError(reason.message);
      } else {
        setError(reason instanceof ApiError ? reason.message : 'Giriş alınmadı. Yenidən cəhd et.');
      }
    } finally {
      setBusy(false);
    }
  };

  const startGoogle = async () => {
    if (googleBusy) return;
    setGoogleBusy(true);
    setGoogleNotice(null);
    setLockedOut(false);
    setError(null);

    try {
      const status = await api.auth.googleStatus();
      if (!status.configured) {
        setGoogleNotice('Google ilə giriş tezliklə aktiv olacaq');
        return;
      }

      const opened = await Linking.openURL(api.auth.googleStartUrl('biliklab://auth-callback'));
      if (!opened) {
        setGoogleNotice('Brauzer açılmadı. Yenidən cəhd et.');
      }
    } catch (reason) {
      setGoogleNotice(
        reason instanceof ApiError ? reason.message : 'Google ilə giriş mümkün olmadı. Yenidən cəhd et.'
      );
    } finally {
      setGoogleBusy(false);
    }
  };

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View style={{ paddingHorizontal: space.screen, paddingTop: space.xs }}>
          <IconButton
            icon={<ArrowLeft size={18} color={p.text} />}
            onPress={() => router.back()}
            accessibilityLabel="Geri"
          />
        </View>

        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: space.screen,
            paddingTop: space.md,
            paddingBottom: space.xxl,
            gap: space.lg,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <View style={{ alignItems: 'center', gap: space.xs }}>
            <Mascot mood="happy" size={80} />
            <Txt variant="title1" align="center" accessibilityRole="header">
              Xoş qayıtdın
            </Txt>
            <Txt variant="footnote" tone="secondary" align="center">
              E-poçt, telefon və ya şagird kodunla (BL-XXXXX) daxil ol.
            </Txt>
          </View>

          <TextField
            label="E-poçt, telefon və ya BL-XXXXX"
            value={identifier}
            onChangeText={setIdentifier}
            placeholder="ad@example.com"
            autoCapitalize="none"
            autoComplete="username"
            accessibilityLabel="E-poçt, telefon və ya şagird kodu"
          />

          <TextField
            label="Şifrə"
            value={password}
            onChangeText={setPassword}
            placeholder="Şifrən"
            secure
            autoCapitalize="none"
            error={lockedOut ? null : error}
            accessibilityLabel="Şifrə"
            onSubmitEditing={() => void signIn()}
            returnKeyType="go"
          />

          {lockedOut && error ? (
            <Card tone="surface">
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <IconTile icon={ShieldAlert} color={p.negative} size={36} />
                <View style={{ flex: 1, gap: 2 }}>
                  <Txt variant="callout">Giriş müvəqqəti məhdudlaşdırılıb</Txt>
                  <Txt variant="footnote" tone="secondary">
                    {error}
                  </Txt>
                </View>
              </View>
            </Card>
          ) : null}

          <View style={{ marginTop: space.xs, gap: space.xs }}>
            <Button label="Daxil ol" onPress={() => void signIn()} loading={busy} />
            <Button
              label="Google ilə daxil ol"
              variant="secondary"
              onPress={() => void startGoogle()}
              loading={googleBusy}
            />
            {googleNotice ? (
              <Txt variant="footnote" tone="secondary" align="center">
                {googleNotice}
              </Txt>
            ) : null}
            <Button
              label="Hesabın yoxdur? Qeydiyyatdan keç"
              variant="ghost"
              onPress={() => router.replace(ROUTES.register)}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
