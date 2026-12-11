import type { ReactNode } from 'react';
import { useEffect, useRef } from 'react';
import { Animated, Easing, Pressable, View } from 'react-native';
import { useTheme } from '../theme/ThemeProvider';
import { radius, shade, withAlpha } from '../theme/tokens';
import { motion, useReducedMotion } from './motion';
import { Txt } from './Txt';

/** Yol düyününün vəziyyəti — Duolingo tipli tərəqqi yolu. */
export type PathNodeState = 'done' | 'current' | 'open' | 'locked';

export interface PathNodeProps {
  state: PathNodeState;
  /** Fənn rəngi — `done` halında yaşıl üstünlük təşkil edir. */
  color: string;
  /** Düyün diametri. */
  size?: number;
  icon: ReactNode;
  onPress: () => void;
  accessibilityLabel: string;
  /** Cari düyün üçün nəbz halqası (default: true). */
  pulse?: boolean;
}

const EDGE = 7;

/**
 * Tərəqqi yolundakı bir düyün: 3D alt kənar, nəbz halqası və toxunuş geri cavabı.
 * Ölçü və rəng yalnız tokenlərdən gəlir.
 */
export function PathNode({
  state,
  color,
  size = 84,
  icon,
  onPress,
  accessibilityLabel,
  pulse = true,
}: PathNodeProps) {
  const { p } = useTheme();
  const reduce = useReducedMotion();
  const halo = useRef(new Animated.Value(0)).current;

  const faceColor =
    state === 'done' ? p.positive : state === 'locked' ? withAlpha(color, 0.16) : color;
  const edgeColor =
    state === 'locked' ? withAlpha(color, 0.1) : shade(faceColor, -0.24);
  const borderColor =
    state === 'locked'
      ? withAlpha(color, 0.32)
      : withAlpha(p.textOnAccent, 0.22);

  useEffect(() => {
    if (!pulse || state !== 'current' || reduce) {
      halo.setValue(0);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(halo, { toValue: 1, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
        Animated.timing(halo, { toValue: 0, duration: 1400, easing: Easing.inOut(Easing.sin), useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [halo, pulse, reduce, state]);

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ disabled: state === 'locked' }}
      onPress={onPress}
      style={{ width: size, height: size + EDGE }}
    >
      {({ pressed }) => (
        <View style={{ width: size, height: size + EDGE }}>
          {state === 'current' ? (
            <Animated.View
              pointerEvents="none"
              style={{
                position: 'absolute',
                top: -12,
                left: -12,
                width: size + 24,
                height: size + 24,
                borderRadius: radius.pill,
                backgroundColor: withAlpha(color, 0.16),
                opacity: halo.interpolate({ inputRange: [0, 1], outputRange: [0.35, 1] }),
                transform: [{ scale: halo.interpolate({ inputRange: [0, 1], outputRange: [0.94, 1.06] }) }],
              }}
            />
          ) : null}

          {/* 3D alt kənar */}
          <View
            style={{
              position: 'absolute',
              top: EDGE,
              left: 0,
              width: size,
              height: size,
              borderRadius: radius.pill,
              backgroundColor: edgeColor,
            }}
          />

          {/* Üz */}
          <Animated.View
            style={{
              width: size,
              height: size,
              borderRadius: radius.pill,
              backgroundColor: faceColor,
              alignItems: 'center',
              justifyContent: 'center',
              borderWidth: state === 'locked' ? 1.5 : 2,
              borderColor,
              transform: [{ translateY: pressed ? EDGE - 2 : 0 }],
            }}
          >
            {icon}
          </Animated.View>
        </View>
      )}
    </Pressable>
  );
}

/** Cari düyünün üstündə üzən "BAŞLA" işarəsi. */
export function PathStartBadge({ color, label = 'BAŞLA' }: { color: string; label?: string }) {
  const { p } = useTheme();
  const reduce = useReducedMotion();
  const bounce = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (reduce) {
      bounce.setValue(0.5);
      return;
    }
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(bounce, { toValue: 1, ...motion.breathe, useNativeDriver: true }),
        Animated.timing(bounce, { toValue: 0, ...motion.breathe, useNativeDriver: true }),
      ])
    );
    loop.start();
    return () => loop.stop();
  }, [bounce, reduce]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        alignSelf: 'center',
        paddingHorizontal: 12,
        paddingVertical: 5,
        borderRadius: radius.pill,
        backgroundColor: color,
        transform: [{ translateY: bounce.interpolate({ inputRange: [0, 1], outputRange: [0, -4] }) }],
        shadowColor: p.shadow,
        shadowOffset: { width: 0, height: 4 },
        shadowOpacity: 0.18,
        shadowRadius: 8,
        elevation: 4,
      }}
    >
      <Txt variant="caption" tone="onAccent">
        {label}
      </Txt>
    </Animated.View>
  );
}
