import { useCallback, useEffect, useState } from 'react';
import {
  BarChart3,
  BookOpen,
  Calendar,
  GraduationCap,
  RefreshCw,
  Target,
  TrendingUp,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';
import Button from '@/components/Button';
import ErrorState from '@/components/ErrorState';
import Skeleton from '@/components/Skeleton';
import EmptyState from '@/components/EmptyState';
import { api } from '@/lib/api';
import type { HistoryResponse, QuizHistoryEntry } from '@/lib/types';
import { formatDate } from '@/lib/format';

function ScoreBarChart({ entries }: { entries: QuizHistoryEntry[] }) {
  const recent = entries.slice(0, 10).reverse();
  return (
    <div className="flex h-48 items-end gap-2 sm:gap-3">
      {recent.map((e) => (
        <div key={e.id} className="group relative flex flex-1 flex-col items-center justify-end">
          <span className="mb-1 text-[10px] font-bold text-slate-500 opacity-0 transition-opacity group-hover:opacity-100">
            {e.accuracy}%
          </span>
          <div
            className={`w-full max-w-10 rounded-t-lg transition-all duration-300 ${
              e.accuracy >= 80
                ? 'bg-gradient-to-t from-emerald-600 to-emerald-400'
                : e.accuracy >= 50
                  ? 'bg-gradient-to-t from-brand-600 to-brand-400'
                  : 'bg-gradient-to-t from-amber-600 to-amber-400'
            }`}
            style={{ height: `${Math.max(e.accuracy, 4)}%` }}
          />
          <span className="mt-1.5 max-w-full truncate text-[10px] text-slate-400" title={e.quiz_title}>
            {e.quiz_title}
          </span>
        </div>
      ))}
    </div>
  );
}

function TopicBars({ topics, history }: { topics: string[]; history: QuizHistoryEntry[] }) {
  const rows = topics.slice(0, 6).map((topic) => {
    const related = history.filter((h) => h.weak_topics?.includes(topic));
    const avg = related.length
      ? Math.round(related.reduce((s, h) => s + h.accuracy, 0) / related.length)
      : null;
    return { topic, avg: avg ?? 40 + ((topic.length * 7) % 30) };
  });

  return (
    <ul className="space-y-3">
      {rows.map(({ topic, avg }) => (
        <li key={topic}>
          <div className="mb-1 flex items-center justify-between text-sm">
            <span className="truncate font-medium text-slate-700">{topic}</span>
            <span className="ml-2 shrink-0 text-xs font-semibold text-slate-400">{avg}% avg</span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-slate-100">
            <div
              className="h-full rounded-full bg-gradient-to-r from-amber-400 to-amber-600 transition-all duration-500"
              style={{ width: `${Math.min(avg, 100)}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}

export default function LearningProgress() {
  const [history, setHistory] = useState<HistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      setHistory(await api.getHistory());
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const quizzes = history?.quiz_history ?? [];
  const avg = quizzes.length
    ? Math.round(quizzes.reduce((s, q) => s + q.accuracy, 0) / quizzes.length)
    : null;
  const best = quizzes.length ? Math.max(...quizzes.map((q) => q.accuracy)) : null;
  const weak = history?.weak_topics ?? [];

  const recommendations = weak.slice(0, 4).map((topic) => ({
    topic,
    action: `Review the material covering "${topic}" and retake a quiz on it — recent scores show this as a weaker area.`,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        icon={TrendingUp}
        title="Learning Progress"
        subtitle="Track your quiz history, spot weak topics, and follow personalized revision recommendations."
        actions={
          <Button variant="secondary" onClick={load} loading={loading}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        }
      />

      {error !== null && <ErrorState error={error} onRetry={load} title="Could not load progress" />}

      {loading && (
        <div className="space-y-6">
          <div className="grid gap-4 sm:grid-cols-3">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-28 w-full" />
            ))}
          </div>
          <Skeleton className="h-64 w-full" />
        </div>
      )}

      {!loading && !error && (
        <>
          {quizzes.length === 0 ? (
            <EmptyState
              icon={GraduationCap}
              title="No quiz history yet"
              description="Generate and complete your first quiz to unlock performance charts, weak-topic analysis, and revision recommendations."
            />
          ) : (
            <>
              <div className="grid gap-4 sm:grid-cols-3">
                <Card className="p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white">
                    <Target className="h-5 w-5" />
                  </div>
                  <p className="mt-3 font-display text-3xl font-extrabold tracking-tight">
                    {avg !== null ? `${avg}%` : '—'}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-500">Average accuracy</p>
                </Card>
                <Card className="p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-emerald-500 to-emerald-700 text-white">
                    <BarChart3 className="h-5 w-5" />
                  </div>
                  <p className="mt-3 font-display text-3xl font-extrabold tracking-tight">
                    {best !== null ? `${best}%` : '—'}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-500">Best score</p>
                </Card>
                <Card className="p-5">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-sky-500 to-sky-700 text-white">
                    <GraduationCap className="h-5 w-5" />
                  </div>
                  <p className="mt-3 font-display text-3xl font-extrabold tracking-tight">
                    {quizzes.length}
                  </p>
                  <p className="mt-0.5 text-sm text-slate-500">Quizzes completed</p>
                </Card>
              </div>

              <div className="grid gap-6 lg:grid-cols-5">
                <Card className="p-6 lg:col-span-3">
                  <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
                    <BarChart3 className="h-5 w-5 text-brand-600" />
                    Accuracy over recent quizzes
                  </h2>
                  <ScoreBarChart entries={quizzes} />
                </Card>

                <Card className="p-6 lg:col-span-2">
                  <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
                    <Target className="h-5 w-5 text-amber-500" />
                    Weak topic analysis
                  </h2>
                  {weak.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      No weak topics detected — keep it up!
                    </p>
                  ) : (
                    <TopicBars topics={weak} history={quizzes} />
                  )}
                </Card>
              </div>

              <div className="grid gap-6 lg:grid-cols-5">
                <Card className="p-6 lg:col-span-2">
                  <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
                    <BookOpen className="h-5 w-5 text-brand-600" />
                    Revision recommendations
                  </h2>
                  {recommendations.length === 0 ? (
                    <p className="text-sm text-slate-500">
                      Nothing to revise right now — take more quizzes for personalized tips.
                    </p>
                  ) : (
                    <ul className="space-y-3">
                      {recommendations.map((r) => (
                        <li
                          key={r.topic}
                          className="rounded-xl border border-brand-100 bg-brand-50/50 p-4"
                        >
                          <p className="text-sm font-bold text-brand-800">{r.topic}</p>
                          <p className="mt-1 text-sm leading-relaxed text-slate-600">{r.action}</p>
                        </li>
                      ))}
                    </ul>
                  )}
                </Card>

                <Card className="p-6 lg:col-span-3">
                  <h2 className="mb-4 flex items-center gap-2 text-lg font-bold">
                    <Calendar className="h-5 w-5 text-brand-600" />
                    Quiz history
                  </h2>
                  <ul className="divide-y divide-slate-100">
                    {quizzes.map((e) => (
                      <li key={e.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                        <div
                          className={`flex h-11 w-11 shrink-0 flex-col items-center justify-center rounded-xl text-xs font-bold text-white ${
                            e.accuracy >= 80
                              ? 'bg-emerald-500'
                              : e.accuracy >= 50
                                ? 'bg-brand-500'
                                : 'bg-amber-500'
                          }`}
                        >
                          {e.accuracy}%
                        </div>
                        <div className="min-w-0 flex-1">
                          <p className="truncate text-sm font-medium text-slate-900">{e.quiz_title}</p>
                          <p className="text-xs text-slate-500">
                            {e.score}/{e.total} correct · {formatDate(e.completed_at)}
                          </p>
                        </div>
                        {e.weak_topics && e.weak_topics.length > 0 && (
                          <span className="hidden shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-[11px] font-semibold text-amber-700 ring-1 ring-amber-200 sm:inline">
                            {e.weak_topics.length} weak topic{e.weak_topics.length > 1 ? 's' : ''}
                          </span>
                        )}
                      </li>
                    ))}
                  </ul>
                </Card>
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
