import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useLocalSearchParams, useRouter } from 'expo-router';
import { AlertCircle, CircleCheck, Clock, RotateCcw, Sparkles, X } from 'lucide-react-native';
import type {
  PracticeAttemptResultDto,
  PracticeSessionQuestionDto,
  SubjectId,
} from '@biliklab/shared';
import { AiTutorDrawer } from '../src/components/AiTutorDrawer';
import { MistakeCoachSheet } from '../src/features/mistake/MistakeCoachSheet';
import type { AiTutorQuestionContext } from '../src/components/AiTutorDrawer';
import { ApiError, api } from '../src/lib/api';
import { ROUTES } from '../src/lib/routes';
import { parseMathVisual } from '@biliklab/shared';
import { useAppStore } from '../src/store/useAppStore';
import { useTheme } from '../src/theme/ThemeProvider';
import {
  Button,
  Card,
  EmptyState,
  IconButton,
  IconTile,
  ListRow,
  Mascot,
  ProgressLine,
  Ring,
  Screen,
  SectionHeader,
  StatTile,
  Txt,
  space,
} from '../src/ui';
import {
  FeedbackPanel,
  OpenAnswerInput,
  OptionList,
  QuestionBody,
  QuestionHeader,
  answerToText,
  isAnswerBlank,
  optionText,
  splitMultiAnswer,
} from '../src/features/question';

type Stage = 'loading' | 'session' | 'summary' | 'error';
type SessionMode = 'daily' | 'weak' | 'topic';

interface TopicTarget {
  topicId: string;
  titleAz: string;
  subjectId: SubjectId;
}

interface CheckedAnswer {
  isCorrect: boolean;
  correctKey: string | null;
  correctAnswerText: string;
  solutionSteps: string[];
  distractorNote: string | null;
  usedAiHint: boolean;
  timeSpentSeconds: number;
}

const API_MODE = {
  daily: 'daily_drill',
  weak: 'weak_review',
  topic: 'topic_practice',
} as const;

export default function PracticeScreen() {
  const { p } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ mode?: string }>();

  const accessToken = useAppStore((state) => state.accessToken);
  const pendingPracticeTopic = useAppStore((state) => state.pendingPracticeTopic);
  const setPendingPracticeTopic = useAppStore((state) => state.setPendingPracticeTopic);
  const addLocalXp = useAppStore((state) => state.addLocalXp);

  const [stage, setStage] = useState<Stage>('loading');
  const [mode, setMode] = useState<SessionMode>('daily');
  const [topic, setTopic] = useState<TopicTarget | null>(null);
  const [questions, setQuestions] = useState<PracticeSessionQuestionDto[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [checked, setChecked] = useState<Record<string, CheckedAnswer>>({});
  const [checking, setChecking] = useState(false);
  const [checkError, setCheckError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [hintOpen, setHintOpen] = useState(false);
  const [mistakeOpen, setMistakeOpen] = useState(false);
  const [usedHintIds, setUsedHintIds] = useState<Record<string, boolean>>({});
  const [elapsedSeconds, setElapsedSeconds] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [result, setResult] = useState<PracticeAttemptResultDto | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const questionStartedAt = useRef<number>(Date.now());
  /** Cavab yoxlananda izah panelinə — orada lövhə və Tusi düymələri var. */
  const scrollRef = useRef<ScrollView>(null);
  const revealFeedback = () => {
    setTimeout(() => scrollRef.current?.scrollToEnd({ animated: true }), 350);
  };

  const current = questions[index];
  const currentChecked = current ? checked[current.id] : undefined;
  /** Riyaziyyat sualı tanınan şablona uyğundursa lövhədə göstərmək olar. */
  const visualSpec =
    current && current.subjectId === 'math' ? parseMathVisual(current.promptMarkdown) : null;
  const answeredCount = Object.keys(checked).length;

  const resetSession = useCallback(() => {
    setQuestions([]);
    setIndex(0);
    setAnswers({});
    setChecked({});
    setChecking(false);
    setCheckError(null);
    setLoadError(null);
    setUsedHintIds({});
    setElapsedSeconds(0);
    setResult(null);
    setSubmitError(null);
    questionStartedAt.current = Date.now();
  }, []);

  const loadSession = useCallback(
    async (target: TopicTarget | null, nextMode: SessionMode) => {
      resetSession();
      setMode(nextMode);
      setTopic(target);
      setStage('loading');

      if (!accessToken) {
        setLoadError('Məşq üçün hesabına daxil olmalısan.');
        setStage('error');
        return;
      }

      try {
        const session = await api.practice.session(
          {
            mode: nextMode,
            subjectId: nextMode === 'topic' ? target?.subjectId : 'all',
            topicId: target?.topicId,
            limit: 10,
          },
          accessToken
        );

        if (session.questions.length === 0) {
          setLoadError('Bu seçim üzrə sual hələ hazır deyil. Başqa mövzu seç və ya sonra yenidən bax.');
          setStage('error');
          return;
        }

        setQuestions(session.questions);
        setStage('session');
      } catch (error) {
        setLoadError(
          error instanceof ApiError ? error.message : 'Sessiya açılmadı. Bağlantını yoxla.'
        );
        setStage('error');
      }
    },
    [accessToken, resetSession]
  );

  /**
   * Öyrən ekranından konkret mövzu seçilibsə həmin mövzudan, əks halda gündəlik
   * qarışıq sessiyadan başlayır. Ekran bir dəfə açılır — geri qayıdanda yenidən başlamır.
   */
  const started = useRef(false);
  useFocusEffect(
    useCallback(() => {
      if (started.current) return;
      started.current = true;

      const target = pendingPracticeTopic;
      if (target) {
        setPendingPracticeTopic(null);
        void loadSession(
          { topicId: target.topicId, titleAz: target.titleAz, subjectId: target.subjectId },
          'topic'
        );
        return;
      }

      // Başqa ekranlar zəif mövzu məşqini `?mode=weak` ilə aça bilər.
      void loadSession(null, params.mode === 'weak' ? 'weak' : 'daily');
    }, [pendingPracticeTopic, setPendingPracticeTopic, loadSession, params.mode])
  );

  useEffect(() => {
    if (stage !== 'session') return;
    const timer = setInterval(() => setElapsedSeconds((value) => value + 1), 1000);
    return () => clearInterval(timer);
  }, [stage]);

  const toApiAnswer = (question: PracticeSessionQuestionDto, raw: unknown): unknown => {
    if (question.questionType === 'open_multi' && typeof raw === 'string') {
      return splitMultiAnswer(raw);
    }
    return raw;
  };

  const checkAnswer = async () => {
    if (!current) return;
    const raw = answers[current.id];
    if (isAnswerBlank(raw, current.questionType)) return;

    setChecking(true);
    setCheckError(null);

    const timeSpentSeconds = Math.max(1, Math.round((Date.now() - questionStartedAt.current) / 1000));

    try {
      const solution = await api.curriculum.checkQuestion(current.id, toApiAnswer(current, raw), accessToken ?? '');
      const correctText =
        current.questionType === 'mcq'
          ? `${answerToText(solution.correctAnswer)}) ${optionText(
              current.options,
              answerToText(solution.correctAnswer)
            )}`
          : answerToText(solution.correctAnswer);

      const chosenKey = typeof raw === 'string' ? raw : null;
      const distractorNote =
        !solution.isCorrect && chosenKey && solution.distractorNotes
          ? solution.distractorNotes[chosenKey] ?? null
          : null;

      setChecked((prev) => ({
        ...prev,
        [current.id]: {
          isCorrect: solution.isCorrect,
          correctKey:
            current.questionType === 'mcq' ? answerToText(solution.correctAnswer) : null,
          correctAnswerText: correctText,
          solutionSteps: solution.solutionSteps,
          distractorNote,
          usedAiHint: Boolean(usedHintIds[current.id]),
          timeSpentSeconds,
        },
      }));
      revealFeedback();
    } catch (error) {
      setCheckError(
        error instanceof ApiError ? error.message : 'Cavabı yoxlamaq alınmadı. Yenidən cəhd et.'
      );
    } finally {
      setChecking(false);
    }
  };

  const finishSession = async () => {
    if (!accessToken) {
      setSubmitError('Nəticəni saxlamaq üçün hesabına daxil ol.');
      setStage('summary');
      return;
    }

    setSubmitting(true);
    setSubmitError(null);

    const payload = questions.map((question) => {
      const raw = answers[question.id];
      return {
        questionId: question.id,
        answer: raw === undefined ? null : toApiAnswer(question, raw),
        timeSpentSeconds: checked[question.id]?.timeSpentSeconds ?? 0,
        usedAiHint: Boolean(usedHintIds[question.id]),
      };
    });

    try {
      const response = await api.practice.submitAttempt(
        { mode: API_MODE[mode], durationSeconds: elapsedSeconds, answers: payload },
        accessToken
      );
      setResult(response);
      addLocalXp(response.xpEarned, response.streakDays);
      setStage('summary');
    } catch (error) {
      setSubmitError(
        error instanceof ApiError ? error.message : 'Nəticə saxlanmadı. Bağlantını yoxla.'
      );
      setStage('summary');
    } finally {
      setSubmitting(false);
    }
  };

  const goNext = () => {
    setCheckError(null);
    questionStartedAt.current = Date.now();
    if (index + 1 < questions.length) {
      setIndex(index + 1);
      return;
    }
    void finishSession();
  };

  const hintContext: AiTutorQuestionContext | null = current
    ? {
        questionId: current.id,
        topicTitleAz: current.topicTitleAz,
        promptAz: current.promptMarkdown,
        chosenKey:
          currentChecked && !currentChecked.isCorrect && typeof answers[current.id] === 'string'
            ? (answers[current.id] as string)
            : null,
      }
    : null;

  /* ------------------------------- Xəta ------------------------------- */
  if (stage === 'error') {
    return (
      <Screen>
        <EmptyState
          title="Məşq açılmadı"
          body={loadError ?? 'Nəsə alınmadı. Bir də yoxlayaq.'}
          actionLabel="Yenidən cəhd et"
          onAction={() => void loadSession(topic, mode)}
          mood="think"
        />
      </Screen>
    );
  }

  /* ------------------------------ Yükləmə ------------------------------ */
  if (stage === 'loading' || !current) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center', gap: space.md }}>
          <Mascot mood="think" size={96} />
          <Txt variant="footnote" tone="secondary">
            Suallar hazırlanır…
          </Txt>
          <ActivityIndicator color={p.accent} />
        </View>
      </SafeAreaView>
    );
  }

  /* ------------------------------- Yekun ------------------------------- */
  if (stage === 'summary') {
    const localCorrect = Object.values(checked).filter((item) => item.isCorrect).length;
    const correctCount = result ? result.correctCount : localCorrect;
    const answered = Object.keys(checked).length;
    const accuracy = result
      ? Math.round(result.accuracyPct)
      : answered === 0
        ? 0
        : Math.round((localCorrect / answered) * 100);

    const reviewTopics: string[] = [];
    for (const question of questions) {
      const entry = checked[question.id];
      if (entry && !entry.isCorrect && !reviewTopics.includes(question.topicTitleAz)) {
        reviewTopics.push(question.topicTitleAz);
      }
    }

    const elapsedMinutes = Math.max(1, Math.round(elapsedSeconds / 60));
    const summaryLine =
      reviewTopics.length === 0
        ? `${questions.length} sualdan ${correctCount} düzgün cavab.`
        : `${questions.length} sualdan ${correctCount} düzgün. ${reviewTopics.length} mövzuda təkrar lazımdır.`;

    return (
      <Screen title="Məşq bitdi">
        <Card padding="lg" style={{ alignItems: 'center', gap: space.md }}>
          <Mascot mood={accuracy >= 70 ? 'cheer' : accuracy >= 40 ? 'happy' : 'encourage'} size={108} />
          <Ring
            value={accuracy}
            size={112}
            stroke={10}
            color={accuracy >= 70 ? p.positive : p.accent}
          >
            <Txt variant="title1" tabular>
              {accuracy}%
            </Txt>
            <Txt variant="caption" tone="secondary">
              dəqiqlik
            </Txt>
          </Ring>
          <Txt variant="footnote" tone="secondary" align="center">
            {summaryLine}
          </Txt>
        </Card>

        <View style={{ flexDirection: 'row', gap: space.xs, marginTop: space.sm }}>
          <StatTile
            icon={CircleCheck}
            color={p.positive}
            value={correctCount}
            unit={`/ ${questions.length}`}
            label="Düzgün"
          />
          <StatTile
            icon={Sparkles}
            color={p.sun}
            value={result ? result.xpEarned : 0}
            unit="XP"
            label="Qazanılan"
          />
          <StatTile
            icon={Clock}
            color={p.accent}
            value={elapsedMinutes}
            unit="dəq"
            label="Vaxt"
          />
        </View>

        {submitError ? (
          <Card tone="surface" style={{ marginTop: space.md, gap: space.sm }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <IconTile icon={AlertCircle} color={p.negative} size={36} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="callout">Nəticə saxlanmadı</Txt>
                <Txt variant="footnote" tone="secondary">
                  {submitError} Cavabların ekranda qalır, yenidən göndərə bilərsən.
                </Txt>
              </View>
            </View>
            <Button
              label="Yenidən göndər"
              variant="secondary"
              size="md"
              onPress={() => void finishSession()}
              loading={submitting}
            />
          </Card>
        ) : null}

        {reviewTopics.length > 0 ? (
          <View style={{ marginTop: space.xl }}>
            <SectionHeader title="Təkrar ediləcək mövzular" />
            <Card padding={0} style={{ paddingHorizontal: space.md }}>
              {reviewTopics.map((title, i) => (
                <ListRow
                  key={title}
                  icon={<IconTile icon={RotateCcw} color={p.accent} size={36} />}
                  title={title}
                  subtitle="Təkrar etməyə dəyər"
                  trailing={null}
                  divider={i < reviewTopics.length - 1}
                />
              ))}
            </Card>
          </View>
        ) : null}

        <View style={{ marginTop: space.xxl, gap: space.xs }}>
          <Button
            label="Yenə məşq et"
            onPress={() => void loadSession(topic, mode)}
            loading={submitting}
          />
          <Button label="Bitir" variant="ghost" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  /* ------------------------------- Sual ------------------------------- */
  const hasAnswer = isAnswerBlank(answers[current.id], current.questionType) === false;

  return (
    <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
      <KeyboardAvoidingView
        style={{ flex: 1 }}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
      >
        <View
          style={{
            flexDirection: 'row',
            alignItems: 'center',
            gap: space.sm,
            paddingHorizontal: space.screen,
            paddingTop: space.xs,
            paddingBottom: space.md,
          }}
        >
          <IconButton
            icon={<X size={18} color={p.textSecondary} />}
            onPress={() => router.back()}
            accessibilityLabel="Məşqdən çıx"
          />
          <View style={{ flex: 1 }}>
            <ProgressLine value={questions.length === 0 ? 0 : (answeredCount / questions.length) * 100} />
          </View>
          <Txt variant="footnote" tone="secondary" tabular>
            {answeredCount} / {questions.length}
          </Txt>
        </View>

        <ScrollView
          ref={scrollRef}
          contentContainerStyle={{
            paddingHorizontal: space.screen,
            paddingBottom: space.xxl,
            gap: space.lg,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          <QuestionHeader
            subjectId={current.subjectId}
            topicTitleAz={mode === 'topic' ? topic?.titleAz ?? current.topicTitleAz : current.topicTitleAz}
          />

          <QuestionBody promptMarkdown={current.promptMarkdown} />

          {current.questionType === 'mcq' && current.options ? (
            <OptionList
              options={current.options}
              selectedKey={typeof answers[current.id] === 'string' ? (answers[current.id] as string) : null}
              onSelect={(key) => setAnswers((prev) => ({ ...prev, [current.id]: key }))}
              revealed={Boolean(currentChecked)}
              correctKey={currentChecked?.correctKey ?? null}
            />
          ) : (
            <OpenAnswerInput
              questionType={current.questionType}
              options={current.options}
              answer={answers[current.id] ?? ''}
              onChangeAnswer={(value) => setAnswers((prev) => ({ ...prev, [current.id]: value }))}
              disabled={Boolean(currentChecked)}
            />
          )}

          {checkError ? (
            <Txt variant="footnote" tone="negative">
              {checkError}
            </Txt>
          ) : null}

          {currentChecked ? (
            <FeedbackPanel
              isCorrect={currentChecked.isCorrect}
              solutionSteps={currentChecked.solutionSteps}
              distractorNote={currentChecked.distractorNote}
              correctAnswerText={currentChecked.isCorrect ? null : currentChecked.correctAnswerText}
              onRequestHint={() => setHintOpen(true)}
              onAskTusi={() => setMistakeOpen(true)}
              onOpenBoard={
                visualSpec
                  ? () => {
                      const target =
                        visualSpec.kind === 'percent'
                          ? {
                              tab: 'faiz',
                              total: visualSpec.total ?? undefined,
                              percent: visualSpec.percent,
                            }
                          : visualSpec.kind === 'quadratic'
                            ? {
                                tab: 'qrafik',
                                kind: 'quadratic',
                                a: visualSpec.a,
                                b: visualSpec.b,
                                c: visualSpec.c,
                              }
                            : {
                                tab: 'tenlik',
                                a: visualSpec.a,
                                b: visualSpec.b,
                                c: visualSpec.c,
                              };
                      router.push(ROUTES.mathBoardWith(target));
                    }
                  : undefined
              }
              onMomentClose={revealFeedback}
            />
          ) : null}
        </ScrollView>

        <View
          style={{
            paddingHorizontal: space.screen,
            paddingTop: space.sm,
            paddingBottom: space.md,
          }}
        >
          <Button
            label={currentChecked ? (index + 1 < questions.length ? 'Növbəti' : 'Yekunlaşdır') : 'Yoxla'}
            onPress={() => {
              if (currentChecked) {
                goNext();
                return;
              }
              void checkAnswer();
            }}
            disabled={!currentChecked && !hasAnswer}
            loading={checking || submitting}
          />
        </View>
      </KeyboardAvoidingView>

      <AiTutorDrawer
        visible={hintOpen}
        onClose={() => setHintOpen(false)}
        context={hintContext}
        onHintUsed={() => setUsedHintIds((prev) => ({ ...prev, [current.id]: true }))}
      />

      <MistakeCoachSheet
        visible={mistakeOpen}
        onClose={() => setMistakeOpen(false)}
        target={
          currentChecked && !currentChecked.isCorrect
            ? {
                questionId: current.id,
                chosenKey:
                  typeof answers[current.id] === 'string' ? (answers[current.id] as string) : null,
                topicTitleAz: current.topicTitleAz,
              }
            : null
        }
        onRetry={(retry) => {
          void loadSession(
            { topicId: retry.topicId, titleAz: retry.titleAz, subjectId: retry.subjectId },
            'topic'
          );
        }}
      />
    </SafeAreaView>
  );
}
