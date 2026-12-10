import { ActivityIndicator, Pressable, RefreshControl, View } from 'react-native';
import { useRouter } from 'expo-router';
import { Check, Clock3, Lock, Play } from 'lucide-react-native';
import { SUBJECT_IDS, SUBJECT_META } from '@biliklab/shared';
import type { TopicSummary, UnitWithTopics } from '@biliklab/shared';
import { ROUTES } from '../../src/lib/routes';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import { Card, EmptyState, IconTile, Ring, Screen, Txt, radius, space, withAlpha } from '../../src/ui';
import { buildTopicStatusMap, flattenTopics } from '../../src/features/learn/roadmap';
import type { TopicStatus } from '../../src/features/learn/roadmap';
import { useRoadmap } from '../../src/features/learn/useRoadmap';
import { SUBJECT_ICON } from '../../src/features/subjects';
import { tapFeedback } from '../../src/lib/haptics';
import { ordinalAz } from '../../src/lib/format';

/** Tab 2 — Öyrən: fənn kartları, irəliləyiş halqası və mövzu kartları. */
export default function LearnScreen() {
  const router = useRouter();
  const { p, subjectColor } = useTheme();

  const accessToken = useAppStore((state) => state.accessToken);
  const selectedSubject = useAppStore((state) => state.selectedSubject);
  const setSelectedSubject = useAppStore((state) => state.setSelectedSubject);

  const { units, error, loading, reload } = useRoadmap(selectedSubject);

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

  return (
    <Screen
      inTabs
      title="Öyrən"
      refreshControl={<RefreshControl refreshing={loading} onRefresh={reload} tintColor={p.accent} />}
    >
      {/* Fənn kartları */}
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
                paddingHorizontal: space.xs,
                borderRadius: radius.lg,
                backgroundColor: active ? withAlpha(c, 0.14) : pressed ? p.cardPressed : p.card,
                borderWidth: 1.5,
                borderColor: active ? c : 'transparent',
                transform: [{ scale: pressed ? 0.97 : 1 }],
              })}
            >
              <IconTile icon={Icon} color={c} size={40} />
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
          {/* Fənn üzrə irəliləyiş */}
          <Card padding="lg" style={{ marginTop: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <Ring value={totalCount > 0 ? (completedCount / totalCount) * 100 : 0} size={84} stroke={9} color={color}>
                <Txt variant="title3" tabular>
                  {completedCount}/{totalCount}
                </Txt>
              </Ring>
              <View style={{ flex: 1, gap: space.xxs }}>
                <Txt variant="title3">{SUBJECT_META[selectedSubject].nameAz}</Txt>
                <Txt variant="footnote" tone="secondary">
                  {completedCount === totalCount
                    ? 'Bütün mövzular tamamlanıb.'
                    : completedCount === 0
                      ? `${totalCount} mövzu var. İlkindən başla.`
                      : `${totalCount} mövzudan ${completedCount}-i tamamlanıb.`}
                </Txt>
              </View>
            </View>
          </Card>

          {units.map((unit, unitIndex) => (
            <UnitSection
              key={unit.id}
              unit={unit}
              index={unitIndex}
              statusMap={statusMap}
              numberOf={numberOf}
              nextTopicId={nextTopic?.id ?? null}
              color={color}
              onOpen={(topicId) => router.push(ROUTES.lesson(topicId))}
            />
          ))}
        </>
      )}
    </Screen>
  );
}

function UnitSection({
  unit,
  index,
  statusMap,
  numberOf,
  nextTopicId,
  color,
  onOpen,
}: {
  unit: UnitWithTopics;
  index: number;
  statusMap: Map<string, TopicStatus>;
  numberOf: Map<string, number>;
  nextTopicId: string | null;
  color: string;
  onOpen: (topicId: string) => void;
}) {
  const done = unit.topics.filter((t) => t.lessonCompleted === true).length;

  return (
    <View style={{ marginTop: space.xxl, gap: space.xs }}>
      <View style={{ flexDirection: 'row', alignItems: 'flex-end', gap: space.sm, marginBottom: space.xxs }}>
        <View style={{ flex: 1, gap: 2 }}>
          <Txt variant="caption" tone="tertiary">
            BÖLMƏ {index + 1}
          </Txt>
          <Txt variant="title3">{unit.titleAz}</Txt>
        </View>
        <Txt variant="footnote" tone="secondary" tabular>
          {done}/{unit.topics.length}
        </Txt>
      </View>
      {unit.topics.map((topic) => (
        <TopicCard
          key={topic.id}
          topic={topic}
          number={numberOf.get(topic.id) ?? 0}
          status={statusMap.get(topic.id) ?? { state: 'open', lockedBy: null }}
          isNext={topic.id === nextTopicId}
          color={color}
          lockedByNumber={(() => {
            const by = statusMap.get(topic.id)?.lockedBy;
            return by ? (numberOf.get(by.id) ?? null) : null;
          })()}
          onPress={() => onOpen(topic.id)}
        />
      ))}
    </View>
  );
}

function TopicCard({
  topic,
  number,
  status,
  isNext,
  color,
  lockedByNumber,
  onPress,
}: {
  topic: TopicSummary;
  number: number;
  status: TopicStatus;
  isNext: boolean;
  color: string;
  lockedByNumber: number | null;
  onPress: () => void;
}) {
  const { p } = useTheme();
  const done = status.state === 'done';
  const locked = status.state === 'locked';

  const badgeBg = done ? p.positive : locked ? p.control : isNext ? color : withAlpha(color, 0.16);
  const badgeFg = done || isNext ? p.textOnAccent : locked ? p.textTertiary : color;

  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${number}. ${topic.titleAz}${done ? ', tamamlanıb' : locked ? ', kilidli' : ''}`}
      onPress={onPress}
      style={({ pressed }) => ({
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.md,
        padding: space.md,
        borderRadius: radius.lg,
        backgroundColor: isNext ? withAlpha(color, pressed ? 0.2 : 0.12) : pressed ? p.cardPressed : p.card,
        transform: [{ scale: pressed ? 0.985 : 1 }],
      })}
    >
      <View
        style={{
          width: 44,
          height: 44,
          borderRadius: 14,
          backgroundColor: badgeBg,
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        {done ? (
          <Check size={22} color={badgeFg} strokeWidth={2.6} />
        ) : locked ? (
          <Lock size={18} color={badgeFg} />
        ) : isNext ? (
          <Play size={20} color={badgeFg} fill={badgeFg} />
        ) : (
          <Txt variant="callout" color={badgeFg} tabular>
            {number}
          </Txt>
        )}
      </View>

      <View style={{ flex: 1, gap: space.xxs }}>
        {isNext ? (
          <Txt variant="caption" color={color}>
            NÖVBƏTİ
          </Txt>
        ) : null}
        <Txt variant="callout" tone={locked ? 'secondary' : 'primary'}>
          {topic.titleAz}
        </Txt>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xxs }}>
          {done ? (
            <Txt variant="footnote" tone="positive">
              Tamamlanıb
            </Txt>
          ) : locked ? (
            <Txt variant="footnote" tone="tertiary">
              {lockedByNumber ? `${ordinalAz(lockedByNumber)} mövzudan sonra açılır` : 'Əvvəlki mövzudan sonra açılır'}
            </Txt>
          ) : (
            <>
              <Clock3 size={14} color={p.textSecondary} />
              <Txt variant="footnote" tone="secondary">
                {topic.estimatedMinutes} dəqiqə
              </Txt>
            </>
          )}
        </View>
      </View>
    </Pressable>
  );
}
