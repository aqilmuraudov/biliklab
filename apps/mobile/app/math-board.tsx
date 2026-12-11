import { useState } from 'react';
import { View } from 'react-native';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { ROUTES } from '../src/lib/routes';
import { useTheme } from '../src/theme/ThemeProvider';
import { IconButton, Screen, SegmentedControl, Txt, space } from '../src/ui';
import { BalanceBoard, MultiplicationBoard, PercentBoard } from '../src/features/math/MathBoard';
import { GraphBoard } from '../src/features/math/GraphBoard';
import type { GraphKind } from '../src/features/math/GraphBoard';

type Tab = 'vurma' | 'tenlik' | 'faiz' | 'qrafik';

const toNumber = (value: string | string[] | undefined): number | null => {
  if (typeof value !== 'string') return null;
  const parsed = Number.parseFloat(value.replace(',', '.'));
  return Number.isFinite(parsed) ? parsed : null;
};

const toText = (value: string | string[] | undefined): string | null =>
  typeof value === 'string' && value.length > 0 ? value : null;

/**
 * Riyaziyyat lövhəsi: canlı modellər. Sualdan gələn rəqəmlər `?tab=...` ilə
 * ötürülür — məşqdəki "Lövhədə bax" düyməsi həmin rəqəmləri açır.
 */
export default function MathBoardScreen() {
  const { p } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{
    tab?: string;
    kind?: string;
    a?: string;
    b?: string;
    c?: string;
    total?: string;
    percent?: string;
  }>();

  const initialTab: Tab =
    params.tab === 'percent' || params.tab === 'faiz'
      ? 'faiz'
      : params.tab === 'equation' || params.tab === 'tenlik'
        ? 'tenlik'
        : params.tab === 'graph' || params.tab === 'qrafik'
          ? 'qrafik'
          : 'vurma';

  const [tab, setTab] = useState<Tab>(initialTab);

  const a = toNumber(params.a);
  const b = toNumber(params.b);
  const c = toNumber(params.c);
  const total = toNumber(params.total);
  const percent = toNumber(params.percent);
  const kindParam = toText(params.kind);
  const graphKind: GraphKind | null =
    kindParam === 'linear' || kindParam === 'quadratic' ? kindParam : null;

  const linearInitial =
    a !== null && b !== null && c !== null ? { a, b, c } : undefined;
  const percentInitial = percent !== null ? { total, percent } : undefined;
  const graphInitial = graphKind
    ? {
        kind: graphKind,
        a: a ?? undefined,
        b: b ?? undefined,
        c: c ?? undefined,
      }
    : undefined;

  return (
    <Screen>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm, marginTop: space.xs }}>
        <IconButton
          icon={<ArrowLeft size={18} color={p.text} />}
          onPress={() => (router.canGoBack() ? router.back() : router.replace(ROUTES.learn))}
          accessibilityLabel="Geri"
        />
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="title1" accessibilityRole="header">
            Təbaşir lövhəsi
          </Txt>
          <Txt variant="footnote" tone="secondary">
            Riyaziyyatı gözlə gör və barmağınla dəyiş
          </Txt>
        </View>
      </View>

      <View style={{ marginTop: space.md }}>
        <SegmentedControl<Tab>
          value={tab}
          onChange={setTab}
          options={[
            { value: 'vurma', label: 'Vurma' },
            { value: 'tenlik', label: 'Tənlik' },
            { value: 'faiz', label: 'Faiz' },
            { value: 'qrafik', label: 'Qrafik' },
          ]}
        />
      </View>

      <View style={{ marginTop: space.md }}>
        {tab === 'vurma' ? <MultiplicationBoard /> : null}
        {tab === 'tenlik' ? <BalanceBoard initial={linearInitial} /> : null}
        {tab === 'faiz' ? <PercentBoard initial={percentInitial} /> : null}
        {tab === 'qrafik' ? <GraphBoard initial={graphInitial} /> : null}
      </View>
    </Screen>
  );
}
