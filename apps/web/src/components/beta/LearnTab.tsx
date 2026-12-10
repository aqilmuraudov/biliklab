import { useCallback, useEffect, useState } from 'react';
import { BookOpen, ChevronRight, Play, RotateCcw, Target } from 'lucide-react';
import type {
  DiagnosticCompleteResponse,
  DiagnosticQuestionDto,
  LessonCardDto,
  PlacementLevel,
  SubjectId,
  SubjectSummary,
  TopicSummary,
  UnitWithTopics,
} from '@biliklab/shared';
import { SUBJECT_IDS, SUBJECT_META } from '@biliklab/shared';
import { ApiClientError, apiClient } from '../../lib/apiClient';
import { formatLessonText } from '../../lib/formatText';
import {
  Badge,
  ErrorNote,
  LoadingRow,
  PanelHeading,
  PrimaryButton,
  GhostButton,
  SuccessNote,
} from './BetaUi';

export interface LearnTabProps {
  token: string;
}

const CARD_TYPE_LABEL: Record<LessonCardDto['cardType'], string> = {
  concept: 'Konsept',
  formula: 'Düstur',
  example: 'Nümunə',
  tip: 'İpucu',
  checkpoint: 'Yoxlama',
};

const PLACEMENT_LABEL: Record<PlacementLevel, string> = {
  foundation: 'Baza səviyyəsi',
  standard: 'Standart səviyyə',
  advanced: 'Qabaqcıl səviyyə',
};

interface DiagStep {
  attemptId: string;
  question: DiagnosticQuestionDto;
  index: number;
  total: number;
  answered: boolean;
  isCorrect: boolean;
  steps: string[];
  nextQuestion: DiagnosticQuestionDto | null;
  isCompleteReady: boolean;
  selectedKey: string | null;
}

/** Öyrən & Diaqnostika: fənn → yol xəritəsi → mikrodərs kartları və adaptiv diaqnostika. */
export function LearnTab({ token }: LearnTabProps) {
  const [subjects, setSubjects] = useState<SubjectSummary[] | null>(null);
  const [subjectId, setSubjectId] = useState<SubjectId>('math');
  const [units, setUnits] = useState<UnitWithTopics[] | null>(null);
  const [roadmapLoading, setRoadmapLoading] = useState(true);
  const [roadmapError, setRoadmapError] = useState<string | null>(null);

  const [topic, setTopic] = useState<TopicSummary | null>(null);
  const [cards, setCards] = useState<LessonCardDto[] | null>(null);
  const [cardsLoading, setCardsLoading] = useState(false);
  const [cardsError, setCardsError] = useState<string | null>(null);

  const [diag, setDiag] = useState<DiagStep | null>(null);
  const [diagResult, setDiagResult] = useState<DiagnosticCompleteResponse | null>(null);
  const [diagBusy, setDiagBusy] = useState(false);
  const [diagError, setDiagError] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;

    apiClient.curriculum
      .subjects()
      .then((rows) => {
        if (!cancelled) {
          setSubjects(rows);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setSubjects(null);
        }
      });

    return () => {
      cancelled = true;
    };
  }, []);

  const loadRoadmap = useCallback(async (nextSubject: SubjectId) => {
    setRoadmapLoading(true);
    setRoadmapError(null);

    try {
      setUnits(await apiClient.curriculum.roadmap(nextSubject));
    } catch (reason) {
      setUnits(null);
      setRoadmapError(reason instanceof ApiClientError ? reason.message : 'Yol xəritəsi yüklənmədi.');
    } finally {
      setRoadmapLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadRoadmap(subjectId);
  }, [loadRoadmap, subjectId]);

  const openTopic = async (nextTopic: TopicSummary) => {
    setTopic(nextTopic);
    setCards(null);
    setCardsError(null);
    setCardsLoading(true);

    try {
      setCards(await apiClient.curriculum.cards(nextTopic.id));
    } catch (reason) {
      setCardsError(reason instanceof ApiClientError ? reason.message : 'Dərs kartları yüklənmədi.');
    } finally {
      setCardsLoading(false);
    }
  };

  const startDiagnostic = async () => {
    setDiagBusy(true);
    setDiagError(null);
    setDiagResult(null);

    try {
      const response = await apiClient.diagnostic.start(subjectId, token);
      setDiag({
        attemptId: response.attemptId,
        question: response.question,
        index: response.currentIndex + 1,
        total: response.totalQuestions,
        answered: false,
        isCorrect: false,
        steps: [],
        nextQuestion: null,
        isCompleteReady: false,
        selectedKey: null,
      });
    } catch (reason) {
      setDiagError(reason instanceof ApiClientError ? reason.message : 'Diaqnostika başladılmadı.');
    } finally {
      setDiagBusy(false);
    }
  };

  const answerDiagnostic = async (key: string) => {
    if (!diag || diag.answered || diagBusy) {
      return;
    }

    setDiagBusy(true);
    setDiagError(null);

    try {
      const response = await apiClient.diagnostic.answer(
        diag.attemptId,
        { questionId: diag.question.id, answer: key, timeSpentSeconds: 0 },
        token
      );

      setDiag({
        ...diag,
        answered: true,
        isCorrect: response.isCorrect,
        steps: response.solutionSteps,
        nextQuestion: response.nextQuestion,
        isCompleteReady: response.isCompleteReady,
        selectedKey: key,
      });
    } catch (reason) {
      setDiagError(reason instanceof ApiClientError ? reason.message : 'Cavab göndərilmədi.');
    } finally {
      setDiagBusy(false);
    }
  };

  const completeDiagnostic = async (attemptId: string) => {
    setDiagBusy(true);
    setDiagError(null);

    try {
      setDiagResult(await apiClient.diagnostic.complete(attemptId, token));
      setDiag(null);
    } catch (reason) {
      setDiagError(reason instanceof ApiClientError ? reason.message : 'Diaqnostika tamamlanmadı.');
    } finally {
      setDiagBusy(false);
    }
  };

  const advanceDiagnostic = () => {
    if (!diag) {
      return;
    }

    if (diag.nextQuestion) {
      setDiag({
        ...diag,
        question: diag.nextQuestion,
        index: diag.index + 1,
        answered: false,
        isCorrect: false,
        steps: [],
        nextQuestion: null,
        isCompleteReady: false,
        selectedKey: null,
      });
      return;
    }

    void completeDiagnostic(diag.attemptId);
  };

  const placementOf = (id: SubjectId): PlacementLevel | null => {
    const match = subjects?.find((row) => row.id === id);
    return match?.placementLevel ?? null;
  };

  return (
    <div className="space-y-4">
      <section className="bl-card p-4 sm:p-5">
        <PanelHeading
          title="Öyrən"
          caption="Fənn seçin — mövzu ardıcıllığı və 6 dəqiqəlik mikro-dərs kartları."
        />

        <div className="mt-3 flex flex-wrap gap-2">
          {SUBJECT_IDS.map((id) => {
            const active = id === subjectId;
            const placement = placementOf(id);

            return (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setSubjectId(id);
                  setTopic(null);
                  setCards(null);
                }}
                className="flex min-h-[42px] items-center gap-2 rounded-pill border px-3.5 text-[12.5px] font-semibold transition-colors"
                style={{
                  borderColor: active ? SUBJECT_META[id].accentHex : 'var(--border-default)',
                  backgroundColor: active ? 'var(--brand-soft)' : 'var(--bg-surface)',
                  color: active ? SUBJECT_META[id].accentHex : 'var(--text-secondary)',
                }}
              >
                <span
                  className="h-2 w-2 rounded-pill"
                  style={{ backgroundColor: SUBJECT_META[id].accentHex }}
                  aria-hidden
                />
                {SUBJECT_META[id].nameAz}
                {placement ? (
                  <span className="text-[10.5px] font-medium opacity-80">· {PLACEMENT_LABEL[placement]}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      </section>

      <section className="bl-card p-4 sm:p-5">
        <PanelHeading
          title="Adaptiv Diaqnostika"
          caption={`${SUBJECT_META[subjectId].nameAz} üzrə baza boşluqlarını aşkarlayır — səviyyə cavablara görə dəyişir.`}
          action={<Badge tone={diag || diagResult ? 'brand' : 'neutral'}>{diag ? 'Davam edir' : 'Hazır'}</Badge>}
        />

        {diag ? (
          <div className="mt-3 space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-[11.5px] font-semibold uppercase tracking-wide text-muted">
                Sual {diag.index} / {diag.total} · Tier {diag.question.diagnosticTier}
              </p>
              <Badge tone="neutral">Diaqnostika · {diag.question.dimPoints} bal</Badge>
            </div>

            <p className="whitespace-pre-wrap text-[13.5px] leading-relaxed text-ink">
              {diag.question.promptMarkdown}
            </p>

            <div className="space-y-1.5">
              {(diag.question.options ?? []).map((option) => {
                const chosen = diag.selectedKey === option.key;
                const isCorrectKey = diag.answered && diag.isCorrect && chosen;
                const isWrongKey = diag.answered && chosen && !diag.isCorrect;

                return (
                  <button
                    key={option.key}
                    type="button"
                    disabled={diag.answered || diagBusy}
                    onClick={() => void answerDiagnostic(option.key)}
                    className="flex min-h-[44px] w-full items-center gap-2.5 rounded-control border px-3 text-left text-[12.5px] transition-colors disabled:cursor-default"
                    style={{
                      borderColor: isCorrectKey
                        ? 'var(--status-success)'
                        : isWrongKey
                          ? 'var(--status-error)'
                          : 'var(--border-default)',
                      backgroundColor:
                        isCorrectKey || isWrongKey ? 'var(--bg-subtle)' : 'var(--bg-surface)',
                      color: 'var(--text-primary)',
                    }}
                  >
                    <span className="bl-figure flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] bg-subtle text-[11.5px] font-bold text-muted">
                      {option.key}
                    </span>
                    {option.text}
                  </button>
                );
              })}
            </div>

            {diag.answered ? (
              <div className="space-y-2">
                {diag.isCorrect ? (
                  <SuccessNote message="Düzgün cavab. Növbəti sual səviyyəyə uyğun seçilir." />
                ) : (
                  <ErrorNote message="Səhv cavab — baza boşluğu qeydə alındı." />
                )}

                {diag.steps.length > 0 ? (
                  <ol className="space-y-1 rounded-control border border-line bg-subtle px-3 py-2.5">
                    {diag.steps.map((step, index) => (
                      <li key={step} className="flex gap-2 text-[11.5px] leading-snug text-muted">
                        <span className="bl-figure font-semibold text-ink">{index + 1}.</span>
                        {step}
                      </li>
                    ))}
                  </ol>
                ) : null}

                <PrimaryButton onClick={advanceDiagnostic} busy={diagBusy}>
                  {diag.nextQuestion ? 'Növbəti sual' : 'Nəticəni gör'}
                </PrimaryButton>
              </div>
            ) : (
              <p className="text-[11.5px] text-muted">Variant seçin — cavab dərhal yoxlanılır.</p>
            )}

            {diagError ? <ErrorNote message={diagError} /> : null}
          </div>
        ) : (
          <div className="mt-3 space-y-2">
            <PrimaryButton onClick={() => void startDiagnostic()} busy={diagBusy}>
              <Target size={14} strokeWidth={2} />
              Adaptiv Diaqnostika Başlat
            </PrimaryButton>
            {diagError ? <ErrorNote message={diagError} /> : null}
            {diagResult ? (
              <div className="space-y-2 rounded-control border border-line bg-subtle p-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-[12.5px] font-bold text-ink">
                    Nəticə: {diagResult.correctCount}/{diagResult.totalAnswered} düzgün
                  </p>
                  <Badge tone="success">+{diagResult.xpEarned} XP</Badge>
                </div>
                <p className="text-[11.5px] text-muted">
                  {PLACEMENT_LABEL[diagResult.placementLevel]} · {Math.round(diagResult.scorePct)}% uğur ·{' '}
                  {SUBJECT_META[diagResult.subjectId].nameAz}
                </p>
                {diagResult.detectedGaps.length > 0 ? (
                  <div>
                    <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                      Aşkarlanan boşluqlar
                    </p>
                    <ul className="mt-1 space-y-0.5">
                      {diagResult.detectedGaps.map((gap) => (
                        <li key={gap.topicId} className="text-[11.5px] leading-snug text-ink">
                          {gap.titleAz}{' '}
                          <span className="text-muted">({gap.foundationGrade}-ci sinif bazası)</span>
                        </li>
                      ))}
                    </ul>
                  </div>
                ) : (
                  <p className="text-[11.5px] text-muted">Baza boşluğu tapılmadı — səviyyə yüksəkdir.</p>
                )}
                <GhostButton onClick={() => void startDiagnostic()}>
                  <RotateCcw size={13} strokeWidth={2} />
                  Yenidən yoxla
                </GhostButton>
              </div>
            ) : null}
          </div>
        )}
      </section>

      <div className="grid gap-4 lg:grid-cols-[0.9fr_1.1fr]">
        <section className="bl-card p-4 sm:p-5">
          <PanelHeading
            title="Yol Xəritəsi"
            caption={SUBJECT_META[subjectId].nameAz}
            action={units ? <Badge tone="neutral">{units.length} blok</Badge> : null}
          />

          {roadmapLoading ? (
            <LoadingRow label="Yol xəritəsi yüklənir…" />
          ) : roadmapError ? (
            <div className="mt-3">
              <ErrorNote message={roadmapError} onRetry={() => void loadRoadmap(subjectId)} />
            </div>
          ) : (units ?? []).length === 0 ? (
            <p className="mt-3 text-[12px] text-muted">Bu fənn üzrə mövzu hələ dərc edilməyib.</p>
          ) : (
            <div className="mt-3 space-y-3">
              {(units ?? []).map((unit) => (
                <div key={unit.id}>
                  <p className="text-[11px] font-semibold uppercase tracking-wide text-muted">
                    {unit.grade === 0 ? 'Baza körpüsü' : `${unit.grade}-ci sinif`} · {unit.titleAz}
                  </p>
                  <div className="mt-1 space-y-1">
                    {unit.topics.map((item) => {
                      const active = topic?.id === item.id;

                      return (
                        <button
                          key={item.id}
                          type="button"
                          onClick={() => void openTopic(item)}
                          className="flex min-h-[42px] w-full items-center gap-2 rounded-control border px-2.5 text-left transition-colors"
                          style={{
                            borderColor: active ? 'var(--brand-primary)' : 'var(--border-default)',
                            backgroundColor: active ? 'var(--brand-soft)' : 'var(--bg-surface)',
                          }}
                        >
                          <BookOpen
                            size={13}
                            strokeWidth={2}
                            className="shrink-0"
                            style={{ color: SUBJECT_META[subjectId].accentHex }}
                          />
                          <span className="flex-1 text-[12.5px] font-medium leading-snug text-ink">
                            {item.titleAz}
                          </span>
                          {item.isFreePreview ? <Badge tone="success">Pulsuz</Badge> : null}
                          <span className="bl-figure text-[10.5px] text-muted">{item.estimatedMinutes} dəq</span>
                          <ChevronRight size={13} strokeWidth={2} className="text-muted" />
                        </button>
                      );
                    })}
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="bl-card p-4 sm:p-5">
          <PanelHeading
            title="Mikrodərs Kartları"
            caption={topic ? topic.titleAz : 'Soldakı siyahıdan mövzu seçin.'}
            action={cards ? <Badge tone="brand">{cards.length} kart</Badge> : null}
          />

          {!topic ? (
            <p className="mt-3 text-[12px] leading-snug text-muted">
              Konsept → düstur → nümunə → yoxlama formatında 6–8 kart. Hər kart 60–90 saniyədə oxunur.
            </p>
          ) : cardsLoading ? (
            <LoadingRow label="Kartlar yüklənir…" />
          ) : cardsError ? (
            <div className="mt-3">
              <ErrorNote message={cardsError} onRetry={() => void openTopic(topic)} />
            </div>
          ) : (cards ?? []).length === 0 ? (
            <p className="mt-3 text-[12px] text-muted">Bu mövzu üçün kart hələ yazılmayıb.</p>
          ) : (
            <div className="mt-3 space-y-2.5">
              {(cards ?? []).map((card) => (
                <article key={card.id} className="rounded-control border border-line bg-subtle p-3">
                  <div className="flex items-start justify-between gap-2">
                    <p className="text-[12.5px] font-bold leading-tight text-ink">{card.titleAz}</p>
                    <Badge tone={card.cardType === 'checkpoint' ? 'warn' : 'neutral'}>
                      {CARD_TYPE_LABEL[card.cardType]}
                    </Badge>
                  </div>

                  <p className="mt-1.5 whitespace-pre-wrap text-[12px] leading-relaxed text-muted">
                    {formatLessonText(card.bodyMarkdown)}
                  </p>

                  {card.latexFormulas.length > 0 ? (
                    <div className="mt-2 space-y-0.5">
                      {card.latexFormulas.map((formula) => (
                        <p key={formula} className="bl-figure text-[11.5px] text-brand">
                          {formatLessonText(formula)}
                        </p>
                      ))}
                    </div>
                  ) : null}

                  {card.checkpoint ? (
                    <div className="mt-2.5 rounded-[10px] border border-line bg-surface px-2.5 py-2">
                      <p className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-wide text-muted">
                        <Play size={11} strokeWidth={2} className="text-brand" />
                        Yoxlama sualı
                      </p>
                      <p className="mt-1 text-[12px] leading-snug text-ink">{formatLessonText(card.checkpoint.prompt)}</p>
                      <div className="mt-1.5 space-y-0.5">
                        {card.checkpoint.options.map((option) => (
                          <p key={option.key} className="text-[11.5px] leading-snug text-muted">
                            <span className="font-semibold text-ink">{option.key})</span> {formatLessonText(option.text)}
                          </p>
                        ))}
                      </div>
                    </div>
                  ) : null}
                </article>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

export default LearnTab;
