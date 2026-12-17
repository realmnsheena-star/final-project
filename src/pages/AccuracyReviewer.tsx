import { useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  FileText,
  Quote,
  ShieldCheck,
  XCircle,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';
import Button from '@/components/Button';
import ErrorState from '@/components/ErrorState';
import { api, BackendError } from '@/lib/api';
import { useAppState } from '@/lib/store';
import type { AccuracyClaim, AccuracyReport } from '@/lib/types';

const verdictConfig: Record<
  AccuracyClaim['verdict'],
  { icon: typeof CheckCircle2; label: string; badge: string; iconCls: string }
> = {
  verified: {
    icon: CheckCircle2,
    label: 'Verified',
    badge: 'bg-emerald-50 text-emerald-700 ring-emerald-200',
    iconCls: 'text-emerald-500',
  },
  unsupported: {
    icon: AlertTriangle,
    label: 'Unsupported claim',
    badge: 'bg-amber-50 text-amber-700 ring-amber-200',
    iconCls: 'text-amber-500',
  },
  potential_error: {
    icon: XCircle,
    label: 'Potential error',
    badge: 'bg-rose-50 text-rose-700 ring-rose-200',
    iconCls: 'text-rose-500',
  },
};

const reviewConfig = {
  pending: { label: 'Awaiting human review', cls: 'bg-slate-100 text-slate-600' },
  approved: { label: 'Human reviewed: approved', cls: 'bg-emerald-100 text-emerald-700' },
  rejected: { label: 'Human reviewed: rejected', cls: 'bg-rose-100 text-rose-700' },
} as const;

export default function AccuracyReviewer() {
  const { documents, documentsLoaded, health } = useAppState();
  const readyDocs = documents.filter((d) => d.status === 'ready');
  const [docId, setDocId] = useState('');
  const [report, setReport] = useState<AccuracyReport | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const selected = readyDocs.find((d) => d.id === docId) ?? readyDocs[0];
  const offline = health.status === 'offline';

  const run = async () => {
    if (!selected) return;
    setLoading(true);
    setError(null);
    setReport(null);
    try {
      const res = await api.reviewAccuracy(selected.id);
      setReport(res);
    } catch (e) {
      setError(e);
    } finally {
      setLoading(false);
    }
  };

  const counts = report
    ? {
        verified: report.claims.filter((c) => c.verdict === 'verified').length,
        unsupported: report.claims.filter((c) => c.verdict === 'unsupported').length,
        error: report.claims.filter((c) => c.verdict === 'potential_error').length,
      }
    : null;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={ShieldCheck}
        title="Accuracy Reviewer"
        subtitle="Check the claims in your documents. The reviewer flags verified facts, unsupported claims, and potential errors for human review."
      />

      <Card className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Document to review
            </label>
            {!documentsLoaded ? (
              <div className="skeleton h-11 w-full" />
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
          <Button onClick={run} loading={loading} disabled={!selected || offline}>
            <ShieldCheck className="h-4 w-4" />
            Run accuracy review
          </Button>
        </div>
        {offline && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 ring-1 ring-amber-100">
            The backend is offline — start your FastAPI server to run a review.
          </p>
        )}
      </Card>

      {loading && (
        <Card className="space-y-3 p-6">
          {[0, 1, 2, 3].map((i) => (
            <div key={i} className="skeleton h-20 w-full" />
          ))}
        </Card>
      )}

      {error !== null && !loading && <ErrorState error={error} onRetry={run} title="Review failed" />}

      {report && !loading && (
        <>
          <div className="grid gap-4 sm:grid-cols-3">
            {(
              [
                ['verified', 'Verified claims', 'from-emerald-500 to-emerald-700'],
                ['unsupported', 'Unsupported claims', 'from-amber-500 to-amber-600'],
                ['error', 'Potential errors', 'from-rose-500 to-rose-600'],
              ] as const
            ).map(([key, label, accent]) => (
              <Card key={key} className="p-5">
                <div
                  className={`flex h-10 w-10 items-center justify-center rounded-xl bg-gradient-to-br text-white ${accent}`}
                >
                  <ShieldCheck className="h-5 w-5" />
                </div>
                <p className="mt-3 font-display text-3xl font-extrabold tracking-tight text-slate-900">
                  {counts?.[key]}
                </p>
                <p className="mt-0.5 text-sm text-slate-500">{label}</p>
              </Card>
            ))}
          </div>

          <Card className="p-6">
            <div className="mb-5 flex flex-wrap items-center gap-2">
              <FileText className="h-5 w-5 text-brand-600" />
              <h2 className="text-lg font-bold">{report.document_name ?? 'Review results'}</h2>
              <span className="ml-auto rounded-full bg-slate-100 px-3 py-1 text-xs font-semibold text-slate-600">
                {report.claims.length} claims analyzed
              </span>
            </div>

            {report.claims.length === 0 ? (
              <p className="text-sm text-slate-500">
                No claims were found in this document.
              </p>
            ) : (
              <ul className="space-y-3">
                {report.claims.map((claim, i) => {
                  const cfg = verdictConfig[claim.verdict] ?? verdictConfig.unsupported;
                  const Icon = cfg.icon;
                  const review =
                    claim.human_review_status !== undefined
                      ? reviewConfig[claim.human_review_status]
                      : null;
                  return (
                    <li
                      key={i}
                      className="rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 transition-colors hover:border-brand-200"
                    >
                      <div className="flex flex-wrap items-center gap-2">
                        <Icon className={`h-4.5 w-4.5 h-[18px] w-[18px] shrink-0 ${cfg.iconCls}`} />
                        <span
                          className={`rounded-full px-2.5 py-0.5 text-xs font-bold ring-1 ${cfg.badge}`}
                        >
                          {cfg.label}
                        </span>
                        {review && (
                          <span
                            className={`flex items-center gap-1 rounded-full px-2.5 py-0.5 text-xs font-semibold ${review.cls}`}
                          >
                            <Clock className="h-3 w-3" />
                            {review.label}
                          </span>
                        )}
                        {claim.source_page !== undefined && (
                          <span className="ml-auto flex items-center gap-1 text-xs font-medium text-slate-500">
                            <Quote className="h-3.5 w-3.5" />
                            p.{claim.source_page}
                          </span>
                        )}
                      </div>
                      <p className="mt-2.5 text-sm font-medium leading-relaxed text-slate-800">
                        "{claim.claim}"
                      </p>
                      {claim.explanation && (
                        <p className="mt-1.5 text-sm leading-relaxed text-slate-600">
                          {claim.explanation}
                        </p>
                      )}
                    </li>
                  );
                })}
              </ul>
            )}
          </Card>
        </>
      )}

      {!report && !loading && !error && (
        <Card className="flex flex-col items-center p-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50">
            <ShieldCheck className="h-7 w-7 text-brand-500" />
          </div>
          <h3 className="mt-4 text-base font-semibold">Review results appear here</h3>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-500">
            Pick a document and run the reviewer to see verified claims, unsupported statements, and
            potential errors with page citations.
          </p>
        </Card>
      )}
    </div>
  );
}
