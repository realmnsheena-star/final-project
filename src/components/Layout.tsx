import { NavLink, useNavigate } from 'react-router-dom';
import { useState } from 'react';
import {
  Activity,
  Bot,
  FileText,
  GraduationCap,
  LayoutDashboard,
  Menu,
  NotebookPen,
  RefreshCw,
  Settings,
  ShieldCheck,
  TrendingUp,
  Upload,
  X,
} from 'lucide-react';
import { appStore, useAppState } from '@/lib/store';

const nav = [
  { to: '/', icon: LayoutDashboard, label: 'Dashboard' },
  { to: '/tutor', icon: Bot, label: 'AI Tutor' },
  { to: '/materials', icon: FileText, label: 'Study Materials' },
  { to: '/notes', icon: NotebookPen, label: 'AI Notes' },
  { to: '/quiz', icon: GraduationCap, label: 'Quiz Generator' },
  { to: '/review', icon: ShieldCheck, label: 'Accuracy Reviewer' },
  { to: '/progress', icon: TrendingUp, label: 'Learning Progress' },
  { to: '/settings', icon: Settings, label: 'Settings' },
];

const healthStyles = {
  checking: { dot: 'bg-amber-400 animate-pulse', text: 'text-amber-600' },
  online: { dot: 'bg-emerald-500', text: 'text-emerald-600' },
  offline: { dot: 'bg-rose-500', text: 'text-rose-600' },
} as const;

function SidebarContent() {
  const { health } = useAppState();
  const navigate = useNavigate();
  const style = healthStyles[health.status];

  return (
    <div className="flex h-full flex-col">
      <div className="flex items-center gap-3 px-6 py-6">
        <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-card">
          <GraduationCap className="h-6 w-6" />
        </div>
        <div>
          <p className="font-display text-lg font-extrabold leading-none tracking-tight text-slate-900">
            STUDYMATE
          </p>
          <p className="mt-1 text-[11px] font-semibold tracking-widest text-brand-600">AI PLATFORM</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 overflow-y-auto px-3 scrollbar-thin">
        {nav.map(({ to, icon: Icon, label }) => (
          <NavLink
            key={to}
            to={to}
            end={to === '/'}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-all duration-150 ${
                isActive
                  ? 'bg-brand-50 text-brand-700 shadow-sm ring-1 ring-brand-100'
                  : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
              }`
            }
          >
            <Icon className="h-[18px] w-[18px] shrink-0" />
            {label}
          </NavLink>
        ))}
      </nav>

      <div className="space-y-3 border-t border-slate-200/80 p-4">
        <button
          onClick={() => navigate('/materials')}
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700"
        >
          <Upload className="h-4 w-4" />
          Upload PDF
        </button>
        <button
          onClick={() => appStore.checkHealth()}
          className="flex w-full items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs font-medium text-slate-600 transition-colors hover:bg-slate-50"
          title="Check backend health"
        >
          <span className="flex items-center gap-2">
            <Activity className={`h-4 w-4 ${style.text}`} />
            Backend {health.status}
          </span>
          <span className="flex items-center gap-2">
            <span className={`h-2 w-2 rounded-full ${style.dot}`} />
            <RefreshCw className="h-3.5 w-3.5 text-slate-400" />
          </span>
        </button>
      </div>
    </div>
  );
}

export default function Layout({ children }: { children: React.ReactNode }) {
  const [mobileOpen, setMobileOpen] = useState(false);

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-slate-50 to-brand-50/60">
      {/* Desktop sidebar */}
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-64 border-r border-slate-200/80 bg-white/90 backdrop-blur lg:block">
        <SidebarContent />
      </aside>

      {/* Mobile top bar */}
      <header className="sticky top-0 z-40 flex items-center justify-between border-b border-slate-200/80 bg-white/90 px-4 py-3 backdrop-blur lg:hidden">
        <div className="flex items-center gap-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-gradient-to-br from-brand-500 to-brand-700 text-white">
            <GraduationCap className="h-5 w-5" />
          </div>
          <span className="font-display text-base font-extrabold tracking-tight">STUDYMATE</span>
        </div>
        <button
          onClick={() => setMobileOpen((v) => !v)}
          className="rounded-lg p-2 text-slate-600 hover:bg-slate-100"
          aria-label="Toggle menu"
        >
          {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
        </button>
      </header>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 lg:hidden">
          <div className="absolute inset-0 bg-slate-900/40" onClick={() => setMobileOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-72 bg-white shadow-xl">
            <SidebarContent />
          </aside>
        </div>
      )}

      <main className="px-4 py-6 sm:px-6 lg:ml-64 lg:px-10 lg:py-8">
        <div className="mx-auto max-w-6xl animate-fade-up">{children}</div>
      </main>
    </div>
  );
}
