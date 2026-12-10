import { View } from 'react-native';
import { Redirect } from 'expo-router';
import { ROUTES } from '../src/lib/routes';
import { useAppStore } from '../src/store/useAppStore';
import { useTheme } from '../src/theme/ThemeProvider';
import { Mascot, space } from '../src/ui';

/** İlk açılış qapısı: sessiya yüklənənə qədər Tusi gözləyir, sonra Bu gün və ya Onboarding. */
export default function IndexScreen() {
  const { p } = useTheme();
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  const onboardingCompleted = useAppStore((state) => state.onboardingCompleted);
  const profileSetupRequired = useAppStore((state) => state.user.profileSetupRequired);

  if (!hasHydrated) {
    return (
      <View
        style={{
          flex: 1,
          backgroundColor: p.canvas,
          alignItems: 'center',
          justifyContent: 'center',
          gap: space.md,
        }}
      >
        <Mascot mood="calm" size={96} />
      </View>
    );
  }

  return <Redirect href={profileSetupRequired ? ROUTES.profileSetup : onboardingCompleted ? ROUTES.today : ROUTES.onboarding} />;
}
