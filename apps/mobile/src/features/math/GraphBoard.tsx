import { useState } from 'react';
import { Pressable, View } from 'react-native';
import Svg, { Circle, Line, Path } from 'react-native-svg';
import { ChalkBoard, ChalkText, Txt, radius, space } from '../../ui';
import { useTheme } from '../../theme/ThemeProvider';
import { Stepper } from './Stepper';

export type GraphKind = 'linear' | 'quadratic';

const X_MIN = -6;
const X_MAX = 6;
const Y_MIN = -8;
const Y_MAX = 8;
const W = 320;
const H = 220;

const px = (x: number) => ((x - X_MIN) / (X_MAX - X_MIN)) * W;
const py = (y: number) => H - ((y - Y_MIN) / (Y_MAX - Y_MIN)) * H;

/** Azərbaycan yazısı: onluq ayırıcı vergül, mənfi işarəsi tipoloji. */
function fmt(value: number): string {
  const rounded = Math.round(value * 100) / 100;
  const text = Number.isInteger(rounded)
    ? String(Math.abs(rounded))
    : String(Math.abs(rounded)).replace('.', ',');
  return `${rounded < 0 ? '−' : ''}${text}`;
}

function term(coefficient: number, suffix: string, first: boolean): string {
  if (coefficient === 0) return '';
  const sign = coefficient < 0 ? '−' : '+';
  const abs = Math.abs(coefficient);
  const number = abs === 1 && suffix ? '' : String(abs);
  return `${first ? '' : ' '}${first ? (coefficient < 0 ? '−' : '') : `${sign} `}${number}${suffix}`;
}

function formatEquation(kind: GraphKind, a: number, b: number, c: number): string {
  if (kind === 'linear') {
    const first = a === 0 ? '' : term(a, 'x', true);
    const second = b === 0 ? '' : term(b, '', first === '');
    return `y = ${first}${second}`.replace(/=\s+$/, '= 0');
  }
  const first = term(a, 'x²', true);
  const second = term(b, 'x', first === '');
  const third = term(c, '', first === '' && second === '');
  return `y = ${first}${second}${third}`;
}

/**
 * Funksiya qrafiki: düz xətt və parabola, slayderlərlə canlı.
 * Təpə nöqtəsi və köklər hesablanır — DİM-in funksiya suallarının əsası.
 */
export function GraphBoard({
  initial,
}: {
  initial?: { kind?: GraphKind; a?: number; b?: number; c?: number };
}) {
  const { p } = useTheme();
  const [kind, setKind] = useState<GraphKind>(initial?.kind ?? 'quadratic');
  /** Sualdan gələn əmsallar stepper aralığından kənara çıxmasın. */
  const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));
  const [a, setA] = useState(clamp(initial?.a ?? 1, -5, 5));
  const [b, setB] = useState(clamp(initial?.b ?? -2, -10, 10));
  const [c, setC] = useState(clamp(initial?.c ?? -3, -20, 20));

  const effectiveA = kind === 'quadratic' && a === 0 ? 1 : a;

  const f = (x: number) =>
    kind === 'linear' ? effectiveA * x + b : effectiveA * x * x + b * x + c;

  let d = '';
  let penDown = false;
  for (let x = X_MIN; x <= X_MAX + 0.0001; x += 0.05) {
    const y = f(x);
    if (!Number.isFinite(y) || y < Y_MIN || y > Y_MAX) {
      penDown = false;
      continue;
    }
    d += `${penDown ? 'L' : 'M'}${px(x).toFixed(2)} ${py(y).toFixed(2)} `;
    penDown = true;
  }

  const vertexX = kind === 'quadratic' ? -b / (2 * effectiveA) : 0;
  const vertexY = kind === 'quadratic' ? f(vertexX) : 0;
  const disc = kind === 'quadratic' ? b * b - 4 * effectiveA * c : 0;
  const roots =
    kind === 'quadratic' && disc >= 0
      ? [(-b - Math.sqrt(disc)) / (2 * effectiveA), (-b + Math.sqrt(disc)) / (2 * effectiveA)]
      : [];
  const rootText = roots.length > 0 ? roots.map((value) => fmt(value)).join(' və ') : 'həqiqi kök yoxdur';

  const toggle = (next: GraphKind) => {
    setKind(next);
    if (next === 'quadratic' && a === 0) setA(1);
  };

  return (
    <ChalkBoard title="FUNKSİYA QRAFİKİ">
      <View style={{ flexDirection: 'row', gap: space.xs }}>
        {(['linear', 'quadratic'] as const).map((option) => {
          const active = kind === option;
          return (
            <Pressable
              key={option}
              accessibilityRole="button"
              accessibilityState={{ selected: active }}
              onPress={() => toggle(option)}
              style={{
                flex: 1,
                paddingVertical: 6,
                borderRadius: radius.pill,
                borderWidth: 1,
                borderColor: active ? p.chalkAccent : p.chalkDim,
                backgroundColor: active ? p.chalkAccent : 'transparent',
                alignItems: 'center',
              }}
            >
              <Txt variant="caption" color={active ? p.board : p.chalkDim}>
                {option === 'linear' ? 'DÜZ XƏTT' : 'PARABOLA'}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      <ChalkText variant="title3" align="center">
        {formatEquation(kind, effectiveA, b, c)}
      </ChalkText>

      <View style={{ alignItems: 'center' }}>
        <Svg width="100%" height={H} viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid meet">
          {/* Tor */}
          {Array.from({ length: 7 }).map((_, index) => {
            const value = X_MIN + index * 2;
            return (
              <Line
                key={`v${index}`}
                x1={px(value)}
                y1={0}
                x2={px(value)}
                y2={H}
                stroke={p.chalkDim}
                strokeWidth={0.4}
                opacity={0.25}
              />
            );
          })}
          {Array.from({ length: 9 }).map((_, index) => {
            const value = Y_MIN + index * 2;
            return (
              <Line
                key={`h${index}`}
                x1={0}
                y1={py(value)}
                x2={W}
                y2={py(value)}
                stroke={p.chalkDim}
                strokeWidth={0.4}
                opacity={0.25}
              />
            );
          })}

          {/* Oxlar */}
          <Line x1={0} y1={py(0)} x2={W} y2={py(0)} stroke={p.chalkDim} strokeWidth={1.2} />
          <Line x1={px(0)} y1={0} x2={px(0)} y2={H} stroke={p.chalkDim} strokeWidth={1.2} />

          {/* Qrafik */}
          <Path d={d} stroke={p.chalkAccent} strokeWidth={2.4} fill="none" strokeLinecap="round" />

          {/* Köklər */}
          {roots.map((root, index) =>
            root >= X_MIN && root <= X_MAX ? (
              <Circle key={`r${index}`} cx={px(root)} cy={py(0)} r={3.5} fill={p.chalk} />
            ) : null
          )}

          {/* Təpə nöqtəsi */}
          {kind === 'quadratic' && vertexX >= X_MIN && vertexX <= X_MAX && vertexY >= Y_MIN && vertexY <= Y_MAX ? (
            <Circle cx={px(vertexX)} cy={py(vertexY)} r={4} fill={p.chalk} opacity={0.9} />
          ) : null}
        </Svg>
      </View>

      <View style={{ alignItems: 'center', gap: 2 }}>
        {kind === 'quadratic' ? (
          <>
            <ChalkText variant="footnote" dim>
              Təpə: ({fmt(vertexX)}, {fmt(vertexY)})
            </ChalkText>
            <ChalkText variant="footnote" dim>
              Köklər: {rootText}
            </ChalkText>
          </>
        ) : (
          <ChalkText variant="footnote" dim>
            {b === 0 ? 'Başlanğıcdan keçir' : `y oxunu ${fmt(b)} nöqtəsində kəsir`}
          </ChalkText>
        )}
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.md }}>
        <Stepper label="a" value={a} onChange={setA} min={-5} max={5} small />
        <Stepper label="b" value={b} onChange={setB} min={-10} max={10} small />
        {kind === 'quadratic' ? (
          <Stepper label="c" value={c} onChange={setC} min={-20} max={20} small />
        ) : null}
      </View>

      <ChalkText variant="caption" dim align="center">
        {kind === 'quadratic'
          ? 'a böyüdükcə parabola daralır, a mənfi olanda təpə aşağı baxır'
          : 'a mailliyi, b y oxunu kəsdiyi nöqtəni dəyişir'}
      </ChalkText>
    </ChalkBoard>
  );
}
