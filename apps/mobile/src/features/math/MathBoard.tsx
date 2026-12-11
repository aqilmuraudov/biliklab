import { useEffect, useMemo, useRef, useState } from 'react';
import { Animated, Easing, Pressable, useWindowDimensions, View } from 'react-native';
import Svg, { Line, Polygon } from 'react-native-svg';
import { Minus, Plus, RotateCcw } from 'lucide-react-native';
import { ChalkBoard, ChalkText, Txt, radius, space } from '../../ui';
import { useTheme } from '../../theme/ThemeProvider';
import { tapFeedback } from '../../lib/haptics';

const RANGE = 10;

/* ------------------------------------------------------------------ */
/* Vurma cədvəli — təbaşirlə sətir-sətir yazılan 10×10 cədvəl           */
/* ------------------------------------------------------------------ */

export function MultiplicationBoard() {
  const { p } = useTheme();
  const { width } = useWindowDimensions();
  const [selected, setSelected] = useState<{ row: number; col: number } | null>({ row: 7, col: 8 });
  const [replay, setReplay] = useState(0);

  /** Ekran kənarı (20×2) + taxta çərçivə (8×2) + lövhə boşluğu (16×2). */
  const inner = Math.max(230, Math.min(width - 88, 420));
  /** Sətir/sütun etiketləri üçün bir hücrə və aralarındakı 2px boşluqlar. */
  const cell = Math.floor((inner - (RANGE + 1) * 2) / (RANGE + 1));

  const cells = useMemo(() => Array.from({ length: RANGE * RANGE }, () => new Animated.Value(0)), []);
  const detail = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    cells.forEach((value) => value.setValue(0));
    const animation = Animated.stagger(
      6,
      cells.map((value) =>
        Animated.timing(value, { toValue: 1, duration: 170, easing: Easing.out(Easing.quad), useNativeDriver: true })
      )
    );
    animation.start();
    return () => animation.stop();
  }, [cells, replay]);

  useEffect(() => {
    detail.setValue(0);
    Animated.timing(detail, { toValue: 1, duration: 260, useNativeDriver: true }).start();
  }, [detail, selected?.row, selected?.col]);

  const product = selected ? selected.row * selected.col : 0;

  return (
    <ChalkBoard title="VURMA CƏDVƏLİ">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: space.xs }}>
        <ChalkText variant="footnote" dim>
          Hücrəyə toxun
        </ChalkText>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel="Cədvəli yenidən yaz"
          onPress={() => {
            tapFeedback('select');
            setReplay((value) => value + 1);
          }}
          hitSlop={8}
          style={{ flexDirection: 'row', alignItems: 'center', gap: 4 }}
        >
          <RotateCcw size={14} color={p.chalkDim} />
          <Txt variant="caption" color={p.chalkDim}>
            YENİDƏN
          </Txt>
        </Pressable>
      </View>

      <View style={{ gap: 2, alignSelf: 'center' }}>
        <View style={{ flexDirection: 'row', gap: 2, marginLeft: cell + 2 }}>
          {Array.from({ length: RANGE }).map((_, index) => (
            <View key={`h${index}`} style={{ width: cell, alignItems: 'center' }}>
              <Txt variant="caption" color={p.chalkDim} tabular>
                {index + 1}
              </Txt>
            </View>
          ))}
        </View>

        {Array.from({ length: RANGE }).map((_, rowIndex) => (
          <View key={`r${rowIndex}`} style={{ flexDirection: 'row', gap: 2, alignItems: 'center' }}>
            <View style={{ width: cell, alignItems: 'center' }}>
              <Txt variant="caption" color={p.chalkDim} tabular>
                {rowIndex + 1}
              </Txt>
            </View>

            {Array.from({ length: RANGE }).map((_, colIndex) => {
              const index = rowIndex * RANGE + colIndex;
              const isSelected = selected?.row === rowIndex + 1 && selected?.col === colIndex + 1;

              return (
                <Animated.View
                  key={`c${colIndex}`}
                  style={{
                    opacity: cells[index],
                    transform: [
                      { translateY: cells[index].interpolate({ inputRange: [0, 1], outputRange: [6, 0] }) },
                    ],
                  }}
                >
                  <Pressable
                    accessibilityRole="button"
                    accessibilityLabel={`${rowIndex + 1} vur ${colIndex + 1} bərabərdir ${(rowIndex + 1) * (colIndex + 1)}`}
                    onPress={() => {
                      tapFeedback('select');
                      setSelected({ row: rowIndex + 1, col: colIndex + 1 });
                    }}
                    style={{
                      width: cell,
                      height: cell,
                      borderRadius: 6,
                      alignItems: 'center',
                      justifyContent: 'center',
                      backgroundColor: isSelected ? p.chalkAccent : 'transparent',
                      borderWidth: isSelected ? 0 : 0.5,
                      borderColor: p.chalkDim,
                    }}
                  >
                    <Txt variant="caption" color={isSelected ? p.board : p.chalk} tabular>
                      {(rowIndex + 1) * (colIndex + 1)}
                    </Txt>
                  </Pressable>
                </Animated.View>
              );
            })}
          </View>
        ))}
      </View>

      {selected ? (
        <Animated.View style={{ opacity: detail, marginTop: space.xs, gap: space.xs }}>
          <ChalkText variant="title2" align="center">
            {selected.row} × {selected.col} = {product}
          </ChalkText>
          <ChalkText variant="footnote" dim align="center">
            Tərsinə də eynidir: {selected.col} × {selected.row} = {product}
          </ChalkText>

          <View style={{ alignItems: 'center', marginTop: space.xxs }}>
            <View style={{ gap: 3 }}>
              {Array.from({ length: selected.row }).map((_, rowIndex) => (
                <View key={`d${rowIndex}`} style={{ flexDirection: 'row', gap: 3 }}>
                  {Array.from({ length: selected.col }).map((_, dotIndex) => (
                    <View
                      key={`p${dotIndex}`}
                      style={{
                        width: Math.max(4, Math.min(7, Math.floor(150 / (selected.col * 2)))),
                        height: Math.max(4, Math.min(7, Math.floor(150 / (selected.col * 2)))),
                        borderRadius: radius.pill,
                        backgroundColor: p.chalkAccent,
                        opacity: rowIndex % 2 === 0 ? 1 : 0.7,
                      }}
                    />
                  ))}
                </View>
              ))}
            </View>
          </View>

          <ChalkText variant="caption" dim align="center">
            {selected.row} sətir, hər sətirdə {selected.col} nöqtə: cəmi {product}
          </ChalkText>
        </Animated.View>
      ) : null}
    </ChalkBoard>
  );
}

/* ------------------------------------------------------------------ */
/* Tənlik tərəzisi — x-i elə seç ki, iki tərəf bərabər olsun            */
/* ------------------------------------------------------------------ */

export function BalanceBoard() {
  const { p } = useTheme();
  const [a, setA] = useState(3);
  const [b, setB] = useState(2);
  const [x, setX] = useState(2);
  const [target, setTarget] = useState(17);

  const left = a * x + b;
  const balanced = left === target;
  const lean = balanced ? 0 : left < target ? 6 : -6;
  const angle = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.timing(angle, {
      toValue: lean,
      duration: 320,
      easing: Easing.out(Easing.quad),
      useNativeDriver: true,
    }).start();
  }, [angle, lean]);

  const rotate = angle.interpolate({ inputRange: [-6, 6], outputRange: ['-6deg', '6deg'] });
  const counterRotate = angle.interpolate({ inputRange: [-6, 6], outputRange: ['6deg', '-6deg'] });

  const reset = () => {
    tapFeedback('select');
    setA(3);
    setB(2);
    setX(2);
    setTarget(17);
  };

  return (
    <ChalkBoard title="TƏNLİK TƏRƏZİSİ">
      <View style={{ flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between' }}>
        <ChalkText variant="footnote" dim>
          x-i dəyiş, tərəzi balansla
        </ChalkText>
        <Pressable accessibilityRole="button" accessibilityLabel="Sıfırla" onPress={reset} hitSlop={8}>
          <RotateCcw size={14} color={p.chalkDim} />
        </Pressable>
      </View>

      <ChalkText variant="title2" align="center">
        {a}x + {b} = {target}
      </ChalkText>

      <View style={{ height: 132 }}>
        <Animated.View
          style={{
            position: 'absolute',
            top: 12,
            left: 60,
            right: 60,
            height: 4,
            borderRadius: 2,
            backgroundColor: p.chalkDim,
            transform: [{ rotate }],
          }}
        >
          {(['left', 'right'] as const).map((side) => (
            <Animated.View
              key={side}
              style={{
                position: 'absolute',
                top: 0,
                width: 92,
                alignItems: 'center',
                [side]: -46,
                transform: [{ rotate: counterRotate }],
              }}
            >
              <View style={{ width: 1.5, height: 16, backgroundColor: p.chalkDim }} />
              <View
                style={{
                  width: 92,
                  borderRadius: 10,
                  borderWidth: 1.2,
                  borderColor: p.chalkDim,
                  paddingVertical: 4,
                  paddingHorizontal: 4,
                  gap: 3,
                  alignItems: 'center',
                  backgroundColor: p.board,
                }}
              >
                <ChalkText variant="caption" dim>
                  {side === 'left' ? `${a}x + ${b}` : `${target}`}
                </ChalkText>

                <View style={{ flexDirection: 'row', gap: 2, flexWrap: 'wrap', justifyContent: 'center' }}>
                  {side === 'left'
                    ? [
                        ...Array.from({ length: a }).map((_, index) => (
                          <View
                            key={`x${index}`}
                            style={{
                              width: 15,
                              height: 15,
                              borderRadius: 3,
                              borderWidth: 1,
                              borderColor: p.chalk,
                              alignItems: 'center',
                              justifyContent: 'center',
                            }}
                          >
                            <Txt variant="caption" color={p.chalk}>
                              x
                            </Txt>
                          </View>
                        )),
                        ...Array.from({ length: Math.min(b, 10) }).map((_, index) => (
                          <View
                            key={`u${index}`}
                            style={{
                              width: 6,
                              height: 6,
                              borderRadius: 1.5,
                              backgroundColor: p.chalkDim,
                              alignSelf: 'center',
                            }}
                          />
                        )),
                      ]
                    : Array.from({ length: Math.min(target, 40) }).map((_, index) => (
                        <View
                          key={`t${index}`}
                          style={{
                            width: 6,
                            height: 6,
                            borderRadius: 1.5,
                            backgroundColor: balanced ? p.chalkAccent : p.chalkDim,
                          }}
                        />
                      ))}
                </View>
              </View>
            </Animated.View>
          ))}
        </Animated.View>

        <View style={{ position: 'absolute', top: 20, left: 0, right: 0, alignItems: 'center' }}>
          <Svg width={54} height={34} viewBox="0 0 54 34">
            <Polygon points="27,0 4,32 50,32" fill={p.chalkDim} opacity={0.5} />
            <Line x1={27} y1={0} x2={27} y2={6} stroke={p.chalkDim} strokeWidth={2} />
          </Svg>
        </View>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center' }}>
        <Stepper
          label="x"
          value={x}
          onChange={(next) => {
            tapFeedback('select');
            setX(next);
          }}
          min={0}
          max={12}
        />
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.md }}>
        <Stepper label="əmsal" value={a} onChange={setA} min={2} max={5} small />
        <Stepper label="sərbəst" value={b} onChange={setB} min={0} max={9} small />
        <Stepper label="nəticə" value={target} onChange={setTarget} min={2} max={48} small />
      </View>

      <View style={{ alignItems: 'center', gap: 2 }}>
        <ChalkText variant="title3" align="center" accent={balanced}>
          {balanced
            ? `Balansdır: x = ${x}`
            : left < target
              ? `Sol tərəf yüngüldür: ${left} < ${target}`
              : `Sol tərəf ağırdır: ${left} > ${target}`}
        </ChalkText>
        <ChalkText variant="caption" dim align="center">
          {a} × {x} + {b} = {left}
        </ChalkText>
      </View>
    </ChalkBoard>
  );
}

function Stepper({
  label,
  value,
  onChange,
  min,
  max,
  step = 1,
  small = false,
}: {
  label: string;
  value: number;
  onChange: (next: number) => void;
  min: number;
  max: number;
  step?: number;
  small?: boolean;
}) {
  const { p } = useTheme();
  const size = small ? 26 : 32;

  return (
    <View style={{ alignItems: 'center', gap: 4 }}>
      <ChalkText variant="caption" dim>
        {label}
      </ChalkText>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label} azalt`}
          disabled={value <= min}
          onPress={() => onChange(Math.max(min, value - step))}
          style={{
            width: size,
            height: size,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: p.chalkDim,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: value <= min ? 0.35 : 1,
          }}
        >
          <Minus size={small ? 12 : 15} color={p.chalk} />
        </Pressable>
        <Txt variant={small ? 'callout' : 'title2'} color={p.chalk} tabular>
          {value}
        </Txt>
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`${label} artır`}
          disabled={value >= max}
          onPress={() => onChange(Math.min(max, value + step))}
          style={{
            width: size,
            height: size,
            borderRadius: radius.pill,
            borderWidth: 1,
            borderColor: p.chalkDim,
            alignItems: 'center',
            justifyContent: 'center',
            opacity: value >= max ? 0.35 : 1,
          }}
        >
          <Plus size={small ? 12 : 15} color={p.chalk} />
        </Pressable>
      </View>
    </View>
  );
}

/* ------------------------------------------------------------------ */
/* Faiz zolağı — məbləğin faizini gözlə gör                        */
/* ------------------------------------------------------------------ */

export function PercentBoard() {
  const { p } = useTheme();
  const [total, setTotal] = useState(250);
  const [percent, setPercent] = useState(20);

  const fill = useRef(new Animated.Value(percent / 100)).current;

  useEffect(() => {
    Animated.timing(fill, {
      toValue: percent / 100,
      duration: 320,
      easing: Easing.out(Easing.quad),
      useNativeDriver: false,
    }).start();
  }, [fill, percent]);

  const value = (total * percent) / 100;
  const shown = Math.round(value * 100) / 100;

  return (
    <ChalkBoard title="FAİZ ZOLAĞI">
      <ChalkText variant="footnote" dim>
        Zolağın nə qədərinin boyandığına bax
      </ChalkText>

      <ChalkText variant="title2" align="center">
        {total}-in {percent}%-i = {shown}
      </ChalkText>

      <View
        style={{
          height: 54,
          borderRadius: radius.sm,
          borderWidth: 1.5,
          borderColor: p.chalkDim,
          overflow: 'hidden',
          flexDirection: 'row',
        }}
      >
        {Array.from({ length: 10 }).map((_, index) => (
          <View
            key={index}
            style={{
              flex: 1,
              borderRightWidth: index === 9 ? 0 : 1,
              borderRightColor: p.chalkDim,
            }}
          />
        ))}
        <Animated.View
          style={{
            position: 'absolute',
            left: 0,
            top: 0,
            bottom: 0,
            width: fill.interpolate({ inputRange: [0, 1], outputRange: ['0%', '100%'] }),
            backgroundColor: p.chalkAccent,
            opacity: 0.85,
          }}
        />
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
        <ChalkText variant="caption" dim>
          0
        </ChalkText>
        <ChalkText variant="caption" dim>
          {percent}% = {shown}
        </ChalkText>
        <ChalkText variant="caption" dim>
          {total}
        </ChalkText>
      </View>

      <View style={{ alignItems: 'center', gap: 2 }}>
        <ChalkText variant="title3" align="center">
          {total} × {percent} ÷ 100
        </ChalkText>
        <ChalkText variant="footnote" dim align="center">
          Əvvəlcə 1%-i tap, sonra {percent}-ə vur
        </ChalkText>
      </View>

      <View style={{ flexDirection: 'row', justifyContent: 'center', gap: space.md }}>
        <Stepper label="məbləğ" value={total} onChange={setTotal} min={50} max={1000} step={25} small />
        <Stepper label="faiz" value={percent} onChange={setPercent} min={5} max={95} step={5} small />
      </View>
    </ChalkBoard>
  );
}
