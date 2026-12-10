
import { useEffect } from 'react';
import { View } from 'react-native';
import { Stack, useRootNavigationState, useRouter, useSegments } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  Inter_800ExtraBold,
  useFonts,
} from '@expo-google-fonts/inter';
import { api, registerTokenRefreshHandler } from '../src/lib/api';
import { ROUTES } from '../src/lib/routes';
import { useAppStore } from '../src/store/useAppStore';
import { ThemeProvider, useTheme } from '../src/theme/ThemeProvider';
import { palettes } from '../src/theme/tokens';

function RootNavigator() {
  const { isDark, p } = useTheme();
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  const accessToken = useAppStore((state) => state.accessToken);
  const setupStatus = useAppStore((state) => state.user.profileSetupRequired);
  const router = useRouter();
  const segments = useSegments();
  const rootNavigation = useRootNavigationState();
  const currentRoute: string | undefined = segments[0];

  useEffect(() => {
    registerTokenRefreshHandler(async () => {
      const { refreshToken, setSession, setAccessToken } = useAppStore.getState();
      if (!refreshToken) {
        setAccessToken(null);
        return null;
      }
      try {
        const refreshed = await api.auth.refresh(refreshToken);
        setSession({
          accessToken: refreshed.tokens.accessToken,
          refreshToken: refreshed.tokens.refreshToken,
          user: refreshed.user,
        });
        return refreshed.tokens.accessToken;
      } catch {
        setAccessToken(null);
        return null;
      }
    });

    return () => {
      registerTokenRefreshHandler(null);
    };
  }, []);

  useEffect(() => {
    // Refresh profiles persisted by a version that did not have a setup flag.
    if (!hasHydrated || !accessToken || setupStatus !== undefined) return;
    const userId = useAppStore.getState().user.id;
    let active = true;
    void api.auth.me(accessToken).then((profile) => {
      const state = useAppStore.getState();
      if (active && state.accessToken && state.user.id === userId) state.setUserProfile(profile);
    }).catch(() => {
      // Existing offline sessions can continue until profile data can be fetched.
    });
    return () => { active = false; };
  }, [hasHydrated, accessToken, setupStatus]);

  useEffect(() => {
    if (!rootNavigation?.key || !hasHydrated || !accessToken || !setupStatus ||
        currentRoute === 'profile-setup' || currentRoute === 'auth-callback') return;
    router.replace(ROUTES.profileSetup);
  }, [rootNavigation?.key, hasHydrated, accessToken, setupStatus, currentRoute, router]);

  return (
    <>
      <StatusBar style={isDark ? 'light' : 'dark'} />
      <Stack
        screenOptions={{
          headerShown: false,
          contentStyle: { backgroundColor: p.canvas },
          animation: 'slide_from_right',
        }}
      >
      </Stack>
    </>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Inter_800ExtraBold,
  });

  // Şriftlər yüklənənə qədər boş kətan (sistem şriftinə "sıçrayış" olmasın). Xəta olsa sistem şrifti ilə davam edilir.
  if (!fontsLoaded && !fontError) {
    return <View style={{ flex: 1, backgroundColor: palettes.light.canvas }} />;
  }

  return (
    <SafeAreaProvider>
      <ThemeProvider>
        <RootNavigator />
      </ThemeProvider>
    </SafeAreaProvider>
  );
}
