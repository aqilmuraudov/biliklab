import { useCallback, useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import { ActivityIndicator, RefreshControl, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { ArrowDown, ArrowUp, Compass, Lightbulb, Lock, RotateCcw, Timer } from 'lucide-react-native';
import type {
  ActivityHistoryDto,
  ActivityRange,
  ActivityTotalsDto,
  ExamSummaryDto,
  MistakeSummaryDto,
} from '@biliklab/shared';
import { ApiError, api } from '../../src/lib/api';
import { ROUTES } from '../../src/lib/routes';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import {
  ActionCard,
  Card,
  EmptyState,
  Metric,
  Screen,
  SectionHeader,
  SegmentedControl,
  Txt,
  minutesToParts,
  space,
} from '../../src/ui';
import { ActivityChart } from '../../src/features/progress/ActivityChart';

const NETWORK_MESSAGE = 'İnternet bağlantısını yoxla və yenidən cəhd et.';

const RANGE_OPTIONS: Array<{ value: ActivityRange; label: string }> = [
  { value: 'week', label: 'Həftə' },
  { value: 'month', label: 'Ay' },
  { value: 'year', label: 'İl' },
];

const LABEL_STEP: Record<ActivityRange, number> = { week: 1, month: 5, year: 2 };

/** Tab 3 — İnkişaf: real fəaliyyət tarixçəsi, gündəlik balans və sınaq imtahanları. */
export default function ProgressScreen() {
  const router = useRouter();
  const { p } = useTheme();

  const accessToken = useAppStore((state) => state.accessToken);
  const isPro = useAppStore((state) => state.user.isPro);
  const setPendingPracticeTopic = useAppStore((state) => state.setPendingPracticeTopic);

  const [range, setRange] = useState<ActivityRange>('week');
  const [history, setHistory] = useState<ActivityHistoryDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [exams, setExams] = useState<ExamSummaryDto[] | null>(null);
  const [mistakes, setMistakes] = useState<MistakeSummaryDto | null>(null);

  const load = useCallback(
    async (spinner: boolean) => {
      if (!accessToken) return;
      if (spinner) setRefreshing(true);
      try {
        const [activity, examList, mistakeSummary] = await Promise.allSettled([
          api.activity.history(range, accessToken),
          api.exams.list(),
          api.ai.mistakes(accessToken),
        ]);

        if (activity.status === 'fulfilled') {
          setHistory(activity.value);
          setError(null);
        } else {
          const reason = activity.reason;
          setError(reason instanceof ApiError ? reason.message : NETWORK_MESSAGE);
        }

        if (examList.status === 'fulfilled') setExams(examList.value);
        if (mistakeSummary.status === 'fulfilled') setMistakes(mistakeSummary.value);
      } finally {
        if (spinner) setRefreshing(false);
      }
    },
    [accessToken, range]
  );

  // Dövr dəyişəndə köhnə dövrün rəqəmləri bir an da olsa görünməsin.
  useEffect(() => {
    setHistory(null);
    setError(null);
  }, [range]);

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load])
  );


  if (!accessToken) {
    return (
      <Screen inTabs title="İnkişaf">
        <EmptyState
          title="Hesabına daxil ol"
          body="Həftəlik və aylıq tərəqqin hesabında saxlanılır."
          actionLabel="Daxil ol"
          onAction={() => router.push(ROUTES.login)}
          mood="happy"
        />
      </Screen>
    );
  }

  if (!history) {
    return (
      <Screen inTabs title="İnkişaf">
        {error ? (
          <EmptyState
            title="Məlumat yüklənmədi"
            body={error}
            actionLabel="Yenidən cəhd et"
            onAction={() => void load(true)}
            mood="think"
          />
        ) : (
          <ActivityIndicator color={p.accent} style={{ marginTop: space.xxl }} />
        )}
      </Screen>
    );
  }

  const { totals, previousTotals, buckets } = history;
  const hasActivity = totals.studyMinutes > 0 || totals.questionsSolved > 0 || totals.lessonsCompleted > 0;

  return (
    <Screen
      inTabs
      title="İnkişaf"
     
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={p.accent} />}
    >
      <SegmentedControl options={RANGE_OPTIONS} value={range} onChange={setRange} />

      {hasActivity ? (
        <View style={{ marginTop: space.lg }}>
          <Card>
            <ActivityChart buckets={buckets} labelStep={LABEL_STEP[range]} goalMinutes={range === 'year' ? null : undefined} />
          </Card>
        </View>
      ) : null}

      {hasActivity ? (
        <View style={{ marginTop: space.xxl }}>
          <SectionHeader title="Yekun" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.sm }}>
            <SummaryCard
              label="Oxuma vaxtı"
              valueNode={<Metric parts={minutesToParts(totals.studyMinutes)} />}
              delta={delta(totals, previousTotals, 'studyMinutes', 'dəq')}
            />
            <SummaryCard
              label="Həll olunan sual"
              valueNode={<Metric parts={[{ value: totals.questionsSolved }]} />}
              delta={delta(totals, previousTotals, 'questionsSolved', 'sual')}
            />
            <SummaryCard
              label="Düzgünlük"
              valueNode={
                <Metric
                  parts={
                    totals.accuracyPct === null
                      ? [{ value: '—' }]
                      : [{ value: Math.round(totals.accuracyPct), unit: '%' }]
                  }
                />
              }
              delta={delta(totals, previousTotals, 'accuracyPct', '%')}
            />
            <SummaryCard
              label="Aktiv gün"
              valueNode={<Metric parts={[{ value: totals.activeDays, unit: 'gün' }]} />}
              delta={delta(totals, previousTotals, 'activeDays', 'gün')}
            />
          </View>
        </View>
      ) : (
        <EmptyState
          title="Bu dövrdə oxuma yoxdur"
          body="İlk dərsdən sonra vaxtın, sualların və düzgünlüyün qrafikdə görünəcək."
          actionLabel="Dərslərə keç"
          onAction={() => router.push(ROUTES.learn)}
          mood="happy"
        />
      )}

      {/* "Səhvimi tap" — köməksiz həll edilən səhvlər və açıq mövzular */}
      {mistakes && (mistakes.openTotal > 0 || mistakes.resolvedTotal > 0) ? (
        <View style={{ marginTop: space.xxl }}>
          <SectionHeader title="Səhvlərim" />
          {mistakes.open.length > 0 ? (
            <View style={{ gap: space.xs }}>
              {mistakes.open.slice(0, 3).map((group) => (
                <ActionCard
                  key={group.topicId}
                  icon={Lightbulb}
                  color={p.accent}
                  eyebrow="Tusi ilə təkrar"
                  title={group.topicTitleAz}
                  meta={`${group.count} açıq səhv. Bir də işləyək.`}
                  onPress={() => {
                    setPendingPracticeTopic({
                      topicId: group.topicId,
                      titleAz: group.topicTitleAz,
                      subjectId: group.subjectId,
                    });
                    router.push(ROUTES.practice);
                  }}
                />
              ))}
            </View>
          ) : null}

          {mistakes.resolvedTotal > 0 ? (
            <Card padding="md" style={{ marginTop: mistakes.open.length > 0 ? space.sm : 0 }}>
              <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
                <RotateCcw size={18} color={p.positive} />
                <Txt variant="footnote" style={{ flex: 1 }}>
                  {mistakes.resolvedThisWeek > 0
                    ? `Son 7 gündə ${mistakes.resolvedThisWeek} səhvi köməksiz həll etdin.`
                    : `Ümumilikdə ${mistakes.resolvedTotal} səhvi köməksiz həll etmisən.`}
                </Txt>
              </View>
            </Card>
          ) : null}
        </View>
      ) : null}

      {/* Səviyyə testi — ana ekranda yalnız ilk gün, burada isə həmişə */}
      <View style={{ marginTop: space.xxl }}>
        <SectionHeader title="Səviyyə" />
        <ActionCard
          icon={Compass}
          color={p.accent}
          title="Səviyyəni ölç"
          meta="Hər fənn üzrə 5 dəqiqə. Ayda bir dəfə kifayətdir."
          onPress={() => router.push(ROUTES.diagnostic)}
        />
      </View>

      {exams && exams.length > 0 ? (
        <View style={{ marginTop: space.xxl }}>
          <SectionHeader title="Sınaq imtahanları" />
          <View style={{ gap: space.xs }}>
            {exams.map((exam) => {
              const locked = !exam.isFree && !isPro;
              return (
                <ActionCard
                  key={exam.id}
                  icon={locked ? Lock : Timer}
                  color={locked ? p.textTertiary : p.accent}
                  eyebrow={locked ? 'Pro' : 'Pulsuz'}
                  title={exam.titleAz.replace(/\s*\((Pulsuz|Pro)\)\s*$/i, '')}
                  meta={`${exam.totalQuestions} sual, ${exam.durationMinutes} dəqiqə`}
                  onPress={() => router.push(ROUTES.exam(exam.id))}
                />
              );
            })}
          </View>
        </View>
      ) : null}
    </Screen>
  );
}

type NumericTotalsKey = 'studyMinutes' | 'questionsSolved' | 'accuracyPct' | 'activeDays';

interface DeltaInfo {
  text: string;
  direction: 'up' | 'down' | 'same';
}

/** Cari dövrü əvvəlki dövrlə müqayisə edir. Məlumat yoxdursa dürüst "—" yazılır. */
function delta(
  totals: ActivityTotalsDto,
  previousTotals: ActivityTotalsDto,
  key: NumericTotalsKey,
  unit: string
): DeltaInfo {
  const current = totals[key];
  const previous = previousTotals[key];

  if (current === null || previous === null) {
    return { text: 'Müqayisə yoxdur', direction: 'same' };
  }

  const diff = key === 'accuracyPct' ? Math.round(current) - Math.round(previous) : current - previous;
  if (diff === 0) return { text: 'Əvvəlki dövrlə eyni', direction: 'same' };

  return {
    text: `${diff > 0 ? '+' : '−'}${Math.abs(diff)} ${unit}`,
    direction: diff > 0 ? 'up' : 'down',
  };
}

function SummaryCard({
  label,
  valueNode,
  delta: deltaInfo,
}: {
  label: string;
  valueNode: ReactNode;
  delta: DeltaInfo;
}) {
  const { p } = useTheme();
  const tone = deltaInfo.direction === 'up' ? p.positive : deltaInfo.direction === 'down' ? p.negative : p.textTertiary;

  return (
    <Card padding="md" style={{ flexBasis: '47%', flexGrow: 1 }}>
      <Txt variant="caption" tone="secondary">
        {label}
      </Txt>
      <View style={{ marginTop: space.xxs }}>{valueNode}</View>
      <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs, marginTop: space.xs }}>
        {deltaInfo.direction === 'up' ? <ArrowUp size={18} color={tone} /> : null}
        {deltaInfo.direction === 'down' ? <ArrowDown size={18} color={tone} /> : null}
        <Txt variant="footnote" color={tone} style={{ flex: 1 }}>
          {deltaInfo.text}
        </Txt>
      </View>
    </Card>
  );
}
