import { useMemo, useState } from 'react';
import {
  Award,
  CheckCircle2,
  GraduationCap,
  Quote,
  RotateCcw,
  Sparkles,
  XCircle,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';
import Button from '@/components/Button';
import ErrorState from '@/components/ErrorState';
import Skeleton from '@/components/Skeleton';
import { api } from '@/lib/api';
import { useAppState } from '@/lib/store';
import type { GeneratedQuiz, QuizQuestion } from '@/lib/types';

type Phase = 'setup' | 'loading' | 'active' | 'results';

export default function QuizGenerator() {
  const { documents, documentsLoaded, preferences, health } = useAppState();
  const readyDocs = documents.filter((d) => d.status === 'ready');
  const [docId, setDocId] = useState('');
  const [count, setCount] = useState(preferences.quizQuestionCount);
  const [phase, setPhase] = useState<Phase>('setup');
  const [quiz, setQuiz] = useState<GeneratedQuiz | null>(null);
  const [error, setError] = useState<unknown>(null);

  const [current, setCurrent] = useState(0);
  const [answers, setAnswers] = useState<Record<number, number>>({});
  const [revealed, setRevealed] = useState<Record<number, boolean>>({});
  const [retryIds, setRetryIds] = useState<Set<string> | null>(null);

  const selected = readyDocs.find((d) => d.id === docId) ?? readyDocs[0];
  const offline = health.status === 'offline';

  const questions: QuizQuestion[] = useMemo(() => {
    if (!quiz) return [];
    if (!retryIds) return quiz.questions;
    return quiz.questions.filter((q) => retryIds.has(q.id));
  }, [quiz, retryIds]);

  const start = async () => {
    if (!selected) return;
    setPhase('loading');
    setError(null);
    setRetryIds(null);
    try {
      const res = await api.generateQuiz(selected.id, count);
      setQuiz(res);
      setCurrent(0);
      setAnswers({});
      setRevealed({});
      setPhase('active');
    } catch (e) {
      setError(e);
      setPhase('setup');
    }
  };

  const selectAnswer = (qIndex: number, optIndex: number) => {
    if (revealed[qIndex]) return;
    setAnswers((a) => ({ ...a, [qIndex]: optIndex }));
    setRevealed((r) => ({ ...r, [qIndex]: true }));
  };

  const answeredCount = Object.keys(revealed).length;
  const score = questions.reduce((s, q, i) => (answers[i] === q.answer_index ? s + 1 : s), 0);
  const accuracy = questions.length ? Math.round((score / questions.length) * 100) : 0;

  const retryIncorrect = () => {
    const wrong = questions.filter((q, i) => answers[i] !== q.answer_index).map((q) => q.id);
    if (wrong.length === 0) return;
    setRetryIds(new Set(wrong));
    setCurrent(0);
    setAnswers({});
    setRevealed({});
    setPhase('active');
  };

  const restart = () => {
    setPhase('setup');
    setQuiz(null);
    setRetryIds(null);
    setAnswers({});
    setRevealed({});
  };

  const q = questions[current];
  const isLast = current === questions.length - 1;
  const showResults = phase === 'results' || (phase === 'active' && answeredCount === questions.length && isLast && revealed[current]);

  const goNext = () => {
    if (isLast) setPhase('results');
    else setCurrent((c) => c + 1);
  };

  return (
    <div className="space-y-6">
      <PageHeader
        icon={GraduationCap}
        title="Quiz Generator"
        subtitle="Generate multiple-choice quizzes from your uploaded materials. Every question includes an explanation and the page it came from."
      />

      {phase === 'setup' && (
        <Card className="p-6">
          <div className="grid gap-4 sm:grid-cols-[1fr_auto_auto] sm:items-end">
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Document</label>
              {!documentsLoaded ? (
                <Skeleton className="h-11 w-full" />
              ) : readyDocs.length === 0 ? (
                <p className="text-sm text-slate-500">
                  No ready documents. Upload a PDF in Study Materials first.
                </p>
              ) : (
                <select
                  value={selected?.id ?? ''}
                  onChange={(e) => setDocId(e.target.value)}
                  className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
                >
                  {readyDocs.map((d) => (
                    <option key={d.id} value={d.id}>
                      {d.filename}
                    </option>
                  ))}
                </select>
              )}
            </div>
            <div>
              <label className="mb-1.5 block text-sm font-semibold text-slate-700">Questions</label>
              <select
                value={count}
                onChange={(e) => setCount(Number(e.target.value))}
                className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100 sm:w-32"
              >
                {[3, 5, 8, 10, 15, 20].map((n) => (
                  <option key={n} value={n}>
                    {n}
                  </option>
                ))}
              </select>
            </div>
            <Button onClick={start} disabled={!selected || offline}>
              <Sparkles className="h-4 w-4" />
              Generate quiz
            </Button>
          </div>
          {offline && (
            <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 ring-1 ring-amber-100">
              The backend is offline — start your FastAPI server to generate quizzes.
            </p>
          )}
          {error !== null && (
            <div className="mt-4">
              <ErrorState error={error} onRetry={start} title="Could not generate quiz" />
            </div>
          )}
        </Card>
      )}

      {phase === 'loading' && (
        <Card className="space-y-4 p-6">
          <Skeleton className="h-6 w-1/2" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-5 w-3/4" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ))}
        </Card>
      )}

      {phase === 'active' && q && (
        <div className="grid gap-6 lg:grid-cols-[1fr_260px]">
          <Card className="p-6 sm:p-8">
            <div className="mb-6 flex items-center justify-between">
              <p className="text-sm font-semibold text-slate-500">
                Question {current + 1} of {questions.length}
              </p>
              <div className="flex gap-1">
                {questions.map((_, i) => (
                  <button
                    key={i}
                    onClick={() => setCurrent(i)}
                    className={`h-2 w-6 rounded-full transition-colors ${
                      i === current
                        ? 'bg-brand-600'
                        : revealed[i]
                          ? answers[i] === questions[i].answer_index
                            ? 'bg-emerald-400'
                            : 'bg-rose-400'
                          : 'bg-slate-200 hover:bg-slate-300'
                    }`}
                    aria-label={`Go to question ${i + 1}`}
                  />
                ))}
              </div>
            </div>

            <h2 className="text-lg font-bold leading-relaxed text-slate-900">{q.question}</h2>

            <div className="mt-5 space-y-2.5">
              {q.options.map((opt, i) => {
                const chosen = answers[current] === i;
                const correct = q.answer_index === i;
                const isRevealed = revealed[current];
                let cls =
                  'border-slate-200 bg-white hover:border-brand-300 hover:bg-brand-50/50 hover:-translate-y-px';
                if (isRevealed && correct) {
                  cls = 'border-emerald-300 bg-emerald-50 ring-1 ring-emerald-200';
                } else if (isRevealed && chosen && !correct) {
                  cls = 'border-rose-300 bg-rose-50 ring-1 ring-rose-200';
                } else if (isRevealed) {
                  cls = 'border-slate-200 bg-white opacity-60';
                }
                return (
                  <button
                    key={i}
                    onClick={() => selectAnswer(current, i)}
                    disabled={isRevealed}
                    className={`flex w-full items-center gap-3 rounded-xl border px-4 py-3 text-left text-sm font-medium text-slate-800 transition-all duration-150 ${cls}`}
                  >
                    <span
                      className={`flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-xs font-bold ${
                        isRevealed && correct
                          ? 'bg-emerald-500 text-white'
                          : isRevealed && chosen
                            ? 'bg-rose-500 text-white'
                            : 'bg-slate-100 text-slate-600'
                      }`}
                    >
                      {String.fromCharCode(65 + i)}
                    </span>
                    <span className="flex-1">{opt}</span>
                    {isRevealed && correct && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />}
                    {isRevealed && chosen && !correct && <XCircle className="h-5 w-5 shrink-0 text-rose-500" />}
                  </button>
                );
              })}
            </div>

            {revealed[current] && (
              <div className="mt-5 animate-fade-up rounded-xl border border-brand-100 bg-brand-50/60 p-4">
                <p className="text-xs font-bold uppercase tracking-wider text-brand-700">
                  {answers[current] === q.answer_index ? 'Correct!' : 'Explanation'}
                </p>
                <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{q.explanation}</p>
                {q.source_page !== undefined && (
                  <p className="mt-2 flex items-center gap-1 text-xs text-slate-500">
                    <Quote className="h-3.5 w-3.5" />
                    Source: page {q.source_page}
                  </p>
                )}
              </div>
            )}

            <div className="mt-6 flex justify-end gap-2">
              {current > 0 && (
                <Button variant="secondary" onClick={() => setCurrent((c) => c - 1)}>
                  Previous
                </Button>
              )}
              <Button onClick={goNext} disabled={!revealed[current]}>
                {isLast ? 'Finish quiz' : 'Next question'}
              </Button>
            </div>
          </Card>

          <div className="space-y-4">
            <Card className="p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Progress</p>
              <p className="mt-2 font-display text-3xl font-extrabold text-slate-900">
                {answeredCount}
                <span className="text-base font-semibold text-slate-400">/{questions.length}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">questions answered</p>
              <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-brand-500 to-brand-700 transition-all duration-300"
                  style={{ width: `${questions.length ? (answeredCount / questions.length) * 100 : 0}%` }}
                />
              </div>
            </Card>
            <Card className="p-5">
              <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Score so far</p>
              <p className="mt-2 font-display text-3xl font-extrabold text-emerald-600">
                {score}
                <span className="text-base font-semibold text-slate-400">/{answeredCount || 0}</span>
              </p>
              <p className="mt-1 text-xs text-slate-500">correct answers</p>
            </Card>
            <Button variant="ghost" className="w-full" onClick={restart}>
              <RotateCcw className="h-4 w-4" />
              Start over
            </Button>
          </div>
        </div>
      )}

      {showResults && (
        <Card className="animate-fade-up p-6 text-center sm:p-10">
          <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white shadow-card">
            <Award className="h-8 w-8" />
          </div>
          <h2 className="mt-4 font-display text-3xl font-extrabold tracking-tight">
            {accuracy >= 80 ? 'Excellent work!' : accuracy >= 50 ? 'Good effort!' : 'Keep practicing!'}
          </h2>
          <p className="mt-2 text-sm text-slate-500">{quiz?.title}</p>
          <div className="mt-6 flex items-center justify-center gap-8">
            <div>
              <p className="font-display text-4xl font-extrabold text-brand-600">{accuracy}%</p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Accuracy</p>
            </div>
            <div className="h-10 w-px bg-slate-200" />
            <div>
              <p className="font-display text-4xl font-extrabold text-slate-900">
                {score}
                <span className="text-lg text-slate-400">/{questions.length}</span>
              </p>
              <p className="mt-1 text-xs font-semibold uppercase tracking-wider text-slate-500">Score</p>
            </div>
          </div>
          <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
            {questions.some((qq, i) => answers[i] !== qq.answer_index) && (
              <Button onClick={retryIncorrect}>
                <RotateCcw className="h-4 w-4" />
                Retry incorrect ({questions.filter((qq, i) => answers[i] !== qq.answer_index).length})
              </Button>
            )}
            <Button variant="secondary" onClick={start}>
              <Sparkles className="h-4 w-4" />
              New quiz
            </Button>
            <Button variant="ghost" onClick={restart}>
              Back to setup
            </Button>
          </div>
        </Card>
      )}
    </div>
  );
}
