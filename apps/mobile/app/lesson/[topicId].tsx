import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { Flame, Play, Sparkles, X } from 'lucide-react-native';
import { SUBJECT_IDS } from '@biliklab/shared';
import type { LessonCardDto, SubjectId, TopicCompleteResponseDto, TopicSummary } from '@biliklab/shared';
import { ApiError, api } from '../../src/lib/api';
import { ROUTES } from '../../src/lib/routes';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import {
  ActionCard,
  Button,
  Card,
  EmptyState,
  IconButton,
  Mascot,
  ProgressSegments,
  StatTile,
  TusiSays,
  Txt,
  space,
} from '../../src/ui';
import { LessonCardView } from '../../src/features/learn/LessonCardView';
import { findTopic } from '../../src/features/learn/roadmap';

const NETWORK_MESSAGE = 'İnternet bağlantısını yoxla və yenidən cəhd et.';

/**
 * Hər kart növü üçün Tusi-nin qısa bələdçiliyi. Bir neçə variant var ki,
 * eyni fənnin ardıcıl kartlarında cümlə təkrarlanmasın.
 */
const CARD_HINTS: Record<LessonCardDto['cardType'], string[]> = {
  concept: [
    'Əsas fikri bir dəfə diqqətlə oxu. Sonda yoxlama sualı məhz bunu soruşacaq.',
    'Bunu yadda saxla: mövzunun qalanı bu fikrin üstündə qurulur.',
  ],
  formula: [
    'Düsturu yadda saxla. Sınaqda onu tanımaq bir neçə saniyə qazandırır.',
    'Formulu əzbərləməkdənsə, hansı halda işlədiyini anla.',
  ],
  example: [
    'Nümunəni addım-addım izlə. Sonra eyni addımları özün təkrarla.',
    'Bu nümunə imtahanda tez-tez çıxan şablonun eynisidir.',
  ],
  tip: ['Bu taktika imtahanda vaxt və səhv itkisinin qarşısını alır.'],
  checkpoint: ['İndi yoxlayaq. Səhv olsa, düzgün addımları göstərəcəyəm.'],
};

function cardHint(card: LessonCardDto, index: number): string {
  const list = CARD_HINTS[card.cardType];
  return list[index % list.length];
}

/** Tam ekran mikro-dərs oxuyucusu: bir dəfəyə bir kart, sonunda mövzu tamamlanır. */
export default function LessonScreen() {
  const router = useRouter();
  const { p, subjectColor } = useTheme();
  const params = useLocalSearchParams<{ topicId?: string }>();
  const topicId = typeof params.topicId === 'string' ? params.topicId : '';

  const accessToken = useAppStore((state) => state.accessToken);
  const selectedSubject = useAppStore((state) => state.selectedSubject);
  const setPendingPracticeTopic = useAppStore((state) => state.setPendingPracticeTopic);
  const addLocalXp = useAppStore((state) => state.addLocalXp);

  const [cards, setCards] = useState<LessonCardDto[] | null>(null);
  const [topic, setTopic] = useState<TopicSummary | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [cardIndex, setCardIndex] = useState(0);
  const [choices, setChoices] = useState<Record<string, string>>({});
  const [completing, setCompleting] = useState(false);
  const [completeError, setCompleteError] = useState<string | null>(null);
  const [result, setResult] = useState<TopicCompleteResponseDto | null>(null);
  const [finished, setFinished] = useState(false);

  const loadCards = useCallback(async () => {
    if (!topicId) {
      setCards([]);
      return;
    }
    try {
      const list = await api.curriculum.cards(topicId);
      setCards([...list].sort((a, b) => a.sortOrder - b.sortOrder));
      setLoadError(null);
    } catch (e) {
      setCards(null);
      setLoadError(e instanceof ApiError ? e.message : NETWORK_MESSAGE);
    }
  }, [topicId]);

  useEffect(() => {
    void loadCards();
  }, [loadCards]);

  /** Başlıq və fənn üçün mövzunu tədris xəritəsindən tapır (seçilmiş fənndən başlayaraq). */
  useEffect(() => {
    if (!topicId) return;
    let active = true;

    void (async () => {
      const order: SubjectId[] = [selectedSubject, ...SUBJECT_IDS.filter((id) => id !== selectedSubject)];
      for (const subject of order) {
        try {
          const units = await api.curriculum.roadmap(subject, accessToken);
          const found = findTopic(units, topicId);
          if (found && active) {
            setTopic(found);
            return;
          }
        } catch {
          // Xəritə açılmasa da dərs oxunur — başlıq üçün başqa mənbə lazım deyil.
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [topicId, selectedSubject, accessToken]);

  const color = subjectColor(topic?.subjectId ?? selectedSubject);
  const total = cards?.length ?? 0;
  const activeCard = cards && total > 0 ? cards[Math.min(cardIndex, total - 1)] : null;
  const isLastCard = total > 0 && cardIndex >= total - 1;
  const counter = finished
    ? `${total} / ${total}`
    : total > 0
      ? `${Math.min(cardIndex + 1, total)} / ${total}`
      : '0 / 0';

  const finishLesson = async () => {
    setCompleting(true);
    setCompleteError(null);

    if (!accessToken || !topicId) {
      setFinished(true);
      setCompleting(false);
      return;
    }

    try {
      const response = await api.curriculum.completeTopic(topicId, accessToken);
      setResult(response);
      addLocalXp(response.xpEarned, response.streakDays);
      setFinished(true);
    } catch (e) {
      setCompleteError(e instanceof ApiError ? e.message : NETWORK_MESSAGE);
    } finally {
      setCompleting(false);
    }
  };

  const closeLesson = () => {
    if (router.canGoBack()) {
      router.back();
      return;
    }
    router.replace(ROUTES.learn);
  };

  const startPractice = () => {
    setPendingPracticeTopic({
      topicId,
      titleAz: topic?.titleAz ?? 'Seçilmiş mövzu',
      subjectId: topic?.subjectId ?? selectedSubject,
    });
    router.replace(ROUTES.practice);
  };

  const topBar = (
    <View
      style={{
        flexDirection: 'row',
        alignItems: 'center',
        gap: space.sm,
        paddingHorizontal: space.screen,
        paddingTop: space.xs,
        paddingBottom: space.sm,
      }}
    >
      <IconButton
        icon={<X size={20} color={p.text} />}
        onPress={closeLesson}
        accessibilityLabel="Dərsi bağla"
      />
      <View style={{ flex: 1 }}>
        <ProgressSegments total={Math.max(1, total)} index={finished ? total - 1 : cardIndex} color={color} />
      </View>
      <Txt variant="caption" tone="secondary" tabular>
        {counter}
      </Txt>
    </View>
  );

  if (finished) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
        {topBar}
        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{
            flexGrow: 1,
            justifyContent: 'center',
            paddingHorizontal: space.screen,
            paddingVertical: space.lg,
            gap: space.md,
          }}
        >
          <Card padding="lg" style={{ alignItems: 'center', gap: space.sm }}>
            <Mascot mood="cheer" size={148} />
            <Txt variant="title1" align="center">
              Dərs tamamlandı
            </Txt>
            <Txt variant="body" tone="secondary" align="center">
              {topic ? `«${topic.titleAz}» mövzusunu bitirdin.` : 'Bu mövzunu bitirdin.'}
            </Txt>
            {!result ? (
              <Txt variant="footnote" tone="tertiary" align="center">
                Nəticəni hesabına yazmaq üçün daxil ol.
              </Txt>
            ) : null}
          </Card>

          {result ? (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <StatTile
                icon={Sparkles}
                color={p.sun}
                value={result.xpEarned}
                unit="XP"
                label="Qazanılan"
              />
              <StatTile
                icon={Flame}
                color={p.accent}
                value={result.streakDays}
                unit="gün"
                label="Ardıcıllıq"
              />
            </View>
          ) : null}

          <View style={{ gap: space.xs, marginTop: space.xs }}>
            <ActionCard
              icon={Play}
              color={p.accent}
              title="Mövzu üzrə məşq et"
              meta="Öyrəndiklərini suallarla möhkəmlət"
              onPress={startPractice}
              emphasis
            />
            <Button label="Öyrən-ə qayıt" variant="ghost" onPress={() => router.replace(ROUTES.learn)} />
          </View>
        </ScrollView>
      </SafeAreaView>
    );
  }

  if (cards === null && !loadError) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
        {topBar}
        <ActivityIndicator color={p.accent} style={{ marginTop: space.xxl }} />
      </SafeAreaView>
    );
  }

  if (loadError || total === 0) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
        {topBar}
        <View style={{ paddingHorizontal: space.screen }}>
          {loadError ? (
            <EmptyState
              title="Dərs kartları yüklənmədi"
              body={loadError}
              actionLabel="Yenidən cəhd et"
              onAction={() => {
                setLoadError(null);
                setCards(null);
                void loadCards();
              }}
              mood="think"
            />
          ) : (
            <EmptyState
              title="Kartlar hazırlanır"
              body="Bu mövzu üzrə dərs kartları hələ əlavə olunmayıb."
              actionLabel="Öyrən-ə qayıt"
              onAction={() => router.replace(ROUTES.learn)}
              mood="calm"
            />
          )}
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
      {topBar}

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: space.screen,
          paddingBottom: space.xxl,
          gap: space.md,
        }}
      >
        {activeCard ? (
          <TusiSays
            mood={activeCard.cardType === 'checkpoint' ? 'think' : 'happy'}
            size={56}
            message={cardHint(activeCard, cardIndex)}
            tone="surface"
          />
        ) : null}

        {activeCard ? (
          <LessonCardView
            card={activeCard}
            choice={choices[activeCard.id] ?? null}
            onChoose={(key) => setChoices((current) => ({ ...current, [activeCard.id]: key }))}
          />
        ) : null}
      </ScrollView>

      <View
        style={{
          paddingHorizontal: space.screen,
          paddingTop: space.sm,
          paddingBottom: space.sm,
          gap: space.xs,
        }}
      >
        {completeError ? (
          <Txt variant="footnote" tone="negative" align="center">
            {completeError}
          </Txt>
        ) : null}

        <Button
          label={isLastCard ? 'Dərsi bitir' : 'Növbəti'}
          loading={completing}
          onPress={() => {
            if (isLastCard) {
              void finishLesson();
              return;
            }
            setCardIndex((current) => Math.min(total - 1, current + 1));
          }}
        />
      </View>
    </SafeAreaView>
  );
}
