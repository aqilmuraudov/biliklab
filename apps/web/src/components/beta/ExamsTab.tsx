import { useCallback, useEffect, useState } from 'react';
import { Award, Clock, ListChecks, Loader2, Lock, Play, Target, Timer } from 'lucide-react';
import type { ExamResultDto, ExamStartResponseDto, ExamSummaryDto, SubjectId } from '@biliklab/shared';
import { SUBJECT_IDS, SUBJECT_META } from '@biliklab/shared';
import { ApiClientError, apiClient } from '../../lib/apiClient';
import { Badge, ErrorNote, GhostButton, Meter, PanelHeading, PrimaryButton, SuccessNote } from './BetaUi';

export interface ExamsTabProps {
  token: string;
  isPro: boolean;
}

function formatSeconds(total: number): string {
  const minutes = Math.floor(total / 60);
  const seconds = Math.max(0, Math.round(total % 60));
  return `${minutes} dəq ${String(seconds).padStart(2, '0')} san`;
}

/** Buraxılış Sınağı: canlı siyahı, Pro kilidi, canlı sınaq və 300 ballıq DİM nəticəsi. */
export function ExamsTab({ token, isPro }: ExamsTabProps) {
  const [exams, setExams] = useState<ExamSummaryDto[] | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [attempt, setAttempt] = useState<ExamStartResponseDto | null>(null);
  const [answers, setAnswers] = useState<Record<string, string>>({});
  const [startedAtMs, setStartedAtMs] = useState<number>(0);
  const [startingId, setStartingId] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [actionError, setActionError] = useState<string | null>(null);
  const [result, setResult] = useState<ExamResultDto | null>(null);

  const loadExams = useCallback(async () => {
    setLoading(true);
    setLoadError(null);

    try {
      setExams(await apiClient.exams.list());
    } catch (reason) {
      setLoadError(reason instanceof ApiClientError ? reason.message : 'Sınaq siyahısı yüklənmədi.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadExams();
  }, [loadExams]);

  const startExam = async (exam: ExamSummaryDto) => {
    if (!exam.isFree && !isPro) {
      setActionError(
        'Bu sınaq BilikLab Pro abunəliyi ilə açılır.'
      );
      return;
    }

    setStartingId(exam.id);
    setActionError(null);
    setResult(null);

    try {
      const response = await apiClient.exams.start(exam.id, token);
      setAttempt(response);
      setAnswers({});
      setStartedAtMs(Date.now());
    } catch (reason) {
      setActionError(reason instanceof ApiClientError ? reason.message : 'Sınaq başladılmadı.');
    } finally {
      setStartingId(null);
    }
  };

  const submitExam = async () => {
    if (!attempt) {
      return;
    }

    setSubmitting(true);
    setActionError(null);

    try {
      const durationSeconds = Math.max(0, Math.round((Date.now() - startedAtMs) / 1000));
      const response = await apiClient.exams.submit(
        attempt.attemptId,
        {
          durationSeconds,
          answers: attempt.questions.map((question) => ({
            questionId: question.id,
            answer: answers[question.id] ?? null,
            timeSpentSeconds: 0,
          })),
        },
        token
      );

      setResult(response);
      setAttempt(null);
      setAnswers({});
    } catch (reason) {
      setActionError(reason instanceof ApiClientError ? reason.message : 'Sınaq göndərilmədi.');
    } finally {
      setSubmitting(false);
    }
  };

  if (attempt) {
    const answeredCount = Object.keys(answers).length;

    return (
      <div className="space-y-4">
        <section className="bl-card p-4 sm:p-5">
          <PanelHeading
            title={attempt.exam.titleAz}
            caption={`${attempt.exam.totalQuestions} sual · ${attempt.exam.durationMinutes} dəqiqə · 300 ballıq DİM şkalası`}
            action={<Badge tone="brand">{answeredCount}/{attempt.questions.length} cavab</Badge>}
          />

          <div className="mt-3">
            <Meter value={answeredCount} max={attempt.questions.length} />
          </div>

          <div className="mt-3 space-y-2.5">
            {attempt.questions.map((question, index) => (
              <article key={question.id} className="rounded-control border border-line bg-subtle p-3">
                <div className="flex items-start justify-between gap-2">
                  <p className="text-[12.5px] font-semibold leading-snug text-ink">
                    <span className="bl-figure mr-1.5 text-muted">{index + 1}.</span>
                    {question.promptMarkdown}
                  </p>
                  <Badge tone="neutral">
                    {SUBJECT_META[question.subjectId].shortNameAz} · {question.dimPoints} bal
                  </Badge>
                </div>

                <div className="mt-2 grid gap-1.5 sm:grid-cols-2">
                  {(question.options ?? []).map((option) => {
                    const selected = answers[question.id] === option.key;

                    return (
                      <button
                        key={option.key}
                        type="button"
                        onClick={() =>
                          setAnswers((current) => ({ ...current, [question.id]: option.key }))
                        }
                        className="flex min-h-[42px] items-center gap-2 rounded-control border px-2.5 text-left text-[12px] transition-colors"
                        style={{
                          borderColor: selected ? 'var(--brand-primary)' : 'var(--border-default)',
                          backgroundColor: selected ? 'var(--brand-soft)' : 'var(--bg-surface)',
                          color: 'var(--text-primary)',
                        }}
                      >
                        <span className="bl-figure flex h-6 w-6 shrink-0 items-center justify-center rounded-[8px] bg-subtle text-[11px] font-bold text-muted">
                          {option.key}
                        </span>
                        {option.text}
                      </button>
                    );
                  })}
                </div>
              </article>
            ))}
          </div>

          {actionError ? <div className="mt-3"><ErrorNote message={actionError} /></div> : null}

          <div className="mt-4 flex flex-wrap gap-2">
            <PrimaryButton onClick={() => void submitExam()} busy={submitting}>
              <ListChecks size={14} strokeWidth={2} />
              Sınağı bitir və nəticəni gör
            </PrimaryButton>
            <GhostButton
              onClick={() => {
                setAttempt(null);
                setAnswers({});
                setActionError(null);
              }}
            >
              İmtina
            </GhostButton>
          </div>
        </section>
      </div>
    );
  }

  if (result) {
    return (
      <div className="space-y-4">
        <section className="bl-card p-4 sm:p-5">
          <PanelHeading
            title="Sınaq nəticəsi"
            caption="Canlı DİM 300 ballıq şkala üzrə hesablanmış nəticə."
            action={<Badge tone="success">+{result.xpEarned} XP</Badge>}
          />

          <div className="mt-4 flex items-end gap-2">
            <p className="bl-figure text-[40px] font-bold leading-none text-ink">{Math.round(result.dimScoreTotal)}</p>
            <p className="mb-1 text-[13px] text-muted">/ 300 bal</p>
          </div>

          <div className="mt-3 grid gap-2 sm:grid-cols-3">
            <div className="rounded-control border border-line bg-subtle px-2.5 py-2">
              <p className="text-[10.5px] uppercase tracking-wide text-muted">Düzgün</p>
              <p className="bl-figure text-[15px] font-semibold text-success">{result.correctCount}</p>
            </div>
            <div className="rounded-control border border-line bg-subtle px-2.5 py-2">
              <p className="text-[10.5px] uppercase tracking-wide text-muted">Səhv</p>
              <p className="bl-figure text-[15px] font-semibold text-danger">{result.wrongCount}</p>
            </div>
            <div className="rounded-control border border-line bg-subtle px-2.5 py-2">
              <p className="text-[10.5px] uppercase tracking-wide text-muted">Boş</p>
              <p className="bl-figure text-[15px] font-semibold text-muted">{result.blankCount}</p>
            </div>
          </div>

          <div className="mt-3 space-y-2">
            {SUBJECT_IDS.map((subjectId: SubjectId) => {
              const score = result.subjectScores[subjectId] ?? 0;

              return (
                <div key={subjectId}>
                  <div className="flex items-baseline justify-between gap-2">
                    <p className="text-[12px] font-semibold text-ink">{SUBJECT_META[subjectId].nameAz}</p>
                    <p className="bl-figure text-[11.5px] text-muted">{Math.round(score)} bal</p>
                  </div>
                  <div className="mt-1">
                    <Meter
                      value={score}
                      max={100}
                      color={SUBJECT_META[subjectId].accentHex}
                    />
                  </div>
                </div>
              );
            })}
          </div>

          <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-muted">
            <Timer size={13} strokeWidth={2} />
            Sınaq müddəti: {formatSeconds(result.durationSeconds)}
          </p>

          <div className="mt-4">
            <GhostButton
              onClick={() => {
                setResult(null);
                void loadExams();
              }}
            >
              Sınaq siyahısına qayıt
            </GhostButton>
          </div>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <section className="bl-card p-4 sm:p-5">
        <PanelHeading
          title="Buraxılış Sınaqları"
          caption="Pro sınaqlar abunəlik ilə açılır."
          action={<Badge tone={isPro ? 'success' : 'neutral'}>{isPro ? 'Pro aktiv' : 'Pulsuz plan'}</Badge>}
        />

        {loading ? (
          <div className="flex items-center gap-2 py-4 text-[12.5px] text-muted">
            <Loader2 size={15} strokeWidth={2} className="animate-spin" />
            Sınaqlar yüklənir…
          </div>
        ) : loadError ? (
          <div className="mt-3">
            <ErrorNote message={loadError} onRetry={() => void loadExams()} />
          </div>
        ) : (exams ?? []).length === 0 ? (
          <p className="mt-3 text-[12px] text-muted">Dərc edilmiş sınaq hələ yoxdur.</p>
        ) : (
          <div className="mt-3 space-y-2">
            {(exams ?? []).map((exam) => {
              const locked = !exam.isFree && !isPro;

              return (
                <article
                  key={exam.id}
                  className="flex flex-wrap items-center gap-3 rounded-control border border-line bg-subtle px-3 py-3"
                >
                  <div className="min-w-0 flex-1">
                    <p className="flex items-center gap-1.5 text-[13px] font-bold leading-tight text-ink">
                      {exam.titleAz}
                      {exam.isFree ? <Badge tone="success">Pulsuz</Badge> : <Badge tone="warn">Pro</Badge>}
                    </p>
                    <p className="mt-1 flex flex-wrap items-center gap-3 text-[11.5px] text-muted">
                      <span className="flex items-center gap-1">
                        <Clock size={11} strokeWidth={2} />
                        {exam.durationMinutes} dəqiqə
                      </span>
                      <span className="flex items-center gap-1">
                        <ListChecks size={11} strokeWidth={2} />
                        {exam.totalQuestions} sual
                      </span>
                      <span className="flex items-center gap-1">
                        <Target size={11} strokeWidth={2} />
                        300 bal şkalası
                      </span>
                    </p>
                  </div>

                  <PrimaryButton onClick={() => void startExam(exam)} busy={startingId === exam.id}>
                    {locked ? <Lock size={13} strokeWidth={2} /> : <Play size={13} strokeWidth={2} />}
                    {locked ? 'Pro tələb olunur' : 'Sınağa başla'}
                  </PrimaryButton>
                </article>
              );
            })}
          </div>
        )}

        {actionError ? <div className="mt-3"><ErrorNote message={actionError} /></div> : null}
        {!isPro ? (
          <div className="mt-3">
            <SuccessNote message="Pro imtahanlar abunəlik ilə açılır." />
          </div>
        ) : (
          <p className="mt-3 flex items-center gap-1.5 text-[11.5px] text-muted">
            <Award size={13} strokeWidth={2} className="text-success" />
            Bütün Pro imtahanlar açıqdır — nəticələr profilinizdə yadda saxlanılır.
          </p>
        )}
      </section>
    </div>
  );
}

export default ExamsTab;
