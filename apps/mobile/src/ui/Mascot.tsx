import type { ReactNode } from 'react';
import { useEffect, useMemo, useRef, useState } from 'react';
import type { StyleProp, ViewStyle } from 'react-native';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Defs, Ellipse, G, LinearGradient, Path, Rect, Stop } from 'react-native-svg';
import { useTheme } from '../theme/ThemeProvider';
import { motion, useReducedMotion } from './motion';

/**
 * Əhval: salam (happy), istirahət (calm), uğur (cheer), düşüncə (think),
 * ruhlandırma (encourage), üzgün — səhv cavab anı (sad).
 */
export type MascotMood = 'happy' | 'calm' | 'cheer' | 'think' | 'encourage' | 'sad';

const BODY = '#F2743A';
const RIM = '#DE6128';
const GOLD = '#FFC531';
const FACE = '#1C1B19';
const CHEEK = '#FF8A6B';

// viewBox 0 0 200 220 — gövdənin mərkəzi və orbit ölçüləri
const CX = 100;
const CY = 118;
const R = 66;
const ORBIT_RX = 92;
const ORBIT_RY = 22;
const ORBIT_CY = 150;
const ORBIT_DEG = -14;
const ORBIT_TILT = (ORBIT_DEG * Math.PI) / 180;
const VB_W = 200;
const VB_H = 220;

const STAR_PATH = 'M12 0 L14.6 9.4 L24 12 L14.6 14.6 L12 24 L9.4 14.6 L0 12 L9.4 9.4 Z';

/** Orbitdəki ulduzun yolu — ellips üzrə nümunə nöqtələri (viewBox vahidlərində). */
const ORBIT_SAMPLES = (() => {
  const n = 36;
  const pts: { x: number; y: number; o: number }[] = [];
  for (let i = 0; i <= n; i++) {
    // t=0 sağda; sin t > 0 → ön yarı (aşağı), sin t < 0 → arxa yarı (yuxarı)
    const t = (i / n) * Math.PI * 2;
    const lx = ORBIT_RX * Math.cos(t);
    const ly = ORBIT_RY * Math.sin(t);
    const x = CX + lx * Math.cos(ORBIT_TILT) - ly * Math.sin(ORBIT_TILT);
    const y = ORBIT_CY + lx * Math.sin(ORBIT_TILT) + ly * Math.cos(ORBIT_TILT);
    const behind = Math.sin(t) < 0;
    const insideBody = Math.hypot(x - CX, y - CY) < R - 2;
    pts.push({ x, y, o: behind && insideBody ? 0 : 1 });
  }
  return pts;
})();
const ORBIT_INPUT = ORBIT_SAMPLES.map((_, i) => i / (ORBIT_SAMPLES.length - 1));

function Arms({ mood, front }: { mood: MascotMood; front: boolean }) {
  const arm = { stroke: RIM, strokeWidth: 14, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, fill: 'none' };

  if (front) {
    // Yalnız "düşüncə" əli gövdənin önündədir (çənəyə toxunur)
    if (mood !== 'think') return null;
    return <Path d="M160 140 Q154 168 128 158" {...arm} />;
  }

  const leftDown = <Path d="M40 132 Q28 148 26 162" {...arm} />;
  const rightDown = <Path d="M160 132 Q172 148 174 162" {...arm} />;

  switch (mood) {
    case 'happy':
      return (
        <G>
          {leftDown}
          <Path d="M158 124 Q178 112 184 92" {...arm} />
        </G>
      );
    case 'cheer':
      return (
        <G>
          <Path d="M42 120 Q24 106 20 84" {...arm} />
          <Path d="M158 120 Q176 106 180 84" {...arm} />
        </G>
      );
    case 'encourage':
      return (
        <G>
          {leftDown}
          <Path d="M160 128 Q178 122 182 104" {...arm} />
          <Circle cx={182} cy={102} r={9} fill={RIM} />
        </G>
      );
    case 'think':
      return leftDown;
    default:
      return (
        <G>
          {leftDown}
          {rightDown}
        </G>
      );
  }
}

function Face({ mood, blink }: { mood: MascotMood; blink: boolean }) {
  const line = { stroke: FACE, strokeWidth: 4, strokeLinecap: 'round' as const, fill: 'none' };
  const lx = 82;
  const rx = 118;
  const ey = mood === 'think' ? 108 : 112;
  const look = mood === 'think' ? 3 : 0;

  let eyes: ReactNode;
  if (mood === 'calm') {
    eyes = (
      <G>
        <Path d={`M${lx - 8} ${ey} Q${lx} ${ey + 7} ${lx + 8} ${ey}`} {...line} />
        <Path d={`M${rx - 8} ${ey} Q${rx} ${ey + 7} ${rx + 8} ${ey}`} {...line} />
      </G>
    );
  } else if (mood === 'cheer') {
    eyes = (
      <G>
        <Path d={`M${lx - 8} ${ey + 3} Q${lx} ${ey - 7} ${lx + 8} ${ey + 3}`} {...line} />
        <Path d={`M${rx - 8} ${ey + 3} Q${rx} ${ey - 7} ${rx + 8} ${ey + 3}`} {...line} />
      </G>
    );
  } else if (blink) {
    eyes = (
      <G>
        <Path d={`M${lx - 6} ${ey + 1} L${lx + 6} ${ey + 1}`} {...line} />
        <Path d={`M${rx - 6} ${ey + 1} L${rx + 6} ${ey + 1}`} {...line} />
      </G>
    );
  } else {
    eyes = (
      <G>
        <Ellipse cx={lx + look} cy={ey} rx={6.5} ry={9} fill={FACE} />
        <Ellipse cx={rx + look} cy={ey} rx={6.5} ry={9} fill={FACE} />
        <Circle cx={lx + look + 2} cy={ey - 3.5} r={2.3} fill="#FFFFFF" />
        <Circle cx={rx + look + 2} cy={ey - 3.5} r={2.3} fill="#FFFFFF" />
      </G>
    );
  }

  if (mood === 'sad' && !blink) {
    eyes = (
      <G>
        <Ellipse cx={lx} cy={ey + 3} rx={6.5} ry={7.5} fill={FACE} />
        <Ellipse cx={rx} cy={ey + 3} rx={6.5} ry={7.5} fill={FACE} />
        <Circle cx={lx + 1.5} cy={ey + 1} r={2.2} fill="#FFFFFF" />
        <Circle cx={rx + 1.5} cy={ey + 1} r={2.2} fill="#FFFFFF" />
      </G>
    );
  }

  let mouth: ReactNode;
  switch (mood) {
    case 'sad':
      mouth = <Path d="M89 142 Q100 132 111 142" {...line} />;
      break;
    case 'cheer':
      mouth = (
        <G>
          <Path d="M86 132 Q100 154 114 132 Z" fill={FACE} />
          <Path d="M93 143 Q100 149 107 143 Q100 139 93 143 Z" fill={CHEEK} />
        </G>
      );
      break;
    case 'calm':
      mouth = <Path d="M92 136 Q100 142 108 136" {...line} />;
      break;
    case 'think':
      mouth = <Path d="M93 138 Q101 135 109 139" {...line} />;
      break;
    case 'encourage':
      mouth = <Path d="M88 133 Q100 145 112 133" {...line} />;
      break;
    default:
      mouth = <Path d="M87 133 Q100 147 113 133" {...line} />;
  }

  return (
    <G>
      <Ellipse cx={68} cy={130} rx={8} ry={5} fill={CHEEK} opacity={0.55} />
      <Ellipse cx={132} cy={130} rx={8} ry={5} fill={CHEEK} opacity={0.55} />
      {mood === 'sad' ? (
        <G>
          <Path d="M72 99 Q80 94 89 99" {...line} strokeWidth={3.5} transform="rotate(-14 80 97)" />
          <Path d="M111 99 Q120 94 128 99" {...line} strokeWidth={3.5} transform="rotate(14 120 97)" />
          <Path d="M127 122 Q131 130 127 134 Q123 130 127 122 Z" fill="#8FD3FF" opacity={0.9} />
        </G>
      ) : null}
      {mood === 'encourage' ? (
        <G>
          <Path d="M74 98 Q82 91 90 96" {...line} strokeWidth={3.5} />
          <Path d="M110 96 Q118 91 126 98" {...line} strokeWidth={3.5} />
        </G>
      ) : null}
      {eyes}
      {mouth}
    </G>
  );
}

/**
 * Tusi — Tusi tətbiqinin maskotu: astrolyabiyadan ilhamlanmış narıncı disk,
 * qızılı halqalar və ətrafında fırlanan ulduz (Nəsirəddin Tusinin rəsədxanasına işarə).
 * Canlıdır: yavaş nəfəs alır, göz qırpır, ulduz orbitdə fırlanır; əhvala görə hərəkət edir.
 */
export function Mascot({ mood = 'happy', size = 120 }: { mood?: MascotMood; size?: number }) {
  const reduce = useReducedMotion();
  const height = size * (VB_H / VB_W);
  const k = size / VB_W;
  const starSize = Math.max(8, size * 0.11);

  const appear = useRef(new Animated.Value(reduce ? 1 : 0)).current;
  const phase = useRef(new Animated.Value(0)).current;
  const orbit = useRef(new Animated.Value(0)).current;
  const [blink, setBlink] = useState(false);

  // Ekrana yumşaq daxil olma
  useEffect(() => {
    if (reduce) {
      appear.setValue(1);
      return;
    }
    Animated.timing(appear, { toValue: 1, ...motion.enter, useNativeDriver: true }).start();
  }, [appear, reduce]);

  // Nəfəs / yellənmə / sevinc sıçrayışı
  useEffect(() => {
    phase.setValue(0);
    if (reduce) return;
    const loop =
      mood === 'cheer'
        ? Animated.loop(
            Animated.sequence([
              Animated.timing(phase, { toValue: 1, duration: 320, easing: Easing.out(Easing.quad), useNativeDriver: true }),
              Animated.timing(phase, { toValue: 0, duration: 420, easing: Easing.bounce, useNativeDriver: true }),
              Animated.delay(1100),
            ]),
          )
        : Animated.loop(
            Animated.sequence([
              Animated.timing(phase, { toValue: 1, ...motion.breathe, useNativeDriver: true }),
              Animated.timing(phase, { toValue: 0, ...motion.breathe, useNativeDriver: true }),
            ]),
          );
    loop.start();
    return () => loop.stop();
  }, [mood, phase, reduce]);

  // Orbitdəki ulduz
  useEffect(() => {
    orbit.setValue(0);
    if (reduce) return;
    const loop = Animated.loop(
      Animated.timing(orbit, {
        toValue: 1,
        duration: mood === 'calm' || mood === 'sad' ? 14000 : 7000,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [mood, orbit, reduce]);

  // Göz qırpma
  useEffect(() => {
    if (reduce || mood === 'calm' || mood === 'cheer') return;
    let closeTimer: ReturnType<typeof setTimeout> | undefined;
    const interval = setInterval(() => {
      setBlink(true);
      closeTimer = setTimeout(() => setBlink(false), 140);
    }, 3800 + Math.round(Math.random() * 1200));
    return () => {
      clearInterval(interval);
      if (closeTimer) clearTimeout(closeTimer);
      setBlink(false);
    };
  }, [mood, reduce]);

  const bodyTransform = useMemo(() => {
    if (mood === 'cheer') {
      return [
        { translateY: phase.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.07] }) },
        { scale: phase.interpolate({ inputRange: [0, 1], outputRange: [1, 1.03] }) },
      ];
    }
    if (mood === 'sad') {
      return [
        { translateY: phase.interpolate({ inputRange: [0, 1], outputRange: [size * 0.01, size * 0.025] }) },
        { scale: phase.interpolate({ inputRange: [0, 1], outputRange: [1, 0.985] }) },
        { rotate: phase.interpolate({ inputRange: [0, 1], outputRange: ['-2deg', '2deg'] }) },
      ];
    }
    const rotate =
      mood === 'think'
        ? phase.interpolate({ inputRange: [0, 1], outputRange: ['-4deg', '-1.5deg'] })
        : mood === 'happy' || mood === 'encourage'
          ? phase.interpolate({ inputRange: [0, 1], outputRange: ['-1.5deg', '1.5deg'] })
          : '0deg';
    return [
      { translateY: phase.interpolate({ inputRange: [0, 1], outputRange: [0, -size * 0.012] }) },
      { scale: phase.interpolate({ inputRange: [0, 1], outputRange: [1, mood === 'calm' ? 1.03 : 1.02] }) },
      { rotate },
    ];
  }, [mood, phase, size]);

  const starStyle = useMemo(
    () => ({
      opacity: orbit.interpolate({ inputRange: ORBIT_INPUT, outputRange: ORBIT_SAMPLES.map((s) => s.o) }),
      transform: [
        { translateX: orbit.interpolate({ inputRange: ORBIT_INPUT, outputRange: ORBIT_SAMPLES.map((s) => s.x * k - starSize / 2) }) },
        { translateY: orbit.interpolate({ inputRange: ORBIT_INPUT, outputRange: ORBIT_SAMPLES.map((s) => s.y * k - starSize / 2) }) },
        { rotate: orbit.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }) },
      ],
    }),
    [k, orbit, starSize],
  );

  const orbitLine = { stroke: GOLD, strokeWidth: 4, strokeLinecap: 'round' as const, fill: 'none' };

  return (
    <Animated.View
      accessible
      accessibilityRole="image"
      accessibilityLabel="Tusi"
      style={{
        width: size,
        height,
        opacity: appear,
        transform: [{ scale: appear.interpolate({ inputRange: [0, 1], outputRange: [0.92, 1] }) }],
      }}
    >
      {/* Kölgə — gövdə ilə birlikdə hərəkət etmir */}
      <Svg width={size} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`} style={{ position: 'absolute' }}>
        <Ellipse cx={CX} cy={206} rx={50} ry={6} fill="#000000" opacity={0.08} />
      </Svg>

      <Animated.View style={{ width: size, height, transform: bodyTransform }}>
        <Svg width={size} height={height} viewBox={`0 0 ${VB_W} ${VB_H}`}>
          {/* Orbitin arxa yarısı */}
          <G transform={`translate(${CX} ${ORBIT_CY}) rotate(${ORBIT_DEG})`}>
            <Path d={`M${-ORBIT_RX} 0 A${ORBIT_RX} ${ORBIT_RY} 0 0 1 ${ORBIT_RX} 0`} {...orbitLine} opacity={0.85} />
          </G>

          {/* Asma halqa (astrolyabiya "taxtı") */}
          <Circle cx={CX} cy={28} r={11} stroke={RIM} strokeWidth={6} fill="none" />
          <Rect x={92} y={36} width={16} height={14} rx={4} fill={RIM} />
          <Rect x={84} y={46} width={32} height={11} rx={5.5} fill={RIM} />

          {/* Ayaqlar və qollar (gövdənin arxasında) */}
          <Rect x={68} y={176} width={26} height={18} rx={9} fill={RIM} />
          <Rect x={106} y={176} width={26} height={18} rx={9} fill={RIM} />
          <Arms mood={mood} front={false} />

          {/* Gövdə */}
          <Circle cx={CX} cy={CY} r={R} fill={BODY} stroke={RIM} strokeWidth={6} />
          <Circle cx={CX} cy={CY} r={55} fill="none" stroke={GOLD} strokeWidth={3} opacity={0.95} />
          <Circle cx={CX} cy={CY} r={47} fill="none" stroke={GOLD} strokeWidth={1.6} opacity={0.6} />
          <G fill={GOLD}>
            <Circle cx={CX} cy={CY - 51} r={4} />
            <Circle cx={CX + 51} cy={CY} r={4} />
            <Circle cx={CX} cy={CY + 51} r={4} />
            <Circle cx={CX - 51} cy={CY} r={4} />
          </G>
          <Path d="M58 80 L60 85 L65 87 L60 89 L58 94 L56 89 L51 87 L56 85 Z" fill={GOLD} opacity={0.9} />
          <Path d="M146 150 L147.5 154 L151.5 155.5 L147.5 157 L146 161 L144.5 157 L140.5 155.5 L144.5 154 Z" fill={GOLD} opacity={0.8} />
          {/* Parıltı qövsü */}
          <Path d="M48 96 A58 58 0 0 1 82 62" stroke="#FFFFFF" strokeWidth={6} strokeLinecap="round" fill="none" opacity={0.35} />

          <Face mood={mood} blink={blink} />
          <Arms mood={mood} front />

          {/* Orbitin ön yarısı */}
          <G transform={`translate(${CX} ${ORBIT_CY}) rotate(${ORBIT_DEG})`}>
            <Path d={`M${ORBIT_RX} 0 A${ORBIT_RX} ${ORBIT_RY} 0 0 1 ${-ORBIT_RX} 0`} {...orbitLine} />
          </G>

          {/* Yuxu "z" */}
          {mood === 'calm' ? (
            <G stroke={RIM} strokeWidth={3.5} strokeLinecap="round" strokeLinejoin="round" fill="none">
              <Path d="M150 52 H162 L150 66 H162" />
              <Path d="M168 34 H176 L168 44 H176" opacity={0.7} />
            </G>
          ) : null}
        </Svg>

        {/* Orbitdə fırlanan ulduz */}
        <Animated.View pointerEvents="none" style={[{ position: 'absolute', left: 0, top: 0, width: starSize, height: starSize }, starStyle]}>
          <Svg width={starSize} height={starSize} viewBox="0 0 24 24">
            <Path d={STAR_PATH} fill={GOLD} stroke={RIM} strokeWidth={1.2} strokeLinejoin="round" />
          </Svg>
        </Animated.View>
      </Animated.View>
    </Animated.View>
  );
}

function DriftLayer({
  children,
  distance,
  duration,
  height,
}: {
  children: ReactNode;
  distance: number;
  duration: number;
  height: number;
}) {
  const reduce = useReducedMotion();
  const x = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    x.setValue(0);
    if (reduce) return;
    const ease = Easing.inOut(Easing.sin);
    const loop = Animated.loop(
      Animated.sequence([
        Animated.timing(x, { toValue: 1, duration, easing: ease, useNativeDriver: true }),
        Animated.timing(x, { toValue: 0, duration, easing: ease, useNativeDriver: true }),
      ]),
    );
    loop.start();
    return () => loop.stop();
  }, [duration, reduce, x]);

  return (
    <Animated.View
      pointerEvents="none"
      style={{
        position: 'absolute',
        left: 0,
        right: 0,
        top: 0,
        height,
        transform: [{ translateX: x.interpolate({ inputRange: [0, 1], outputRange: [0, distance] }) }],
      }}
    >
      {children}
    </Animated.View>
  );
}

/**
 * Səma səhnəsi: yumşaq qradiyent səma + günəş + yavaş sürüşən buludlar, altda Tusi.
 * Bu gün ekranının və onboarding-in "hero" hissəsi.
 */
export function SkyHero({
  height = 280,
  mood = 'happy',
  mascotSize = 120,
  children,
  style,
}: {
  height?: number;
  mood?: MascotMood;
  mascotSize?: number;
  /** Səhnənin üstünə yerləşən element (məs. yuxarı sağda avatar). */
  children?: ReactNode;
  style?: StyleProp<ViewStyle>;
}) {
  const { p } = useTheme();
  const vb = `0 0 360 ${height}`;

  return (
    <View style={[{ height, overflow: 'hidden' }, style]}>
      <Svg width="100%" height="100%" style={{ position: 'absolute' }} preserveAspectRatio="none">
        <Defs>
          <LinearGradient id="sky" x1="0" y1="0" x2="0" y2="1">
            <Stop offset="0" stopColor={p.skyTop} />
            <Stop offset="1" stopColor={p.skyBottom} />
          </LinearGradient>
        </Defs>
        <Rect x="0" y="0" width="100%" height="100%" fill="url(#sky)" />
      </Svg>

      <Svg width="100%" height={height} viewBox={vb} preserveAspectRatio="xMidYMax slice" style={{ position: 'absolute' }}>
        <Circle cx={72} cy={height * 0.36} r={26} fill={p.sun} opacity={0.95} />
      </Svg>

      {/* Uzaq buludlar — daha yavaş */}
      <DriftLayer distance={-14} duration={9000} height={height}>
        <Svg width="100%" height={height} viewBox={vb} preserveAspectRatio="xMidYMax slice">
          <G fill={p.cloud} opacity={0.9}>
            <Ellipse cx={278} cy={height * 0.26} rx={30} ry={11} />
            <Ellipse cx={296} cy={height * 0.22} rx={17} ry={11} />
          </G>
        </Svg>
      </DriftLayer>

      {/* Yaxın buludlar */}
      <DriftLayer distance={18} duration={7000} height={height}>
        <Svg width="100%" height={height} viewBox={vb} preserveAspectRatio="xMidYMax slice">
          <G fill={p.cloud} opacity={0.95}>
            <Ellipse cx={92} cy={height * 0.44} rx={34} ry={14} />
            <Ellipse cx={112} cy={height * 0.4} rx={20} ry={14} />
            <Ellipse cx={250} cy={height * 0.62} rx={40} ry={13} />
            <Ellipse cx={272} cy={height * 0.58} rx={22} ry={13} />
          </G>
        </Svg>
      </DriftLayer>

      <View style={{ position: 'absolute', bottom: 0, left: 0, right: 0, alignItems: 'center' }}>
        <Mascot mood={mood} size={mascotSize} />
      </View>

      {children}
    </View>
  );
}
