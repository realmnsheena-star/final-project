import { useEffect, useState } from 'react';
import {
  Bell,
  Check,
  KeyRound,
  Link2,
  RefreshCw,
  Save,
  Server,
  Settings as SettingsIcon,
  ShieldCheck,
  WifiOff,
  X,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';
import Button from '@/components/Button';
import { API_URL } from '@/lib/api';
import { appStore, useAppState } from '@/lib/store';

function HealthIndicator() {
  const { health } = useAppState();
  const [checking, setChecking] = useState(false);

  const check = async () => {
    setChecking(true);
    await appStore.checkHealth();
    setChecking(false);
  };

  useEffect(() => {
    if (health.status === 'checking') {
      // reflect initial global check
    }
  }, [health.status]);

  const config = {
    checking: {
      dot: 'bg-amber-400 animate-pulse',
      icon: RefreshCw,
      iconCls: 'text-amber-500 animate-spin',
      title: 'Checking connection...',
      desc: 'Contacting the backend health endpoint.',
    },
    online: {
      dot: 'bg-emerald-500',
      icon: ShieldCheck,
      iconCls: 'text-emerald-600',
      title: 'Backend online',
      desc: 'All AI features are ready to use.',
    },
    offline: {
      dot: 'bg-rose-500',
      icon: WifiOff,
      iconCls: 'text-rose-600',
      title: health.corsBlocked ? 'Blocked by CORS policy' : 'Backend offline',
      desc: health.corsBlocked
        ? `The server at ${API_URL} is running and responding, but the browser blocked the request. Add CORSMiddleware with allow_origins ["http://localhost:5173", "http://127.0.0.1:5173"] to your FastAPI app, then reload.`
        : `Could not reach ${API_URL}. Start your FastAPI server so AI features can work.`,
    },
  }[health.status];

  const Icon = config.icon;
  const info = health.info as Record<string, unknown> | null;

  return (
    <Card className="p-6">
      <div className="flex items-start gap-4">
        <div
          className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl ${
            health.status === 'online'
              ? 'bg-emerald-50'
              : health.status === 'offline'
                ? 'bg-rose-50'
                : 'bg-amber-50'
          }`}
        >
          <Icon className={`h-6 w-6 ${config.iconCls}`} />
        </div>
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-lg font-bold">{config.title}</h2>
            <span className={`h-2.5 w-2.5 rounded-full ${config.dot}`} />
          </div>
          <p className="mt-0.5 text-sm text-slate-500">{config.desc}</p>

          <div className="mt-4 space-y-2 text-sm">
            <div className="flex items-center gap-2 rounded-lg bg-slate-50 px-3 py-2 ring-1 ring-slate-100">
              <Link2 className="h-4 w-4 shrink-0 text-slate-400" />
              <span className="truncate font-mono text-xs text-slate-600">{API_URL}</span>
            </div>
            {health.status === 'online' && info && (
              <div className="flex flex-wrap gap-2">
                {typeof info.version === 'string' && (
                  <span className="rounded-full bg-emerald-50 px-3 py-1 text-xs font-semibold text-emerald-700 ring-1 ring-emerald-200">
                    v{info.version}
                  </span>
                )}
                {typeof info.model === 'string' && (
                  <span className="rounded-full bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-700 ring-1 ring-brand-200">
                    model: {info.model}
                  </span>
                )}
              </div>
            )}
            {health.checkedAt && (
              <p className="text-xs text-slate-400">
                Last checked at {health.checkedAt.toLocaleTimeString()}
              </p>
            )}
          </div>

          <Button variant="secondary" size="sm" className="mt-4" onClick={check} loading={checking}>
            <RefreshCw className="h-4 w-4" />
            Check connection
          </Button>
        </div>
      </div>
    </Card>
  );
}

function ApiKeyCard() {
  const { apiKey } = useAppState();
  const [value, setValue] = useState(apiKey ?? '');
  const [saved, setSaved] = useState(false);

  const save = () => {
    appStore.setApiKey(value.trim() || null);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2">
        <KeyRound className="h-5 w-5 text-brand-600" />
        <h2 className="text-lg font-bold">API key</h2>
      </div>
      <p className="mt-1 text-sm text-slate-500">
        Optional bearer token sent with every request if your backend requires authentication.
      </p>
      <div className="mt-4 flex gap-2">
        <input
          type="password"
          value={value}
          onChange={(e) => setValue(e.target.value)}
          placeholder="Leave empty if not required"
          className="flex-1 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
        />
        <Button onClick={save}>
          {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saved ? 'Saved' : 'Save'}
        </Button>
      </div>
    </Card>
  );
}

function PreferencesCard() {
  const { preferences } = useAppState();
  const [draft, setDraft] = useState(preferences);
  const [saved, setSaved] = useState(false);

  const save = () => {
    appStore.setPreferences(draft);
    setSaved(true);
    setTimeout(() => setSaved(false), 2000);
  };

  return (
    <Card className="p-6">
      <div className="flex items-center gap-2">
        <SettingsIcon className="h-5 w-5 text-brand-600" />
        <h2 className="text-lg font-bold">Study preferences</h2>
      </div>

      <div className="mt-5 space-y-5">
        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">
            Default quiz length
          </label>
          <select
            value={draft.quizQuestionCount}
            onChange={(e) => setDraft({ ...draft, quizQuestionCount: Number(e.target.value) })}
            className="w-full rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100 sm:w-48"
          >
            {[3, 5, 8, 10, 15, 20].map((n) => (
              <option key={n} value={n}>
                {n} questions
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="mb-1.5 block text-sm font-semibold text-slate-700">
            Notes detail level
          </label>
          <div className="flex flex-wrap gap-2">
            {(['concise', 'standard', 'detailed'] as const).map((level) => (
              <button
                key={level}
                onClick={() => setDraft({ ...draft, detailLevel: level })}
                className={`rounded-xl px-4 py-2 text-sm font-semibold capitalize transition-colors ${
                  draft.detailLevel === level
                    ? 'bg-brand-600 text-white'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {level}
              </button>
            ))}
          </div>
        </div>

        <div className="space-y-3">
          {(
            [
              ['studyReminders', 'Study reminders', 'Get nudged to keep a regular study routine.'],
              ['emailDigest', 'Weekly email digest', 'A summary of your progress once a week.'],
            ] as const
          ).map(([key, label, desc]) => (
            <label key={key} className="flex cursor-pointer items-center justify-between gap-4">
              <span>
                <span className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                  <Bell className="h-4 w-4 text-slate-400" />
                  {label}
                </span>
                <span className="mt-0.5 block text-xs text-slate-500">{desc}</span>
              </span>
              <button
                type="button"
                role="switch"
                aria-checked={draft[key]}
                onClick={() => setDraft({ ...draft, [key]: !draft[key] })}
                className={`relative h-6 w-11 shrink-0 rounded-full transition-colors ${
                  draft[key] ? 'bg-brand-600' : 'bg-slate-300'
                }`}
              >
                <span
                  className={`absolute top-0.5 h-5 w-5 rounded-full bg-white shadow transition-all ${
                    draft[key] ? 'left-[22px]' : 'left-0.5'
                  }`}
                />
              </button>
            </label>
          ))}
        </div>

        <Button onClick={save}>
          {saved ? <Check className="h-4 w-4" /> : <Save className="h-4 w-4" />}
          {saved ? 'Preferences saved' : 'Save preferences'}
        </Button>
      </div>
    </Card>
  );
}

export default function SettingsPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        icon={SettingsIcon}
        title="Settings"
        subtitle="Manage the connection to your backend, optional API authentication, and your personal study preferences."
      />
      <div className="grid items-start gap-6 lg:grid-cols-2">
        <div className="space-y-6">
          <HealthIndicator />
          <ApiKeyCard />
        </div>
        <div className="space-y-6">
          <PreferencesCard />
          <Card className="p-6">
            <div className="flex items-center gap-2">
              <Server className="h-5 w-5 text-brand-600" />
              <h2 className="text-lg font-bold">Backend URL</h2>
            </div>
            <p className="mt-1 text-sm leading-relaxed text-slate-500">
              The address is configured with the <span className="font-mono text-xs">VITE_API_URL</span>{' '}
              environment variable and is currently set to{' '}
              <span className="font-mono text-xs text-slate-700">{API_URL}</span>. Restart the app after
              changing it.
            </p>
          </Card>
        </div>
      </div>
    </div>
  );
}
