import { useCallback, useEffect, useRef, useState } from 'react';
import { ActivityIndicator, KeyboardAvoidingView, Platform, Pressable, ScrollView, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useRouter } from 'expo-router';
import { BookOpen, CircleCheck, Clock, Compass, HelpCircle, Sparkles, X } from 'lucide-react-native';
import { SUBJECT_IDS, SUBJECT_META } from '@biliklab/shared';
import type {
  DiagnosticAnswerInput,
  DiagnosticCompleteResponse,
  DiagnosticQuestionDto,
  PlacementLevel,
  SubjectId,
} from '@biliklab/shared';
import { ApiError, api } from '../src/lib/api';
import { ordinalAz } from '../src/lib/format';
import { ROUTES } from '../src/lib/routes';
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
  SkyHero,
  StatTile,
  Txt,
  radius,
  space,
  withAlpha,
} from '../src/ui';
import { SUBJECT_ICON } from '../src/features/subjects';
import {
  OpenAnswerInput,
  OptionList,
  QuestionBody,
  QuestionHeader,
  isAnswerBlank,
  splitMultiAnswer,
} from '../src/features/question';

type Phase = 'intro' | 'running' | 'result';

/** Yerləşmə səviyyəsinin şagird üçün sadə adı — texniki söz yoxdur. */
const LEVEL_COPY: Record<PlacementLevel, { title: string; body: string }> = {
  foundation: {
    title: 'Başlanğıc səviyyə',
    body: 'Əsas mövzulardan başlayaraq planın quruldu.',
  },
  standard: {
    title: 'Orta səviyyə',
    body: 'Əsas baza yerindədir. Növbəti addım orta və çətin mövzulardır.',
  },
  advanced: {
    title: 'İrəli səviyyə',
    body: 'Əsas mövzular mənimsənilib. Fokus sürət və mürəkkəb suallardır.',
  },
};

export default function DiagnosticScreen() {
  const { p, subjectColor } = useTheme();
  const router = useRouter();

  const accessToken = useAppStore((state) => state.accessToken);
  const storedSubject = useAppStore((state) => state.selectedSubject);
  const setSelectedSubject = useAppStore((state) => state.setSelectedSubject);
  const saveDiagnosticPlacement = useAppStore((state) => state.saveDiagnosticPlacement);
  const addLocalXp = useAppStore((state) => state.addLocalXp);

  const [subjectId, setSubjectId] = useState<SubjectId>(storedSubject);
  const [phase, setPhase] = useState<Phase>('intro');
  const [attemptId, setAttemptId] = useState<string | null>(null);
  const [question, setQuestion] = useState<DiagnosticQuestionDto | null>(null);
  const [answeredCount, setAnsweredCount] = useState(0);
  const [totalQuestions, setTotalQuestions] = useState(0);
  const [answer, setAnswer] = useState<unknown>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);
  /** Bütün suallar cavablandı, amma nəticə serverdən gəlmədi. */
  const [completeFailed, setCompleteFailed] = useState(false);
  const [result, setResult] = useState<DiagnosticCompleteResponse | null>(null);

  const startedAt = useRef<number>(Date.now());

  useEffect(() => {
    startedAt.current = Date.now();
  }, [question?.id]);

  const startTest = useCallback(
    async (targetSubject: SubjectId) => {
      if (!accessToken) {
        setLoadError('Səviyyə testi üçün hesabına daxil olmalısan.');
        return;
      }

      setBusy(true);
      setLoadError(null);
      setError(null);
      setResult(null);
      setSelectedSubject(targetSubject);

      try {
        const response = await api.diagnostic.start(targetSubject, accessToken);
        setAttemptId(response.attemptId);
        setQuestion(response.question);
        setAnsweredCount(response.currentIndex);
        setTotalQuestions(response.totalQuestions);
        setAnswer(null);
        setPhase('running');
      } catch (reason) {
        setLoadError(
          reason instanceof ApiError ? reason.message : 'Test başlamadı. Bağlantını yoxla.'
        );
      } finally {
        setBusy(false);
      }
    },
    [accessToken, setSelectedSubject]
  );

  const completeTest = useCallback(
    async (currentAttemptId: string) => {
      if (!accessToken) return;
      setBusy(true);
      setError(null);
      setCompleteFailed(false);

      try {
        const response = await api.diagnostic.complete(currentAttemptId, accessToken);
        setResult(response);
        addLocalXp(response.xpEarned);
        saveDiagnosticPlacement(subjectId, {
          placementLevel: response.placementLevel,
          scorePct: Math.round(response.scorePct),
          detectedGapCount: response.detectedGaps.length,
          completedAt: new Date().toISOString(),
        });
        setPhase('result');
      } catch (reason) {
        setCompleteFailed(true);
        setError(
          reason instanceof ApiError ? reason.message : 'Nəticə gəlmədi. Yenidən cəhd et.'
        );
      } finally {
        setBusy(false);
      }
    },
    [accessToken, addLocalXp, saveDiagnosticPlacement, subjectId]
  );

  const submitAnswer = async () => {
    if (!question || !attemptId || !accessToken) return;
    if (isAnswerBlank(answer, question.questionType)) return;

    setBusy(true);
    setError(null);

    const timeSpentSeconds = Math.max(1, Math.round((Date.now() - startedAt.current) / 1000));
    const payload =
      question.questionType === 'open_multi' && typeof answer === 'string'
        ? splitMultiAnswer(answer)
        : answer;

    try {
      const response = await api.diagnostic.answer(
        attemptId,
        { questionId: question.id, answer: payload as DiagnosticAnswerInput['answer'], timeSpentSeconds },
        accessToken
      );

      setAnsweredCount(response.answeredCount);
      setTotalQuestions(response.totalQuestions);

      if (response.isCompleteReady || !response.nextQuestion) {
        await completeTest(attemptId);
        return;
      }

      setQuestion(response.nextQuestion);
      setAnswer(null);
    } catch (reason) {
      setError(
        reason instanceof ApiError ? reason.message : 'Cavab göndərilmədi. Yenidən cəhd et.'
      );
    } finally {
      setBusy(false);
    }
  };

  /* --------------------------------- Giriş --------------------------------- */
  if (phase === 'intro') {
    if (!accessToken) {
      return (
        <Screen>
          <EmptyState
            title="Səviyyə testi hesabla işləyir"
            body="Nəticən planına yazılsın deyə əvvəlcə hesabına daxil ol."
            actionLabel="Daxil ol"
            onAction={() => router.push(ROUTES.login)}
            mood="happy"
          />
        </Screen>
      );
    }

    if (loadError) {
      return (
        <Screen>
          <EmptyState
            title="Test başlamadı"
            body={loadError}
            actionLabel="Yenidən cəhd et"
            onAction={() => void startTest(subjectId)}
            mood="think"
          />
        </Screen>
      );
    }

    const activeColor = subjectColor(subjectId);

    return (
      <Screen hero={<SkyHero height={220} mood="think" />}>
        <View style={{ gap: space.xs, marginTop: space.md }}>
          <Txt variant="title1" accessibilityRole="header">
            Səviyyəni müəyyən edək
          </Txt>
          <Txt variant="body" tone="secondary">
            Cavablarına görə sualların çətinliyi avtomatik dəyişir.
          </Txt>
        </View>

        <View style={{ marginTop: space.xl }}>
          <SectionHeader title="Fənn seç" />
          <View style={{ flexDirection: 'row', gap: space.xs }}>
            {SUBJECT_IDS.map((id) => {
              const selected = id === subjectId;
              const color = subjectColor(id);
              const Icon = SUBJECT_ICON[id];
              return (
                <Pressable
                  key={id}
                  accessibilityRole="button"
                  accessibilityLabel={SUBJECT_META[id].nameAz}
                  accessibilityState={{ selected }}
                  onPress={() => setSubjectId(id)}
                  style={({ pressed }) => ({
                    flex: 1,
                    alignItems: 'center',
                    gap: space.xs,
                    paddingVertical: space.md,
                    paddingHorizontal: space.xs,
                    borderRadius: radius.lg,
                    backgroundColor: selected
                      ? withAlpha(color, 0.14)
                      : pressed
                        ? p.cardPressed
                        : p.card,
                    borderWidth: 1.5,
                    borderColor: selected ? color : 'transparent',
                  })}
                >
                  <IconTile icon={Icon} color={color} size={42} />
                  <Txt variant="footnote" align="center" color={selected ? color : p.text}>
                    {SUBJECT_META[id].nameAz}
                  </Txt>
                </Pressable>
              );
            })}
          </View>
        </View>

        <View style={{ flexDirection: 'row', gap: space.xs, marginTop: space.sm }}>
          <StatTile icon={HelpCircle} color={activeColor} value="~10" label="Sual" />
          <StatTile icon={Clock} color={p.accent} value={15} unit="dəq" label="Təxmini vaxt" />
        </View>

        <Card tone="surface" style={{ marginTop: space.sm }}>
          <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
            <IconTile icon={Compass} color={p.accent} size={40} />
            <View style={{ flex: 1, gap: 2 }}>
              <Txt variant="callout">Test zamanı cavab göstərilmir</Txt>
              <Txt variant="footnote" tone="secondary">
                Düzgün nəticə və boşluqlar test bitəndə çıxır.
              </Txt>
            </View>
          </View>
        </Card>

        <View style={{ marginTop: space.xxl, gap: space.xs }}>
          <Button label="Başla" onPress={() => void startTest(subjectId)} loading={busy} />
          <Button label="Geri" variant="ghost" onPress={() => router.back()} />
        </View>
      </Screen>
    );
  }

  /* --------------------------------- Nəticə --------------------------------- */
  if (phase === 'result' && result) {
    const copy = LEVEL_COPY[result.placementLevel];
    const scorePct = Math.round(result.scorePct);
    const activeColor = subjectColor(subjectId);

    return (
      <Screen title="Nəticə">
        <Card padding="lg" style={{ alignItems: 'center', gap: space.md }}>
          <Mascot mood={result.placementLevel === 'advanced' ? 'cheer' : 'happy'} size={104} />
          <Ring value={scorePct} size={112} stroke={10} color={activeColor}>
            <Txt variant="title1" tabular>
              {scorePct}%
            </Txt>
            <Txt variant="caption" tone="secondary">
              nəticə
            </Txt>
          </Ring>
          <View style={{ alignItems: 'center', gap: space.xxs }}>
            <Txt variant="title2" align="center">
              {copy.title}
            </Txt>
            <Txt variant="footnote" tone="secondary" align="center">
              {copy.body}
            </Txt>
          </View>
        </Card>

        <View style={{ marginTop: space.sm, flexDirection: 'row', gap: space.xs }}>
          <StatTile
            icon={CircleCheck}
            color={p.positive}
            value={result.correctCount}
            unit={`/ ${result.totalAnswered}`}
            label="Düzgün cavab"
          />
          <StatTile
            icon={Sparkles}
            color={p.sun}
            value={result.xpEarned}
            unit="XP"
            label="Qazanılan"
          />
        </View>

        {result.detectedGaps.length > 0 ? (
          <View style={{ marginTop: space.xxl }}>
            <SectionHeader title="Üzərində işləyək" />
            <Card padding={0} style={{ paddingHorizontal: space.md }}>
              {result.detectedGaps.map((gap, i) => (
                <ListRow
                  key={gap.topicId}
                  icon={<IconTile icon={BookOpen} color={activeColor} size={36} />}
                  title={gap.titleAz}
                  subtitle={`${ordinalAz(gap.foundationGrade)} sinif bazası`}
                  trailing={null}
                  divider={i < result.detectedGaps.length - 1}
                />
              ))}
            </Card>
          </View>
        ) : (
          <Card tone="surface" style={{ marginTop: space.xl }}>
            <View style={{ flexDirection: 'row', alignItems: 'center', gap: space.sm }}>
              <IconTile icon={CircleCheck} color={p.positive} size={40} />
              <View style={{ flex: 1, gap: 2 }}>
                <Txt variant="callout">Boşluq tapılmadı</Txt>
                <Txt variant="footnote" tone="secondary">
                  Bu fənn üzrə əsas mövzular yerindədir. İndi çətin suallarla sürəti artıraq.
                </Txt>
              </View>
            </View>
          </Card>
        )}

        <View style={{ marginTop: space.xxl, gap: space.xs }}>
          <Button label="Planıma keç" onPress={() => router.replace(ROUTES.today)} />
        </View>
      </Screen>
    );
  }

  /* ---------------------------------- Test ---------------------------------- */
  if (!question) {
    return (
      <SafeAreaView edges={['top', 'bottom']} style={{ flex: 1, backgroundColor: p.canvas }}>
        <View style={{ flex: 1, alignItems: 'center', justifyContent: 'center' }}>
          <ActivityIndicator color={p.accent} />
        </View>
      </SafeAreaView>
    );
  }

  const progress = totalQuestions === 0 ? 0 : (answeredCount / totalQuestions) * 100;
  const hasAnswer = !isAnswerBlank(answer, question.questionType);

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
            accessibilityLabel="Testdən çıx"
          />
          <View style={{ flex: 1 }}>
            <ProgressLine value={progress} />
          </View>
          <Txt variant="footnote" tone="secondary" tabular>
            {Math.min(answeredCount + 1, totalQuestions)} / {totalQuestions}
          </Txt>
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
          <QuestionHeader subjectId={question.subjectId} />

          <QuestionBody promptMarkdown={question.promptMarkdown} />

          {question.questionType === 'mcq' && question.options ? (
            <OptionList
              options={question.options}
              selectedKey={typeof answer === 'string' ? answer : null}
              onSelect={(key) => setAnswer(key)}
            />
          ) : (
            <OpenAnswerInput
              questionType={question.questionType}
              options={question.options}
              answer={answer ?? ''}
              onChangeAnswer={setAnswer}
            />
          )}

          {error ? (
            <Txt variant="footnote" tone="negative">
              {error}
            </Txt>
          ) : null}
        </ScrollView>

        <View style={{ paddingHorizontal: space.screen, paddingBottom: space.md }}>
          {completeFailed && attemptId ? (
            <Button
              label="Nəticəni yenidən al"
              onPress={() => void completeTest(attemptId)}
              loading={busy}
            />
          ) : (
            <Button
              label="Növbəti"
              onPress={() => void submitAnswer()}
              disabled={!hasAnswer}
              loading={busy}
            />
          )}
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
