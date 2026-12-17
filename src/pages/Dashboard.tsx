import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  AlertTriangle,
  Bot,
  BookOpen,
  FileText,
  Clock,
  GraduationCap,
  LayoutDashboard,
  NotebookPen,
  ShieldCheck,
  Sparkles,
  Target,
  TrendingUp,
  Upload,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';
import ErrorState from '@/components/ErrorState';
import Skeleton from '@/components/Skeleton';
import Button from '@/components/Button';
import { api } from '@/lib/api';
import { appStore, useAppState } from '@/lib/store';
import type { ActivityEvent, HistoryResponse } from '@/lib/types';
import { timeAgo } from '@/lib/format';

const activityIcons: Record<ActivityEvent['type'], typeof Upload> = {
  upload: Upload,
  notes: NotebookPen,
  quiz: GraduationCap,
  review: ShieldCheck,
};

const activityColors: Record<ActivityEvent['type'], string> = {
  upload: 'bg-brand-50 text-brand-600',
  notes: 'bg-sky-50 text-sky-600',
  quiz: 'bg-emerald-50 text-emerald-600',
  review: 'bg-amber-50 text-amber-600',
};

const quickActions = [
  { to: '/tutor', icon: Bot, label: 'Ask the AI Tutor', desc: 'Get answers with page citations' },
  { to: '/materials', icon: Upload, label: 'Upload a PDF', desc: 'Add new study material' },
  { to: '/quiz', icon: GraduationCap, label: 'Generate a quiz', desc: 'Test yourself on your notes' },
  { to: '/notes', icon: NotebookPen, label: 'Summarize notes', desc: 'Turn PDFs into study notes' },
];

export default function Dashboard() {
  const navigate = useNavigate();
  const { health, documents, documentsLoaded } = useAppState();
  const [history, setHistory] = useState<HistoryResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<unknown>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await api.getHistory();
      setHistory(data);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const sessions = history?.sessions ?? 0;
  const quizzes = history?.quiz_history ?? [];
  const avgAccuracy = quizzes.length
    ? Math.round(quizzes.reduce((s, q) => s + q.accuracy, 0) / quizzes.length)
    : null;
  const weak = history?.weak_topics ?? [];
  const activity = history?.recent_activity ?? [];

  const stats = [
    {
      label: 'Documents uploaded',
      value: loading ? null : documents.length || history?.documents || 0,
      icon: FileText,
      to: '/materials',
      accent: 'from-brand-500 to-brand-700',
    },
    {
      label: 'Study sessions',
      value: loading ? null : sessions,
      icon: BookOpen,
      to: '/progress',
      accent: 'from-sky-500 to-sky-700',
    },
    {
      label: 'Quiz performance',
      value: loading ? null : avgAccuracy !== null ? `${avgAccuracy}%` : '—',
      icon: Target,
      to: '/progress',
      accent: 'from-emerald-500 to-emerald-700',
    },
    {
      label: 'Weak topics',
      value: loading ? null : weak.length,
      icon: AlertTriangle,
      to: '/progress',
      accent: 'from-amber-500 to-amber-600',
    },
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        icon={LayoutDashboard}
        title="Welcome back"
        subtitle="Here is an overview of your study activity, performance, and everything happening across your learning workspace."
        actions={
          <Button onClick={() => navigate('/materials')}>
            <Upload className="h-4 w-4" />
            Upload PDF
          </Button>
        }
      />

      {health.status === 'offline' && (
        <div className="flex items-center justify-between gap-3 rounded-2xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-800">
          <span className="flex items-center gap-2">
            <AlertTriangle className="h-4 w-4 shrink-0" />
            The backend is offline — stats and AI features need your FastAPI server running. If the
            server is already running, this is likely a CORS block; see Settings for the fix.
          </span>
          <Link to="/settings" className="shrink-0 font-semibold underline underline-offset-2">
            Settings
          </Link>
        </div>
      )}

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        {stats.map(({ label, value, icon: Icon, to, accent }) => (
          <Card key={label} hover className="p-5">
            <Link to={to} className="block">
              <div className="flex items-center justify-between">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white ${accent}`}
                >
                  <Icon className="h-5 w-5" />
                </div>
                <TrendingUp className="h-4 w-4 text-slate-300" />
              </div>
              {value === null ? (
                <Skeleton className="mt-4 h-8 w-16" />
              ) : (
                <p className="mt-4 font-display text-3xl font-extrabold tracking-tight text-slate-900">
                  {value}
                </p>
              )}
              <p className="mt-1 text-sm text-slate-500">{label}</p>
            </Link>
          </Card>
        ))}
      </div>

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Quick actions */}
        <Card className="p-6 lg:col-span-2">
          <div className="mb-4 flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-brand-600" />
            <h2 className="text-lg font-bold">Quick actions</h2>
          </div>
          <div className="grid gap-3 sm:grid-cols-2">
            {quickActions.map(({ to, icon: Icon, label, desc }) => (
              <button
                key={to}
                onClick={() => navigate(to)}
                className="group flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 text-left transition-all duration-150 hover:-translate-y-0.5 hover:border-brand-200 hover:bg-brand-50/60 hover:shadow-card"
              >
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-white shadow-sm ring-1 ring-slate-200 transition-colors group-hover:ring-brand-200">
                  <Icon className="h-4.5 w-4.5 h-[18px] w-[18px] text-brand-600" />
                </div>
                <span>
                  <span className="block text-sm font-semibold text-slate-900">{label}</span>
                  <span className="mt-0.5 block text-xs text-slate-500">{desc}</span>
                </span>
              </button>
            ))}
          </div>
        </Card>

        {/* Weak topics */}
        <Card className="p-6">
          <div className="mb-4 flex items-center gap-2">
            <AlertTriangle className="h-5 w-5 text-amber-500" />
            <h2 className="text-lg font-bold">Weak topics</h2>
          </div>
          {loading ? (
            <div className="space-y-2">
              {[0, 1, 2].map((i) => (
                <Skeleton key={i} className="h-9 w-full" />
              ))}
            </div>
          ) : error ? (
            <p className="text-sm text-slate-500">
              Could not load weak topics — check the backend connection.
            </p>
          ) : weak.length === 0 ? (
            <p className="text-sm leading-relaxed text-slate-500">
              No weak topics yet. Take a quiz to see which areas need revision.
            </p>
          ) : (
            <ul className="space-y-2">
              {weak.slice(0, 6).map((topic) => (
                <li
                  key={topic}
                  className="flex items-center gap-2 rounded-lg bg-amber-50 px-3 py-2 text-sm font-medium text-amber-800 ring-1 ring-amber-100"
                >
                  <Target className="h-3.5 w-3.5 shrink-0 text-amber-500" />
                  <span className="truncate">{topic}</span>
                </li>
              ))}
            </ul>
          )}
          <Link
            to="/progress"
            className="mt-4 inline-flex items-center gap-1 text-sm font-semibold text-brand-600 hover:text-brand-700"
          >
            View full analysis
            <TrendingUp className="h-4 w-4" />
          </Link>
        </Card>
      </div>

      {/* Recent activity */}
      <Card className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <Activity className="h-5 w-5 text-brand-600" />
          <h2 className="text-lg font-bold">Recent activity</h2>
        </div>
        {loading ? (
          <div className="space-y-3">
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} className="h-12 w-full" />
            ))}
          </div>
        ) : activity.length === 0 ? (
          <p className="text-sm text-slate-500">
            No activity yet — upload a PDF or generate a quiz to get started.
          </p>
        ) : (
          <ul className="divide-y divide-slate-100">
            {activity.slice(0, 8).map((event) => {
              const Icon = activityIcons[event.type] ?? FileText;
              return (
                <li key={event.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div
                    className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full ${
                      activityColors[event.type] ?? 'bg-slate-100 text-slate-500'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{event.title}</p>
                    {event.detail && (
                      <p className="truncate text-xs text-slate-500">{event.detail}</p>
                    )}
                  </div>
                  <span className="flex shrink-0 items-center gap-1 text-xs text-slate-400">
                    <Clock className="h-3.5 w-3.5" />
                    {timeAgo(event.timestamp)}
                  </span>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
