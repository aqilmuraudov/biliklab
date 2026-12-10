import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import { ArrowLeft, Hand, LogOut, Moon, Sparkles } from 'lucide-react-native';
import { Switch, View } from 'react-native';
import { tapFeedback } from '../src/lib/haptics';
import { ROUTES } from '../src/lib/routes';
import { useAppStore } from '../src/store/useAppStore';
import { usePrefs } from '../src/store/usePrefs';
import type { ThemePreference } from '../src/theme/ThemeProvider';
import { useTheme } from '../src/theme/ThemeProvider';
import { Card, IconButton, IconTile, ListRow, Mascot, Screen, SectionHeader, SegmentedControl, Txt, space } from '../src/ui';

const THEME_OPTIONS: { value: ThemePreference; label: string }[] = [
  { value: 'system', label: 'Sistem' },
  { value: 'light', label: 'Açıq' },
  { value: 'dark', label: 'Qaranlıq' },
];

/** Ayarlar: görünüş, hərəkət, toxunuş, hesab və tətbiq haqqında. Hər ayar real işləyir və cihazda saxlanılır. */
export default function SettingsScreen() {
  const router = useRouter();
  const { p, preference, setPreference } = useTheme();
  const haptics = usePrefs((s) => s.haptics);
  const reduceMotion = usePrefs((s) => s.reduceMotion);
  const setHaptics = usePrefs((s) => s.setHaptics);
  const setReduceMotion = usePrefs((s) => s.setReduceMotion);
  const accessToken = useAppStore((s) => s.accessToken);
  const logout = useAppStore((s) => s.logout);

  const version = Constants.expoConfig?.version ?? '1.7.0';

  const toggle = (value: boolean, onChange: (v: boolean) => void, label: string) => (
    <Switch
      value={value}
      onValueChange={(next) => {
        onChange(next);
        tapFeedback('select');
      }}
      trackColor={{ false: p.control, true: p.accent }}
      thumbColor={p.textOnAccent}
      accessibilityLabel={label}
    />
  );

  return (
    <Screen
      title="Ayarlar"
      headerRight={
        <IconButton icon={<ArrowLeft size={20} color={p.text} />} onPress={() => router.back()} accessibilityLabel="Geri" />
      }
    >
      <SectionHeader title="Görünüş" />
      <Card style={{ gap: space.sm }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
          <IconTile icon={Moon} color={p.accent} size={36} />
          <Txt variant="callout">Tema</Txt>
        </View>
        <SegmentedControl options={THEME_OPTIONS} value={preference} onChange={setPreference} />
        <Txt variant="footnote" tone="tertiary">
          «Sistem» telefonun ayarını izləyir.
        </Txt>
      </Card>

      <View style={{ marginTop: space.xxl }}>
        <SectionHeader title="Hiss" />
        <Card padding={0} style={{ paddingHorizontal: space.md }}>
          <ListRow
            icon={<IconTile icon={Sparkles} color={p.accent} size={36} />}
            title="Animasiyaları azalt"
            subtitle="Keçidlər və hərəkətlər sadələşir"
            trailing={toggle(reduceMotion, setReduceMotion, 'Animasiyaları azalt')}
            divider
          />
          <ListRow
            icon={<IconTile icon={Hand} color={p.accent} size={36} />}
            title="Toxunuş titrəməsi"
            subtitle="Seçim və cavabda yüngül titrəmə"
            trailing={toggle(haptics, setHaptics, 'Toxunuş titrəməsi')}
          />
        </Card>
      </View>

      {accessToken ? (
        <View style={{ marginTop: space.xxl }}>
          <SectionHeader title="Hesab" />
          <Card padding={0} style={{ paddingHorizontal: space.md }}>
            <ListRow title="Profili düzəlt" onPress={() => router.push(ROUTES.profileEdit)} divider />
            <ListRow
              icon={<IconTile icon={LogOut} color={p.negative} size={36} />}
              title="Hesabdan çıx"
              subtitle="Bu cihazdakı giriş silinir"
              onPress={() => {
                logout();
                router.replace(ROUTES.onboarding);
              }}
            />
          </Card>
        </View>
      ) : null}

      <View style={{ marginTop: space.xxl, alignItems: 'center', gap: space.xs }}>
        <Mascot mood="calm" size={52} />
        <View style={{ alignItems: 'center', gap: space.xxs }}>
          <Txt variant="footnote" tone="secondary">
            Tusi, versiya {version}
          </Txt>
          <Txt variant="caption" tone="tertiary">
            DİM Buraxılış imtahanına hazırlıq
          </Txt>
        </View>
      </View>
    </Screen>
  );
}
