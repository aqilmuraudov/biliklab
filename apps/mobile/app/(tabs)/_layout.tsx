import { useEffect, useRef } from 'react';
import type { BottomTabBarProps } from '@react-navigation/bottom-tabs';
import { BlurView } from 'expo-blur';
import { Redirect, Tabs } from 'expo-router';
import { BarChart3, BookOpen, Sun, UserRound } from 'lucide-react-native';
import { Animated, Platform, Pressable, StyleSheet, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { tapFeedback } from '../../src/lib/haptics';
import { ROUTES } from '../../src/lib/routes';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { floatingShadow, radius, space } from '../../src/theme/tokens';
import { Txt } from '../../src/ui';

const TAB_ITEMS: Record<string, { label: string; Icon: typeof Sun }> = {
  index: { label: 'Bu gün', Icon: Sun },
  learn: { label: 'Öyrən', Icon: BookOpen },
  progress: { label: 'İnkişaf', Icon: BarChart3 },
  profile: { label: 'Profil', Icon: UserRound },
};

const ITEM_WIDTH = 76;
const BAR_PADDING = 6;


/** Şüşə effektli üzən tab bar: aktiv bölmənin fonu yumşaq yayla sürüşür. */
function TabBar({ state, navigation }: BottomTabBarProps) {
  const { p, isDark } = useTheme();
  const insets = useSafeAreaInsets();
  const x = useRef(new Animated.Value(state.index * ITEM_WIDTH)).current;

  useEffect(() => {
    Animated.spring(x, {
      toValue: state.index * ITEM_WIDTH,
      damping: 18,
      stiffness: 180,
      mass: 0.8,
      useNativeDriver: true,
    }).start();
  }, [state.index, x]);

  const indicatorStyle = { transform: [{ translateX: x }] };

  return (
    <View
      pointerEvents="box-none"
      style={{ position: 'absolute', left: 0, right: 0, bottom: Math.max(space.sm, insets.bottom), alignItems: 'center' }}
    >
      <View
        accessibilityRole="tablist"
        style={{
          borderRadius: radius.pill,
          overflow: 'hidden',
          borderWidth: 1,
          borderColor: p.tabBarBorder,
          // Android-da elevation şəffaf fonun arxasına tünd kölgə çəkir — şüşə effektini öldürür
          ...(Platform.OS === 'ios' ? floatingShadow(p, isDark) : null),
        }}
      >
        <BlurView
          intensity={Platform.OS === 'ios' ? 50 : 55}
          // Android-da 'dark'/'light' tint-ləri ~50% boya əlavə edir; ultra-nazik material şəffaf qalır
          tint={isDark ? 'systemUltraThinMaterialDark' : Platform.OS === 'ios' ? 'systemUltraThinMaterialLight' : 'default'}
          experimentalBlurMethod="dimezisBlurView"
          blurReductionFactor={2}
          style={StyleSheet.absoluteFill}
        />
        <View style={[StyleSheet.absoluteFill, { backgroundColor: p.tabBar }]} />
        {/* Maye şüşə parıltısı: yuxarı kənarda incə işıq */}
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 16,
            right: 16,
            height: 1,
            backgroundColor: p.glassHighlight,
          }}
        />

        <View style={{ flexDirection: 'row', padding: BAR_PADDING }}>
          <Animated.View
            pointerEvents="none"
            style={[
              {
                position: 'absolute',
                top: BAR_PADDING,
                left: BAR_PADDING,
                width: ITEM_WIDTH,
                height: 56,
                borderRadius: radius.pill,
                backgroundColor: p.tabIndicator,
              },
              indicatorStyle,
            ]}
          />
          {state.routes.map((route, index) => {
            const item = TAB_ITEMS[route.name];
            if (!item) return null;
            const focused = state.index === index;
            const { Icon } = item;

            return (
              <Pressable
                key={route.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: focused }}
                accessibilityLabel={item.label}
                onPress={() => {
                  const event = navigation.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
                  if (!focused && !event.defaultPrevented) {
                    tapFeedback('select');
                    navigation.navigate(route.name);
                  }
                }}
                style={{ width: ITEM_WIDTH, height: 56, alignItems: 'center', justifyContent: 'center', gap: 3 }}
              >
                <Icon size={20} color={focused ? p.accent : p.textSecondary} strokeWidth={focused ? 2.4 : 2} />
                <Txt variant="caption" tone={focused ? 'accent' : 'secondary'}>
                  {item.label}
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </View>
    </View>
  );
}

export default function TabsLayout() {
  const hasHydrated = useAppStore((state) => state.hasHydrated);
  const onboardingCompleted = useAppStore((state) => state.onboardingCompleted);
  const profileSetupRequired = useAppStore((state) => state.user.profileSetupRequired);

  if (hasHydrated && profileSetupRequired) {
    return <Redirect href={ROUTES.profileSetup} />;
  }

  if (hasHydrated && !onboardingCompleted) {
    return <Redirect href={ROUTES.onboarding} />;
  }

  return (
    <Tabs
      tabBar={(props) => <TabBar {...props} />}
      screenOptions={{ headerShown: false, animation: 'shift' }}
    >
      <Tabs.Screen name="index" options={{ title: 'Bu gün' }} />
      <Tabs.Screen name="learn" options={{ title: 'Öyrən' }} />
      <Tabs.Screen name="progress" options={{ title: 'İnkişaf' }} />
      <Tabs.Screen name="profile" options={{ title: 'Profil' }} />
    </Tabs>
  );
}
