import { useCallback, useState } from 'react';
import { ActivityIndicator, Pressable, RefreshControl, View } from 'react-native';
import { useFocusEffect, useRouter } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import type { LucideIcon } from 'lucide-react-native';
import {
  BookOpen,
  CalendarDays,
  CircleCheck,
  Coffee,
  Compass,
  Flame,
  MessageCircle,
  Mic,
  NotebookPen,
  RotateCcw,
  Sparkles,
  Target,
  Timer,
} from 'lucide-react-native';
import { SUBJECT_META } from '@biliklab/shared';
import type { StudyBalanceZone, TodayOverviewDto, TodayRecommendationDto } from '@biliklab/shared';
import { api, ApiError } from '../../src/lib/api';
import { ROUTES } from '../../src/lib/routes';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import {
  ActionCard,
  Avatar,
  Button,
  Card,
  EmptyState,
  HalfGauge,
  IconTile,
  Ring,
  Screen,
  SectionHeader,
  SkyHero,
  StatTile,
  Txt,
  WeekBars,
  radius,
  space,
} from '../../src/ui';
import type { MascotMood } from '../../src/ui';
import { SUBJECT_ICON } from '../../src/features/subjects';

/** Səviyyə testi ana ekranda yalnız qeydiyyatdan sonrakı ilk 24 saatda təklif olunur; sonra İnkişaf bölməsindədir. */
const DIAGNOSTIC_HOME_WINDOW_MS = 24 * 60 * 60 * 1000;

const WEEKDAY_SHORT = ['B', 'B.e', 'Ç.a', 'Ç', 'C.a', 'C', 'Ş'];

const ZONE_MOOD: Record<StudyBalanceZone, MascotMood> = {
  rest: 'happy',
  light: 'happy',
  balanced: 'cheer',
  intense: 'think',
  overload: 'calm',
};

const KIND_META: Record<TodayRecommendationDto['kind'], { label: string; icon: LucideIcon }> = {
  diagnostic: { label: 'Səviyyə testi', icon: Compass },
  lesson: { label: 'Mikro-dərs', icon: BookOpen },
  review: { label: 'Təkrar', icon: RotateCcw },
  practice: { label: 'Məşq', icon: Timer },
  exam: { label: 'Sınaq imtahanı', icon: Timer },
  rest: { label: 'İstirahət', icon: Coffee },
};

/** Başlıq və izah — şablon söz yox, bu günün real rəqəmlərindən qurulur. */
function headline(data: TodayOverviewDto): { title: string; body: string } {
  const minutes = data.today.studyMinutes;
  const goal = data.dailyGoalMinutes;
  const left = Math.max(0, goal - minutes);
  const solved = data.today.questionsSolved;

  if (data.zone === 'overload') {
    return {
      title: 'Bu günlük bəsdir',
      body: `${minutes} dəqiqə oxudun. Yorğun beyin səhvi artırır, sabah təzə başla.`,
    };
  }
  if (data.zone === 'intense') {
    return {
      title: `Bu gün ${minutes} dəqiqə oxudun`,
      body: 'Tövsiyə olunan həddi keçdin. 10 dəqiqəlik fasilə öyrəndiklərini möhkəmləndirir.',
    };
  }
  if (minutes === 0) {
    return {
      title: `Bu gün ${goal} dəqiqəlik planın var`,
      body: 'Bir dərs təxminən 6 dəqiqə çəkir.',
    };
  }
  if (left > 0) {
    return {
      title: `Hədəfə ${left} dəqiqə qaldı`,
      body: `Bu gün ${minutes} dəqiqə oxudun və ${solved} sual həll etdin.`,
    };
  }
  return {
    title: 'Günlük hədəf tamamdır',
    body: `${minutes} dəqiqə və ${solved} sual. Bundan sonrası bonusdur.`,
  };
}

export default function TodayScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { p, subjectColor } = useTheme();
  const accessToken = useAppStore((s) => s.accessToken);
  const userName = useAppStore((s) => s.user.fullName);
  const accountCreatedAt = useAppStore((s) => s.user.createdAt);
  const setSelectedSubject = useAppStore((s) => s.setSelectedSubject);
  const setPendingPracticeTopic = useAppStore((s) => s.setPendingPracticeTopic);

  const [data, setData] = useState<TodayOverviewDto | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);

  const load = useCallback(
    async (spinner: boolean) => {
      if (!accessToken) return;
      if (spinner) setRefreshing(true);
      try {
        setData(await api.dashboard.today(accessToken));
        setError(null);
      } catch (e) {
        setError(e instanceof ApiError ? e.message : 'İnternet bağlantısını yoxla və yenidən cəhd et.');
      } finally {
        if (spinner) setRefreshing(false);
      }
    },
    [accessToken]
  );

  useFocusEffect(
    useCallback(() => {
      void load(false);
    }, [load])
  );

  const openRecommendation = (rec: TodayRecommendationDto) => {
    switch (rec.kind) {
      case 'diagnostic':
        router.push(ROUTES.diagnostic);
        return;
      case 'lesson':
        if (rec.subjectId) setSelectedSubject(rec.subjectId);
        router.push(rec.topicId ? ROUTES.lesson(rec.topicId) : ROUTES.learn);
        return;
      case 'review':
      case 'practice':
        if (rec.topicId && rec.subjectId) {
          setPendingPracticeTopic({ topicId: rec.topicId, titleAz: rec.title, subjectId: rec.subjectId });
        }
        router.push(ROUTES.practice);
        return;
      case 'exam':
        router.push(ROUTES.practice);
        return;
      case 'rest':
        return;
    }
  };

  const recColor = (rec: TodayRecommendationDto) => (rec.subjectId ? subjectColor(rec.subjectId) : p.accent);
  const recMeta = (rec: TodayRecommendationDto) =>
    [rec.subjectId ? SUBJECT_META[rec.subjectId].nameAz : null, rec.estimatedMinutes > 0 ? `${rec.estimatedMinutes} dəqiqə` : null]
      .filter(Boolean)
      .join(', ');

  /* ---------- Hesab yoxdur ---------- */
  if (!accessToken) {
    return (
      <Screen inTabs hero={<SkyHero height={260 + insets.top} mood="happy" />}>
        <EmptyState
          title="Hesabına daxil ol"
          body="Planın, nəticələrin və tərəqqin hesabında saxlanılır."
          actionLabel="Daxil ol"
          onAction={() => router.push(ROUTES.login)}
          mood="happy"
          showMascot={false}
        />
      </Screen>
    );
  }

  /* ---------- İlk yükləmə / xəta ---------- */
  if (!data) {
    return (
      <Screen inTabs hero={<SkyHero height={260 + insets.top} mood="think" />}>
        {error ? (
          <EmptyState title="Məlumat yüklənmədi" body={error} actionLabel="Yenidən cəhd et" onAction={() => void load(true)} />
        ) : (
          <ActivityIndicator color={p.accent} style={{ marginTop: space.xxl }} />
        )}
      </Screen>
    );
  }

  const copy = headline(data);
  const createdMs = Date.parse(accountCreatedAt);
  const isFirstDay = !Number.isFinite(createdMs) || Date.now() - createdMs < DIAGNOSTIC_HOME_WINDOW_MS;
  const recommendations = isFirstDay
    ? data.recommendations
    : data.recommendations.filter((r) => r.kind !== 'diagnostic');
  const primary = recommendations.find((r) => r.kind !== 'rest') ?? recommendations[0] ?? null;
  const others = recommendations.filter((r) => r !== primary);

  const goal = Math.max(1, data.dailyGoalMinutes);
  const todayIndex = data.week.findIndex((d) => d.date === data.date);
  const showScore = data.predictedScore !== null && data.predictedScore > 0;

  return (
    <Screen
      inTabs
      refreshControl={<RefreshControl refreshing={refreshing} onRefresh={() => void load(true)} tintColor={p.accent} />}
      hero={
        <SkyHero height={250 + insets.top} mood={ZONE_MOOD[data.zone]}>
          <View style={{ position: 'absolute', top: insets.top + space.xs, right: space.screen }}>
            <Avatar name={userName || data.firstName} onPress={() => router.push(ROUTES.profile)} />
          </View>
        </SkyHero>
      }
    >
      {/* Salam + bu günün halqası */}
      <Txt variant="footnote" tone="secondary" style={{ marginTop: space.md }}>
        Salam, {data.firstName}
      </Txt>
      <Card padding="lg" style={{ marginTop: space.xs }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
          <Ring value={(data.today.studyMinutes / goal) * 100} size={96} stroke={10} color={p.accent}>
            <Txt variant="title2" tabular>
              {data.today.studyMinutes}
            </Txt>
            <Txt variant="caption" tone="secondary">
              / {data.dailyGoalMinutes} dəq
            </Txt>
          </Ring>
          <View style={{ flex: 1, gap: space.xxs }}>
            <Txt variant="title3" accessibilityRole="header">
              {copy.title}
            </Txt>
            <Txt variant="footnote" tone="secondary">
              {copy.body}
            </Txt>
          </View>
        </View>
      </Card>

      <View style={{ flexDirection: 'row', gap: space.xs, marginTop: space.xs }}>
        <StatTile icon={CircleCheck} color={p.positive} value={data.today.questionsSolved} label="Sual" />
        <StatTile icon={Flame} color={p.accent} value={data.streakDays} unit="gün" label="Ardıcıllıq" />
        {data.daysUntilExam !== null ? (
          <StatTile icon={CalendarDays} color={subjectColor('math')} value={data.daysUntilExam} unit="gün" label="İmtahana" />
        ) : (
          <StatTile icon={Sparkles} color={p.sun} value={data.today.xpEarned} unit="XP" label="Bu gün" />
        )}
      </View>

      <ActionCard
        icon={MessageCircle}
        color={p.accent}
        title="Tusi ilə söhbət et"
        meta="Planın və zəif mövzuların üzrə istənilən sualı soruş"
        onPress={() => router.push(ROUTES.tutor)}
        style={{ marginTop: space.sm }}
      />

      {/* Növbəti addım */}
      {primary ? (
        <View style={{ marginTop: space.xxl }}>
          <SectionHeader title="Növbəti addım" />
          <ActionCard
            emphasis
            icon={KIND_META[primary.kind].icon}
            color={primary.kind === 'rest' ? p.positive : recColor(primary)}
            eyebrow={KIND_META[primary.kind].label}
            title={primary.title}
            meta={primary.kind === 'rest' ? primary.subtitle : recMeta(primary)}
            onPress={primary.kind === 'rest' ? undefined : () => openRecommendation(primary)}
          />
        </View>
      ) : null}

      {/* Sonrakılar — iki sütunlu kartlar */}
      {others.length > 0 ? (
        <View style={{ marginTop: space.xl }}>
          <SectionHeader title="Sonra" />
          <View style={{ flexDirection: 'row', flexWrap: 'wrap', gap: space.xs }}>
            {others.map((rec, i) => {
              const color = rec.kind === 'rest' ? p.positive : recColor(rec);
              return (
                <Pressable
                  key={`${rec.kind}-${rec.topicId ?? rec.subjectId ?? i}`}
                  accessibilityRole="button"
                  accessibilityLabel={`${KIND_META[rec.kind].label}. ${rec.title}`}
                  disabled={rec.kind === 'rest'}
                  onPress={() => openRecommendation(rec)}
                  style={({ pressed }) => ({
                    flexGrow: 1,
                    flexBasis: others.length === 1 ? '100%' : '46%',
                    backgroundColor: pressed ? p.cardPressed : p.card,
                    borderRadius: radius.lg,
                    padding: space.md,
                    gap: space.sm,
                    transform: [{ scale: pressed ? 0.98 : 1 }],
                  })}
                >
                  <IconTile icon={KIND_META[rec.kind].icon} color={color} size={40} />
                  <View style={{ gap: 2 }}>
                    <Txt variant="caption" color={color}>
                      {KIND_META[rec.kind].label.toLocaleUpperCase('az')}
                    </Txt>
                    <Txt variant="callout">{rec.title}</Txt>
                    <Txt variant="footnote" tone="secondary">
                      {rec.kind === 'rest' ? rec.subtitle : recMeta(rec)}
                    </Txt>
                  </View>
                </Pressable>
              );
            })}
          </View>
        </View>
      ) : null}

      {/* Alətlər — dəftər skanı və danışıq məşqi */}
      <View style={{ marginTop: space.xxl }}>
        <SectionHeader title="Alətlər" />
        <View style={{ gap: space.xs }}>
          <ActionCard
            icon={NotebookPen}
            color={p.accent}
            title="Dəftərini çək"
            meta="Əlyazmanı şəklə çək, Tusi ilk səhvi göstərsin."
            onPress={() => router.push(ROUTES.notebook)}
          />
          <ActionCard
            icon={Mic}
            color={p.positive}
            title="60 saniyə danış"
            meta="İngilis dilində danış, Tusi bir düzəliş etsin."
            onPress={() => router.push(ROUTES.speaking)}
          />
        </View>
      </View>

      {/* Fənlər — halqa qrafikləri */}
      <View style={{ marginTop: space.xxl }}>
        <SectionHeader title="Fənlər" />
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          {data.subjects.map((s) => {
            const color = subjectColor(s.subjectId);
            const Icon = SUBJECT_ICON[s.subjectId];
            return (
              <Pressable
                key={s.subjectId}
                accessibilityRole="button"
                accessibilityLabel={`${SUBJECT_META[s.subjectId].nameAz}, ${
                  s.readinessPct === null ? 'başlanmayıb' : `${Math.round(s.readinessPct)} faiz`
                }`}
                onPress={() => {
                  setSelectedSubject(s.subjectId);
                  router.push(ROUTES.learn);
                }}
                style={({ pressed }) => ({
                  flex: 1,
                  alignItems: 'center',
                  gap: space.xs,
                  paddingVertical: space.md,
                  paddingHorizontal: space.xs,
                  borderRadius: radius.lg,
                  backgroundColor: pressed ? p.cardPressed : p.card,
                })}
              >
                <Ring value={s.readinessPct} size={72} stroke={8} color={color}>
                  {s.readinessPct === null ? (
                    <Icon size={22} color={color} />
                  ) : (
                    <Txt variant="callout" tabular>
                      {Math.round(s.readinessPct)}%
                    </Txt>
                  )}
                </Ring>
                <Txt variant="footnote" align="center">
                  {SUBJECT_META[s.subjectId].nameAz}
                </Txt>
                <Txt variant="caption" tone="tertiary" align="center" tabular>
                  {s.topicsStarted}/{s.topicsTotal} mövzu
                </Txt>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Həftə */}
      <View style={{ marginTop: space.xxl }}>
        <SectionHeader title="Bu həftə" actionLabel="Ətraflı" onAction={() => router.push(ROUTES.progress)} />
        <Card padding="lg">
          <WeekBars
            height={data.week.some((d) => d.studyMinutes > 0) ? 72 : 24}
            goal={goal}
            todayIndex={todayIndex}
            days={data.week.map((day) => ({
              label: WEEKDAY_SHORT[new Date(`${day.date}T12:00:00`).getDay()],
              minutes: day.studyMinutes,
            }))}
          />
          <Txt variant="caption" tone="tertiary" style={{ marginTop: space.sm }}>
            {data.week.some((d) => d.studyMinutes > 0)
              ? 'Yaşıl sütun: günlük hədəfə çatdığın gün'
              : 'Oxuduqca hər günün sütunu burada böyüyəcək'}
          </Txt>
        </Card>
      </View>

      {/* Proqnoz bal */}
      <View style={{ marginTop: space.xxl }}>
        <SectionHeader title="Proqnoz bal" />
        {showScore && data.predictedScore !== null ? (
          <Card padding="lg" style={{ alignItems: 'center' }}>
            <HalfGauge value={data.predictedScore} max={300} marker={data.targetScore / 300} width={240} />
            <View style={{ alignItems: 'center', marginTop: -space.xxl }}>
              <Txt variant="display" tabular>
                {Math.round(data.predictedScore)}
              </Txt>
              <Txt variant="footnote" tone="secondary">
                300 baldan
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs, marginTop: space.md }}>
              <Target size={16} color={p.text} />
              <Txt variant="footnote" tabular>
                Hədəfin {data.targetScore} bal
              </Txt>
            </View>
          </Card>
        ) : (
          <Card padding="lg">
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.md }}>
              <IconTile icon={Target} color={p.accent} size={48} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="callout">Hələ hesablanmayıb</Txt>
                <Txt variant="footnote" tone="secondary">
                  Bir neçə dərs və məşqdən sonra Buraxılış üzrə təxmini balın burada görünəcək. Hədəfin {data.targetScore} baldır.
                </Txt>
              </View>
            </View>
          </Card>
        )}

        {data.focus ? (
          <Card padding="lg" style={{ marginTop: space.xs, gap: space.xs }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
              <Txt variant="caption" tone="secondary" style={{ flex: 1 }}>
                HƏDƏFƏ GEDƏN YOL
              </Txt>
              {data.focus.gapPoints !== null ? (
                <Txt variant="caption" tone="accent" tabular>
                  {data.focus.gapPoints} bal qalıb
                </Txt>
              ) : null}
            </View>
            <Txt variant="title3">{data.focus.topicTitleAz}</Txt>
            <Txt variant="footnote" tone="secondary">
              {data.focus.reason}
            </Txt>
            <Button
              label={`${data.focus.questionCount} sual, ${data.focus.estimatedMinutes} dəqiqə`}
              icon={<Target size={18} color={p.textOnAccent} />}
              onPress={() => {
                setPendingPracticeTopic({
                  topicId: data.focus!.topicId,
                  titleAz: data.focus!.topicTitleAz,
                  subjectId: data.focus!.subjectId,
                });
                router.push(ROUTES.practice);
              }}
              style={{ marginTop: space.xxs }}
            />
          </Card>
        ) : null}

        {data.scorePath && data.scorePath.rows.length > 0 ? (
          <View style={{ marginTop: space.lg }}>
            <Card padding="lg" style={{ gap: space.sm }}>
              <Txt variant="caption" tone="secondary">
                BAL QAZANDIRAN MÖVZULAR
              </Txt>
              <Txt variant="footnote" tone="secondary">
                {(() => {
                  const shown = data.scorePath!.rows.slice(0, 3);
                  const gain = shown.reduce((sum, row) => sum + row.gainPoints, 0);
                  const predicted = data.scorePath!.predictedScore ?? 0;
                  return `Bu ${shown.length} mövzunu tamamlasan, proqnoz balın ${Math.round(predicted)}-dən ${Math.round(
                    predicted + gain
                  )}-ə çıxır (+${gain.toFixed(1).replace('.', ',')} bal).`;
                })()}
              </Txt>

              {data.scorePath.rows.slice(0, 3).map((row) => (
                <Pressable
                  key={row.topicId}
                  accessibilityRole="button"
                  accessibilityLabel={`${row.topicTitleAz}, ${row.gainPoints} bal qazandırır`}
                  onPress={() => {
                    setPendingPracticeTopic({
                      topicId: row.topicId,
                      titleAz: row.topicTitleAz,
                      subjectId: row.subjectId,
                    });
                    router.push(ROUTES.practice);
                  }}
                  style={({ pressed }) => ({
                    flexDirection: 'row',
                    alignItems: 'center',
                    gap: space.sm,
                    paddingVertical: space.xxs,
                    opacity: pressed ? 0.7 : 1,
                  })}
                >
                  <IconTile icon={SUBJECT_ICON[row.subjectId]} color={subjectColor(row.subjectId)} size={34} />
                  <View style={{ flex: 1, gap: 2 }}>
                    <Txt variant="footnote">{row.topicTitleAz}</Txt>
                    <Txt variant="caption" tone="tertiary">
                      {row.lessonCompleted ? 'Dərs bitib' : 'Dərs açılmayıb'}, ustalıq {row.masteryScore}%
                    </Txt>
                  </View>
                  <Txt variant="callout" tone="positive" tabular>
                    +{row.gainPoints.toFixed(1).replace('.', ',')}
                  </Txt>
                </Pressable>
              ))}

              <Txt variant="caption" tone="tertiary">
                {data.scorePath.note}
              </Txt>
            </Card>
          </View>
        ) : null}
      </View>
    </Screen>
  );
}
