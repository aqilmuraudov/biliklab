import type { ReactNode } from 'react';
import type { RefreshControlProps, StyleProp, ViewStyle } from 'react-native';
import { useRef } from 'react';
import { Animated, View } from 'react-native';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTheme } from '../theme/ThemeProvider';
import { space } from '../theme/tokens';
import { Button } from './Button';
import { Mascot } from './Mascot';
import type { MascotMood } from './Mascot';
import { Txt } from './Txt';

/** Alt tab bar-ın tutduğu hündürlük (+ boşluq) — tab ekranlarında scroll sonu üçün. */
export const TAB_BAR_CLEARANCE = 112;

export interface ScreenProps {
  children: ReactNode;
  /** Böyük ekran başlığı (title1). Hero olan ekranlarda verilmir. */
  title?: string;
  /** Başlığın sağındakı element (avatar, ikon düyməsi). */
  headerRight?: ReactNode;
  /** Başlıqdan yuxarıdakı kiçik sətir (tarix, kontekst). */
  eyebrow?: string;
  /** Tab ekranıdırsa scroll sonunda tab bar üçün yer saxlanılır. */
  inTabs?: boolean;
  /** Scroll yoxdursa (test ekranı və s.) false. */
  scroll?: boolean;
  /** Ekranın yuxarı hissəsinə tam en hero (SkyHero) — kənar boşluqsuz. */
  hero?: ReactNode;
  refreshControl?: React.ReactElement<RefreshControlProps>;
  contentStyle?: StyleProp<ViewStyle>;
}

/** Bütün ekranların standart qabığı: təhlükəsiz sahə, kətan fonu, 20px kənar, vahid başlıq. */
export function Screen({
  children,
  title,
  headerRight,
  eyebrow,
  inTabs = false,
  scroll = true,
  hero,
  refreshControl,
  contentStyle,
}: ScreenProps) {
  const { p } = useTheme();
  const insets = useSafeAreaInsets();
  const scrollY = useRef(new Animated.Value(0)).current;

  const header =
    title || headerRight ? (
      <View
        style={{
          flexDirection: 'row',
          alignItems: 'flex-end',
          justifyContent: 'space-between',
          gap: space.sm,
          paddingTop: space.xs,
          marginBottom: space.lg,
        }}
      >
        <View style={{ flex: 1 }}>
          {eyebrow ? (
            <Txt variant="footnote" tone="secondary">
              {eyebrow}
            </Txt>
          ) : null}
          {title ? (
            <Txt variant="title1" accessibilityRole="header">
              {title}
            </Txt>
          ) : null}
        </View>
        {headerRight}
      </View>
    ) : null;

  const body = (
    <View style={[{ paddingHorizontal: space.screen }, contentStyle]}>
      {header}
      {children}
    </View>
  );

  return (
    <SafeAreaView edges={hero ? [] : ['top']} style={{ flex: 1, backgroundColor: p.canvas }}>
      {scroll ? (
        <Animated.ScrollView
          showsVerticalScrollIndicator={false}
          scrollEventThrottle={16}
          onScroll={
            hero
              ? Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], { useNativeDriver: true })
              : undefined
          }
          refreshControl={refreshControl}
          contentContainerStyle={{ paddingBottom: inTabs ? TAB_BAR_CLEARANCE : space.xxl }}
          keyboardShouldPersistTaps="handled"
        >
          {hero}
          {body}
        </Animated.ScrollView>
      ) : (
        <View style={{ flex: 1 }}>
          {hero}
          {body}
        </View>
      )}
      {hero && scroll ? (
        /* Status sətri altında məzmun görünməsin: sürüşdükcə kətan rəngli zolaq yumşaqca çıxır */
        <Animated.View
          pointerEvents="none"
          style={{
            position: 'absolute',
            top: 0,
            left: 0,
            right: 0,
            height: insets.top,
            backgroundColor: p.canvas,
            opacity: scrollY.interpolate({ inputRange: [0, 80], outputRange: [0, 1], extrapolate: 'clamp' }),
          }}
        />
      ) : null}
    </SafeAreaView>
  );
}

/** Boş vəziyyət: məlumat hələ yoxdursa uydurma rəqəm əvəzinə bunu göstər. */
export function EmptyState({
  title,
  body,
  actionLabel,
  onAction,
  mood = 'calm',
  showMascot = true,
}: {
  title: string;
  body?: string;
  actionLabel?: string;
  onAction?: () => void;
  mood?: MascotMood;
  /** Hero-da artıq Tusi varsa ikinci maskot göstərilməsin. */
  showMascot?: boolean;
}) {
  return (
    <View style={{ alignItems: 'center', paddingVertical: space.xxl, gap: space.sm }}>
      {showMascot ? <Mascot mood={mood} size={88} /> : null}
      <Txt variant="title3" align="center">
        {title}
      </Txt>
      {body ? (
        <Txt variant="footnote" tone="secondary" align="center" style={{ maxWidth: 280 }}>
          {body}
        </Txt>
      ) : null}
      {actionLabel && onAction ? (
        <View style={{ alignSelf: 'center', marginTop: space.xs }}>
          <Button label={actionLabel} onPress={onAction} size="md" fullWidth={false} />
        </View>
      ) : null}
    </View>
  );
}
