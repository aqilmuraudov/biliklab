import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useLocalSearchParams, useRouter } from 'expo-router';
import {
  Check,
  ChevronLeft,
  ChevronRight,
  CircleCheck,
  Clock,
  HelpCircle,
  MinusCircle,
  Send,
  ShieldCheck,
  Timer,
  X,
  XCircle,
} from 'lucide-react-native';
import { SUBJECT_IDS, SUBJECT_META } from '@biliklab/shared';
import type {
  ExamDebriefDto,
  ExamResultDto,
  ExamSummaryDto,
  QuestionPublicDto,
  QuestionSolutionDto,
  SubjectId,
} from '@biliklab/shared';
import { ApiError, api } from '../../src/lib/api';
import { ROUTES } from '../../src/lib/routes';
import { useAppStore } from '../../src/store/useAppStore';
import { useTheme } from '../../src/theme/ThemeProvider';
import {
  Button,
  Card,
  EmptyState,
  HalfGauge,
  IconButton,
  IconTile,
  ProgressLine,
  Ring,
  Screen,
  SectionHeader,
  StatTile,
  TusiSays,
  Txt,
  radius,
  space,
  withAlpha,
} from '../../src/ui';
import {
  OpenAnswerInput,
  OptionList,
  QuestionBody,
  QuestionHeader,
  answerToText,
  isAnswerBlank,
  optionText,
  splitMultiAnswer,
} from '../../src/features/question';
import { ordinalAz } from '../../src/lib/format';

type Phase = 'intro' | 'running' | 'result' | 'review';

function formatClock(totalSeconds: number): string {
  const safe = Math.max(0, totalSeconds);
  const minutes = Math.floor(safe / 60);
  const seconds = safe % 60;
  return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`;
}

export default function ExamScreen() {
  const { p, subjectColor } = useTheme();
  const router = useRouter();
  const params = useLocalSearchParams<{ id: string }>();
  const accessToken = useAppStore((state) => state.accessToken);
  const addLocalXp = useAppStore((state) => state.addLocalXp);
  const setPendingPracticeTopic = useAppStore((state) => state.setPendingPracticeTopic);

  const examId = typeof params.id === 'string' ? params.id : '';

  const [phase, setPhase] = useState<Phase>('intro');
  const [meta, setMeta] = useState<ExamSummaryDto | null>(null);
  const [loadingMeta, setLoadingMeta] = useState(true);
  const [metaError, setMetaError] = useState<string | null>(null);
  const [starting, setStarting] = useState(false);
  const [startError, setStartError] = useState<string | null>(null);
  const [proBlocked, setProBlocked] = useState(false);

  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [questions, setQuestions] = useState<QuestionPublicDto[]>([]);
  const [index, setIndex] = useState(0);
  const [answers, setAnswers] = useState<Record<string, unknown>>({});
  const [remaining, setRemaining] = useState(0);
  const [submitting, setSubmitting] = useState(false);
  const [confirming, setConfirming] = useState(false);
  const [result, setResult] = useState<ExamResultDto | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [debrief, setDebrief] = useState<ExamDebriefDto | null>(null);

  /** Nəticə hazır olduqdan sonra Tusi təhlili bir dəfə yüklənir. */
  useEffect(() => {
    if (!result || !accessToken) return;
    let active = true;
    void api.exams
      .debrief(result.attemptId, accessToken)
      .then((dto) => {
        if (active) setDebrief(dto);
      })
      .catch(() => undefined);
    return () => {
      active = false;
    };
  }, [result, accessToken]);

  const deadlineRef = useRef<number>(0);
  const startedAtRef = useRef<number>(0);
  const questionStartedRef = useRef<number>(Date.now());
  /** Göndərmə iki dəfə başlamasın (taymer + istifadəçi düyməsi). */
  const submittingRef = useRef(false);
  const spentRef = useRef<Record<string, number>>({});
  const navRef = useRef<ScrollView>(null);

  const current = questions[index];
  const unansweredCount = questions.filter((q) => isAnswerBlank(answers[q.id], q.questionType)).length;

  // Naviqatorda cari sual həmişə görünsün (40 dairə + 8 boşluq)
  useEffect(() => {
    navRef.current?.scrollTo({ x: Math.max(0, index * (40 + space.xs) - 120), animated: true });
  }, [index]);

  /* --------------------------- İmtahan məlumatı --------------------------- */
  const loadMeta = useCallback(async () => {
    setLoadingMeta(true);
    setMetaError(null);
    try {
      const exams = await api.exams.list();
      const found = exams.find((item) => item.id === examId) ?? null;
      if (!found) {
        setMetaError('Bu sınaq tapılmadı. Siyahıya qayıt və başqa sınaq seç.');
        return;
      }
      setMeta(found);
    } catch (error) {
      setMetaError(
        error instanceof ApiError ? error.message : 'Sınaq məlumatı gəlmədi. Bağlantını yoxla.'
      );
    } finally {
      setLoadingMeta(false);
    }
  }, [examId]);

  useEffect(() => {
    void loadMeta();
  }, [loadMeta]);

  /* ------------------------------ Ayırıcı vaxt ------------------------------ */
  const commitSpent = () => {
    if (!current) return;
    const seconds = Math.max(0, Math.round((Date.now() - questionStartedRef.current) / 1000));
    spentRef.current[current.id] = (spentRef.current[current.id] ?? 0) + seconds;
    questionStartedRef.current = Date.now();
  };

  useEffect(() => {
    if (phase !== 'running') return;
    const tick = () => setRemaining(Math.max(0, Math.round((deadlineRef.current - Date.now()) / 1000)));
    tick();
    const timer = setInterval(tick, 1000);
    return () => clearInterval(timer);
  }, [phase]);

  /* -------------------------------- Başla -------------------------------- */
  const beginExam = async () => {
    if (!accessToken) {
      router.push(ROUTES.login);
      return;
    }

    setStarting(true);
    setStartError(null);
    setProBlocked(false);

    try {
      const response = await api.exams.start(examId, accessToken);
      const deadline = new Date(response.expiresAt).getTime();

      setMeta(response.exam);
      setAttemptId(response.attemptId);
      setQuestions(response.questions);
      setAnswers({});
      setIndex(0);
      setResult(null);
      setSubmitError(null);
      setConfirming(false);
      spentRef.current = {};
      questionStartedRef.current = Date.now();
      startedAtRef.current = Date.now();
      deadlineRef.current = Number.isFinite(deadline) ? deadline : Date.now() + response.exam.durationMinutes * 60000;
      setRemaining(Math.max(0, Math.round((deadlineRef.current - Date.now()) / 1000)));
      setPhase('running');
    } catch (error) {
      if (error instanceof ApiError && (error.status === 403 || error.code === 'PRO_REQUIRED')) {
        setProBlocked(true);
        return;
      }
      setStartError(
        error instanceof ApiError ? error.message : 'Sınaq başlamadı. Bağlantını yoxla.'
      );
    } finally {
      setStarting(false);
    }
  };

  /* ------------------------------- Bitir -------------------------------- */
  const finishExam = async () => {
    if (!attemptId || !accessToken || submittingRef.current) return;

    submittingRef.current = true;
    setSubmitting(true);
    setSubmitError(null);
    commitSpent();

    const durationSeconds = Math.max(1, Math.round((Date.now() - startedAtRef.current) / 1000));

    try {
      const response = await api.exams.submit(
        attemptId,
        {
          durationSeconds,
          answers: questions.map((question) => {
            const raw = answers[question.id];
            return {
              questionId: question.id,
              answer:
                raw === undefined
                  ? null
                  : question.questionType === 'open_multi' && typeof raw === 'string'
                    ? splitMultiAnswer(raw)
                    : raw,
              timeSpentSeconds: spentRef.current[question.id] ?? 0,
            };
          }),
        },
        accessToken
      );

      setResult(response);
      addLocalXp(response.xpEarned);
      setConfirming(false);
      setPhase('result');
    } catch (error) {
      setSubmitError(
        error instanceof ApiError ? error.message : 'Nəticə gəlmədi. Bağlantını yoxla.'
      );
    } finally {
      submittingRef.current = false;
      setSubmitting(false);
    }
  };

  // Vaxt bitəndə avtomatik yekunlaşdırılır.
  useEffect(() => {
    if (phase !== 'running' || remaining > 0 || !attemptId) return;
    void finishExam();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [phase, remaining, attemptId]);

  const goToQuestion = (nextIndex: number) => {
    if (nextIndex < 0 || nextIndex >= questions.length) return;
    commitSpent();
    setIndex(nextIndex);
  };

  const setAnswer = (value: unknown) => {
    if (!current) return;
    setAnswers((prev) => ({ ...prev, [current.id]: value }));
  };

  /* ------------------------------- Ekranlar ------------------------------- */

  if (proBlocked) {
    return (
      <Screen>
        <EmptyState
          title="Bu sınaq Pro abunəsi ilə açılır"
          body="Tam DİM sınaqları və nəticə bölgüsü Pro abunəsində açıqdır. Gündəlik məşq və dərslər həmişə pulsuzdur."
          mood="think"
        />
        <Button label="Geri" variant="ghost" onPress={() => router.back()} />
      </Screen>
    );
  }

  if (loadingMeta) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={p.accent} />
        </View>
      </SafeAreaView>
    );
  }

  if (metaError || !meta) {
    return (
      <Screen>
        <EmptyState
          title="Sınaq açılmadı"
          body={metaError ?? 'Sınaq məlumatı tapılmadı.'}
          actionLabel="Yenidən cəhd et"
          onAction={() => void loadMeta()}
          mood="think"
        />
      </Screen>
    );
  }

  if (phase === 'intro') {
    const cleanTitle = meta.titleAz.replace(/\s*\((Pulsuz|Pro)\)\s*$/i, '');

    return (
      <Screen title={cleanTitle}>
        <View style={{ flexDirection: 'row', gap: space.xs }}>
          <StatTile icon={HelpCircle} color={p.accent} value={meta.totalQuestions} label="Sual" />
          <StatTile icon={Timer} color={subjectColor('math')} value={meta.durationMinutes} unit="dəq" label="Vaxt" />
        </View>

        <View style={{ marginTop: space.xl }}>
          <SectionHeader title="Qaydalar" />
          <Card style={{ gap: space.md }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <IconTile icon={Clock} color={p.accent} size={36} />
              <Txt variant="footnote" tone="secondary" style={{ flex: 1 }}>
                Vaxt başlayandan sonra dayanmır. İstədiyin suala qayıda bilərsən.
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <IconTile icon={ShieldCheck} color={p.positive} size={36} />
              <Txt variant="footnote" tone="secondary" style={{ flex: 1 }}>
                Səhv cavab düzgün cavabı aparmır.
              </Txt>
            </View>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <IconTile icon={Send} color={subjectColor('english')} size={36} />
              <Txt variant="footnote" tone="secondary" style={{ flex: 1 }}>
                Vaxt bitəndə cavablar avtomatik göndərilir.
              </Txt>
            </View>
          </Card>
        </View>

        {startError ? (
          <Txt variant="footnote" tone="negative" style={{ marginTop: space.md }}>
            {startError}
          </Txt>
        ) : null}

        <View style={{ marginTop: space.xxl, gap: space.xs }}>
          <Button label="Başla" onPress={() => void beginExam()} loading={starting} />
          <Button label="Geri" variant="ghost" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  if (phase === 'result' && result) {
    return (
      <Screen title="Nəticə">
        <Card padding="lg" style={{ alignItems: 'center' }}>
          <HalfGauge value={result.dimScoreTotal} max={300} width={240} />
          <View style={{ alignItems: 'center', marginTop: -space.xxl }}>
            <Txt variant="display" tabular>
              {Math.round(result.dimScoreTotal)}
            </Txt>
            <Txt variant="footnote" tone="secondary">
              300 baldan
            </Txt>
          </View>
        </Card>

        <View style={{ flexDirection: 'row', gap: space.xs, marginTop: space.sm }}>
          <StatTile icon={CircleCheck} color={p.positive} value={result.correctCount} label="Düz" />
          <StatTile icon={XCircle} color={p.negative} value={result.wrongCount} label="Səhv" />
          <StatTile icon={MinusCircle} color={p.textTertiary} value={result.blankCount} label="Boş" />
        </View>

        <View style={{ marginTop: space.lg }}>
          <TusiSays
            mood={debrief ? 'think' : 'calm'}
            size={68}
            tone="accent"
            message={
              debrief
                ? debrief.insight.headline
                : 'Nəticəni təhlil edirəm: hansı sualda vaxt itirdiyini və hansı mövzunun bal apardığını yoxlayıram.'
            }
          />
          {debrief ? (
            <Card padding="md" style={{ marginTop: space.sm, gap: space.xs }}>
              <Txt variant="caption" tone="secondary">
                NƏ GÖRDÜM
              </Txt>
              <Txt variant="footnote" tone="secondary">
                {debrief.insight.pattern}
              </Txt>
              <Txt variant="footnote" tone="secondary">
                {debrief.insight.action}
              </Txt>
              {debrief.insight.nextStepTopicId && debrief.insight.nextStepSubjectId ? (
                <Button
                  label="Bu mövzunu məşq et"
                  variant="secondary"
                  size="md"
                  style={{ marginTop: space.xxs }}
                  onPress={() => {
                    setPendingPracticeTopic({
                      topicId: debrief.insight.nextStepTopicId as string,
                      titleAz: debrief.insight.nextStepTitleAz ?? 'Seçilmiş mövzu',
                      subjectId: debrief.insight.nextStepSubjectId as SubjectId,
                    });
                    router.push(ROUTES.practice);
                  }}
                />
              ) : null}
            </Card>
          ) : null}
        </View>

        {debrief && debrief.topics.length > 0 ? (
          <View style={{ marginTop: space.xl }}>
            <SectionHeader title="Mövzular üzrə" />
            <View style={{ gap: space.xs }}>
              {debrief.topics.slice(0, 4).map((topic) => (
                <View key={topic.topicId} style={{ gap: space.xxs }}>
                  <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                    <Txt variant="footnote" style={{ flex: 1 }}>
                      {topic.topicTitleAz}
                    </Txt>
                    <Txt variant="caption" tone="secondary" tabular>
                      {topic.correct}/{topic.total}
                    </Txt>
                  </View>
                  <ProgressLine
                    value={topic.accuracyPct}
                    color={
                      topic.accuracyPct >= 70 ? p.positive : topic.accuracyPct >= 40 ? p.sun : p.negative
                    }
                  />
                </View>
              ))}
            </View>
          </View>
        ) : null}

        <View style={{ marginTop: space.xl }}>
          <SectionHeader title="Fənlər üzrə" />
          <View style={{ flexDirection: 'row', gap: space.xs }}>
            {SUBJECT_IDS.map((subjectId: SubjectId) => {
              const score = Math.round(result.subjectScores[subjectId] ?? 0);
              const color = subjectColor(subjectId);
              return (
                <Card
                  key={subjectId}
                  padding="sm"
                  style={{ flex: 1, alignItems: 'center', gap: space.xs, paddingVertical: space.md }}
                >
                  <Ring value={score} size={72} stroke={8} color={color}>
                    <Txt variant="callout" tabular>
                      {score}
                    </Txt>
                  </Ring>
                  <Txt variant="footnote" align="center">
                    {SUBJECT_META[subjectId].nameAz}
                  </Txt>
                  <Txt variant="caption" tone="tertiary" tabular>
                    / 100
                  </Txt>
                </Card>
              );
            })}
          </View>
        </View>

        <View style={{ marginTop: space.xxl, gap: space.xs }}>
          <Button label="Səhvlərə bax" onPress={() => setPhase('review')} />
          <Button label="Bitir" variant="ghost" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  if (phase === 'review' && result) {
    const solutionById = new Map<string, QuestionSolutionDto>(
      result.solutions.map((solution) => [solution.questionId, solution])
    );

    return (
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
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
            accessibilityLabel="Sınaqdan çıx"
          />
          <Txt variant="title3" style={{ flex: 1 }} accessibilityRole="header">
            Səhvlərə baxış
          </Txt>
        </View>

        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: space.screen,
            paddingBottom: space.xxl,
            gap: space.lg,
          }}
          showsVerticalScrollIndicator={false}
        >
          {questions.map((question, i) => {
            const solution = solutionById.get(question.id);
            const chosen = answers[question.id];
            const chosenText = isAnswerBlank(chosen, question.questionType)
              ? 'Boş buraxılıb'
              : question.questionType === 'mcq' && typeof chosen === 'string'
                ? `${chosen}) ${optionText(question.options, chosen)}`
                : answerToText(chosen);
            const correctText = solution ? answerToText(solution.correctAnswer) : 'Tapılmadı';
            const isCorrect = solution?.isCorrect ?? false;

            return (
              <Card
                key={question.id}
                style={{ backgroundColor: isCorrect ? p.positiveSoft : p.negativeSoft, gap: space.xs }}
              >
                <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.xs }}>
                  <IconTile
                    icon={isCorrect ? Check : X}
                    color={isCorrect ? p.positive : p.negative}
                    size={28}
                  />
                  <Txt variant="caption" tone="secondary" tabular>
                    {ordinalAz(i + 1)} SUAL
                  </Txt>
                </View>
                <QuestionBody promptMarkdown={question.promptMarkdown} />
                <View style={{ gap: 2 }}>
                  <Txt variant="footnote" tone="secondary">
                    Sənin cavabın
                  </Txt>
                  <Txt variant="callout" tone={isCorrect ? 'positive' : 'negative'}>
                    {chosenText}
                  </Txt>
                </View>
                {!isCorrect ? (
                  <View style={{ gap: 2 }}>
                    <Txt variant="footnote" tone="secondary">
                      Düzgün cavab
                    </Txt>
                    <Txt variant="callout" tone="positive">
                      {question.questionType === 'mcq'
                        ? `${correctText}) ${optionText(question.options, correctText)}`
                        : correctText}
                    </Txt>
                  </View>
                ) : null}
                {solution && solution.solutionSteps.length > 0 ? (
                  <View style={{ gap: 2, marginTop: space.xxs }}>
                    <Txt variant="caption" tone="secondary">
                      HƏLL YOLU
                    </Txt>
                    {solution.solutionSteps.map((step, stepIndex) => (
                      <Txt key={stepIndex} variant="footnote" tone="secondary">
                        {stepIndex + 1}. {step}
                      </Txt>
                    ))}
                  </View>
                ) : null}
              </Card>
            );
          })}
        </ScrollView>

        <View style={{ paddingHorizontal: space.screen, paddingBottom: space.md }}>
          <Button label="Bitir" variant="secondary" onPress={() => router.back()} />
        </View>
      </SafeAreaView>
    );
  }

  /* ------------------------------- İmtahan ------------------------------- */
  const urgent = remaining <= 300;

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
            paddingBottom: space.sm,
          }}
        >
          <IconButton
            icon={<X size={18} color={p.textSecondary} />}
            onPress={() => setConfirming(true)}
            accessibilityLabel="Sınağı yekunlaşdır"
          />
          <View style={{ flex: 1 }}>
            <ProgressLine
              value={questions.length === 0 ? 0 : (Object.keys(answers).length / questions.length) * 100}
            />
          </View>
          <View
            style={{
              flexDirection: 'row',
              alignItems: 'center',
              gap: space.xxs,
              paddingHorizontal: space.sm,
              paddingVertical: space.xxs,
              borderRadius: radius.pill,
              backgroundColor: urgent ? p.negativeSoft : p.card,
            }}
          >
            <Timer size={15} color={urgent ? p.negative : p.textSecondary} />
            <Txt variant="callout" tone={urgent ? 'negative' : 'primary'} tabular>
              {formatClock(remaining)}
            </Txt>
          </View>
        </View>

        <View style={{ paddingHorizontal: space.screen, paddingBottom: space.sm }}>
          <ScrollView
            ref={navRef}
            horizontal
            showsHorizontalScrollIndicator={false}
            contentContainerStyle={{ gap: space.xs, paddingVertical: 2 }}
          >
            {questions.map((question, i) => {
              const answered = !isAnswerBlank(answers[question.id], question.questionType);
              const active = i === index;
              return (
                <Pressable
                  key={question.id}
                  accessibilityRole="button"
                  accessibilityLabel={`${ordinalAz(i + 1)} sual`}
                  accessibilityState={{ selected: active }}
                  onPress={() => goToQuestion(i)}
                  style={{
                    minWidth: 40,
                    height: 40,
                    paddingHorizontal: space.xs,
                    borderRadius: radius.pill,
                    alignItems: 'center',
                    justifyContent: 'center',
                    backgroundColor: active ? p.accent : answered ? p.accentSoft : p.card,
                    borderWidth: !active && answered ? 1 : 0,
                    borderColor: withAlpha(p.accent, 0.35),
                  }}
                >
                  <Txt
                    variant="footnote"
                    color={active ? p.textOnAccent : answered ? p.accent : p.textTertiary}
                    tabular
                  >
                    {i + 1}
                  </Txt>
                </Pressable>
              );
            })}
          </ScrollView>
        </View>

        <ScrollView
          contentContainerStyle={{
            paddingHorizontal: space.screen,
            paddingBottom: space.xxl,
            gap: space.lg,
          }}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {current ? (
            <>
              <QuestionHeader subjectId={current.subjectId} index={index + 1} total={questions.length} />
              <QuestionBody promptMarkdown={current.promptMarkdown} />
              {current.questionType === 'mcq' && current.options ? (
                <OptionList
                  options={current.options}
                  selectedKey={typeof answers[current.id] === 'string' ? (answers[current.id] as string) : null}
                  onSelect={setAnswer}
                />
              ) : (
                <OpenAnswerInput
                  questionType={current.questionType}
                  options={current.options}
                  answer={answers[current.id] ?? ''}
                  onChangeAnswer={setAnswer}
                />
              )}
            </>
          ) : null}

        </ScrollView>

        <View
          style={{
            paddingHorizontal: space.screen,
            paddingTop: space.sm,
            paddingBottom: space.md,
            gap: space.sm,
          }}
        >
          {submitError ? (
            <Card tone="surface" style={{ gap: space.xs }}>
              <Txt variant="callout">
                {remaining === 0 ? 'Vaxt bitdi, nəticə göndərilmədi' : 'Nəticə göndərilmədi'}
              </Txt>
              <Txt variant="footnote" tone="secondary">
                {submitError}
              </Txt>
              <Button
                label="Yenidən göndər"
                onPress={() => void finishExam()}
                loading={submitting}
              />
              <Button
                label={remaining === 0 ? 'Bitir' : 'Sınağa qayıt'}
                variant="ghost"
                onPress={() => {
                  if (remaining === 0) {
                    router.back();
                    return;
                  }
                  setSubmitError(null);
                }}
              />
            </Card>
          ) : confirming ? (
            <Card tone="surface" style={{ gap: space.xs }}>
              <Txt variant="callout">Sınağı yekunlaşdıraq?</Txt>
              <Txt variant="footnote" tone="secondary">
                {unansweredCount > 0
                  ? `${unansweredCount} sual boş qalıb və boş sayılacaq. Bu addım geri qaytarılmır.`
                  : 'Bütün suallar cavablandırılıb. Bu addım geri qaytarılmır.'}
              </Txt>
              <Button
                label="Bəli, yekunlaşdır"
                onPress={() => void finishExam()}
                loading={submitting}
              />
              <Button label="Davam et" variant="ghost" onPress={() => setConfirming(false)} />
            </Card>
          ) : (
            <View style={{ flexDirection: 'row', gap: space.sm }}>
              <Button
                label="Əvvəlki"
                variant="secondary"
                size="md"
                fullWidth={false}
                icon={<ChevronLeft size={18} color={p.text} />}
                onPress={() => goToQuestion(index - 1)}
                disabled={index === 0}
                style={{ flex: 1 }}
              />
              {index + 1 < questions.length ? (
                <Button
                  label="Növbəti"
                  variant="secondary"
                  size="md"
                  fullWidth={false}
                  icon={<ChevronRight size={18} color={p.text} />}
                  iconPosition="right"
                  onPress={() => goToQuestion(index + 1)}
                  style={{ flex: 1 }}
                />
              ) : (
                <Button
                  label="Yekunlaşdır"
                  size="md"
                  fullWidth={false}
                  onPress={() => setConfirming(true)}
                  style={{ flex: 1 }}
                />
              )}
            </View>
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
