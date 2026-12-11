import { useState } from 'react';
import { View } from 'react-native';
import { useRouter } from 'expo-router';
import { ArrowLeft } from 'lucide-react-native';
import { ROUTES } from '../src/lib/routes';
import { useTheme } from '../src/theme/ThemeProvider';
import { IconButton, Screen, SegmentedControl, Txt, space } from '../src/ui';
import { BalanceBoard, MultiplicationBoard, PercentBoard } from '../src/features/math/MathBoard';

type Tab = 'vurma' | 'tenlik' | 'faiz';

/** Riyaziyyat lövhəsi: canlı modellər (vurma cədvəli, tərəzi, faiz). */
export default function MathBoardScreen() {
  const { p } = useTheme();
  const router = useRouter();
  const [tab, setTab] = useState<Tab>('vurma');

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
          ]}
        />
      </View>

      <View style={{ marginTop: space.md }}>
        {tab === 'vurma' ? <MultiplicationBoard /> : null}
        {tab === 'tenlik' ? <BalanceBoard /> : null}
        {tab === 'faiz' ? <PercentBoard /> : null}
      </View>
    </Screen>
  );
}
