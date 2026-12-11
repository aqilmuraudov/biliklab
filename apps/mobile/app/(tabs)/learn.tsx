import { useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';
import { ChevronRight, CircleCheck, PenTool } from 'lucide-react-native';
import { SUBJECT_IDS, SUBJECT_META } from '@biliklab/shared';
import type { TopicSummary, UnitWithTopics } from '@biliklab/shared';
import { ROUTES } from '../../src/lib/routes';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import {
  Card,
  EmptyState,
  IconTile,
  ProgressLine,
  Screen,
  TusiSays,
  Txt,
  radius,
  space,
  withAlpha,
} from '../../src/ui';
import { buildTopicStatusMap, flattenTopics } from '../../src/features/learn/roadmap';
import type { TopicStatus } from '../../src/features/learn/roadmap';
import { useRoadmap } from '../../src/features/learn/useRoadmap';
import { TopicPath } from '../../src/features/learn/TopicPath';
import type { PathStepContext } from '../../src/features/learn/TopicPath';
import { TopicSheet } from '../../src/features/learn/TopicSheet';
import { SUBJECT_ICON } from '../../src/features/subjects';
import { tapFeedback } from '../../src/lib/haptics';

/** Tab 2 — Öyrən: fənn seçimi, Tusi bələdçisi və Duolingo tipli mövzu yolu. */
export default function LearnScreen() {
  const router = useRouter();
  const { p, subjectColor } = useTheme();

  const accessToken = useAppStore((state) => state.accessToken);
  const selectedSubject = useAppStore((state) => state.selectedSubject);
  const setSelectedSubject = useAppStore((state) => state.setSelectedSubject);
  const setPendingPracticeTopic = useAppStore((state) => state.setPendingPracticeTopic);

  const { units, error, loading, reload } = useRoadmap(selectedSubject);
  const [sheet, setSheet] = useState<{
    topic: TopicSummary;
    status: TopicStatus;
    step: PathStepContext & { unitTitle: string; unitIndex: number };
  } | null>(null);

  if (!accessToken) {
    return (
      <Screen inTabs title="Öyrən">
        <EmptyState
          title="Hesabına daxil ol"
          body="Dərs mövzuları və tərəqqin hesabına bağlıdır. Daxil olandan sonra xəritə açılır."
          actionLabel="Daxil ol"
          onAction={() => router.push(ROUTES.login)}
          mood="happy"
        />
      </Screen>
    );
  }

  const topics = flattenTopics(units);
  const statusMap = buildTopicStatusMap(units);
  const completedCount = topics.filter((topic) => topic.lessonCompleted === true).length;
  const totalCount = topics.length;
  const color = subjectColor(selectedSubject);
  const nextTopic = topics.find((t) => statusMap.get(t.id)?.state === 'current') ?? null;
  const numberOf = new Map(topics.map((t, i) => [t.id, i + 1]));
  const allDone = totalCount > 0 && completedCount === totalCount;
  const subjectName = SUBJECT_META[selectedSubject].nameAz;

  const openLesson = (topicId: string) => {
    setSheet(null);
    router.push(ROUTES.lesson(topicId));
  };

  const practiceTopic = (topic: TopicSummary) => {
    setSheet(null);
    setPendingPracticeTopic({ topicId: topic.id, titleAz: topic.titleAz, subjectId: topic.subjectId });
    router.push(ROUTES.practice);
  };

  const tusiMessage =
    totalCount === 0
      ? loading
        ? 'Xəritəni hazırlayıram, bir saniyə.'
        : `${subjectName} üzrə mövzular hələ hazırlanmayıb.`
      : allDone
        ? `${subjectName} üzrə bütün mövzuları bitirdin. İndi suallarla möhkəmlətmək vaxtıdır.`
        : nextTopic
          ? `Növbəti addım «${nextTopic.titleAz}». ${nextTopic.estimatedMinutes} dəqiqə çəkir, sonra qısa yoxlama gəlir.`
          : 'Bu fənn üzrə növbəti mövzü seç.';

  return (
    <Screen
      inTabs
      title="Öyrən"
      refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={p.accent} />}
    >
      {/* Fənn seçimi */}
      <View style={{ flexDirection: 'row', gap: space.xs }} accessibilityRole="tablist">
        {SUBJECT_IDS.map((id) => {
          const active = id === selectedSubject;
          const c = subjectColor(id);
          const Icon = SUBJECT_ICON[id];
          return (
            <Pressable
              key={id}
              accessibilityRole="tab"
              accessibilityState={{ selected: active }}
              accessibilityLabel={SUBJECT_META[id].nameAz}
              onPress={() => {
                if (!active) tapFeedback('select');
                setSelectedSubject(id);
              }}
              style={({ pressed }) => ({
                flex: 1,
                alignItems: 'center',
                gap: space.xs,
                paddingVertical: space.md,
                paddingHorizontal: space.xxs,
                borderRadius: radius.lg,
                backgroundColor: active ? withAlpha(c, 0.14) : pressed ? p.cardPressed : p.card,
                borderWidth: 1.5,
                borderColor: active ? c : 'transparent',
                transform: [{ scale: pressed ? 0.97 : 1 }],
              })}
            >
              <IconTile icon={Icon} color={c} size={44} />
              <Txt variant="footnote" align="center" color={active ? c : undefined}>
                {SUBJECT_META[id].nameAz}
              </Txt>
            </Pressable>
          );
        })}
      </View>

      {loading && totalCount === 0 ? (
        <ActivityIndicator color={p.accent} style={{ marginTop: space.xxl }} />
      ) : error ? (
        <EmptyState title="Xəritə yüklənmədi" body={error} actionLabel="Yenidən cəhd et" onAction={reload} mood="think" />
      ) : totalCount === 0 ? (
        <EmptyState
          title="Mövzular hazırlanır"
          body="Bu fənn üzrə mövzular hələ əlavə olunmayıb."
          actionLabel="Yenilə"
          onAction={reload}
          mood="calm"
        />
      ) : (
        <>
          {/* Tusi bələdçisi — ekranın hero hissəsi */}
          <TusiSays
            mood={allDone ? 'cheer' : 'happy'}
            size={78}
            message={tusiMessage}
            actionLabel={allDone ? 'Məşqə keç' : nextTopic ? 'Davam et' : undefined}
            onAction={
              allDone
                ? () => router.push(ROUTES.practice)
                : nextTopic
                  ? () => openLesson(nextTopic.id)
                  : undefined
            }
            style={{ marginTop: space.lg }}
          >
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.xs }}>
              <View style={{ flex: 1 }}>
                <ProgressLine value={totalCount > 0 ? (completedCount / totalCount) * 100 : 0} color={color} />
              </View>
              <Txt variant="caption" tone="secondary" tabular>
                {completedCount}/{totalCount}
              </Txt>
            </View>
          </TusiSays>

          {selectedSubject === 'math' ? (
            <Card
              padding="md"
              onPress={() => router.push(ROUTES.mathBoard)}
              accessibilityLabel="Təbaşir lövhəsi"
              style={{
                marginTop: space.lg,
                flexDirection: 'row',
                alignItems: 'center',
                gap: space.sm,
              }}
            >
              <IconTile icon={PenTool} color={color} size={40} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="callout">Təbaşir lövhəsi</Txt>
                <Txt variant="footnote" tone="secondary">
                  Vurma cədvəli, tənlik tərəzisi və faiz zolağı canlı
                </Txt>
              </View>
              <ChevronRight size={18} color={p.textTertiary} />
            </Card>
          ) : null}

          {units.map((unit, unitIndex) => (
            <UnitSection
              key={unit.id}
              unit={unit}
              index={unitIndex}
              statusMap={statusMap}
              numberOf={numberOf}
              color={color}
              onSelect={(topic, status, step) =>
                setSheet({ topic, status, step: { ...step, unitTitle: unit.titleAz, unitIndex: unitIndex } })
              }
            />
          ))}

          {allDone ? (
            <View style={{ alignItems: 'center', marginTop: space.xxl }}>
              <CircleCheck size={28} color={p.positive} />
              <Txt variant="footnote" tone="secondary" align="center">
                Fənn tamamlandı. İndi sınaq imtahanı ilə yoxla.
              </Txt>
            </View>
          ) : null}
        </>
      )}

      <TopicSheet
        topic={sheet?.topic ?? null}
        status={sheet?.status ?? null}
        step={sheet?.step ?? null}
        color={color}
        onClose={() => setSheet(null)}
        onOpenLesson={openLesson}
        onPractice={practiceTopic}
      />
    </Screen>
  );
}

function UnitSection({
  unit,
  index,
  statusMap,
  numberOf,
  color,
  onSelect,
}: {
  unit: UnitWithTopics;
  index: number;
  statusMap: Map<string, TopicStatus>;
  numberOf: Map<string, number>;
  color: string;
  onSelect: (topic: TopicSummary, status: TopicStatus, step: PathStepContext) => void;
}) {
  const { p } = useTheme();
  const done = unit.topics.filter((t) => t.lessonCompleted === true).length;
  const complete = done === unit.topics.length;

  return (
    <View style={{ marginTop: space.xxl }}>
      <View style={{ gap: 6 }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
          <Txt variant="caption" color={color}>
            BÖLMƏ {index + 1}
          </Txt>
          {complete ? <CircleCheck size={14} color={p.positive} /> : null}
          <View style={{ flex: 1 }} />
          <Txt variant="caption" tone="secondary" tabular>
            {done}/{unit.topics.length}
          </Txt>
        </View>
        <Txt variant="footnote" tone="secondary">
          {unit.titleAz}
        </Txt>
        <ProgressLine value={unit.topics.length > 0 ? (done / unit.topics.length) * 100 : 0} color={color} />
      </View>

      <TopicPath
        rows={unit.topics.map((topic) => ({
          topic,
          status: statusMap.get(topic.id) ?? { state: 'open', lockedBy: null },
          number: numberOf.get(topic.id) ?? 0,
        }))}
        color={color}
        onSelect={(topic, status, step) => onSelect(topic, status, step)}
      />
    </View>
  );
}
