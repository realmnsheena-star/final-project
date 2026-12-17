import { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  FileSearch,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Upload,
  UploadCloud,
  X,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';
import Button from '@/components/Button';
import ErrorState from '@/components/ErrorState';
import EmptyState from '@/components/EmptyState';
import Skeleton from '@/components/Skeleton';
import { api, BackendError } from '@/lib/api';
import { appStore, useAppState } from '@/lib/store';
import type { SearchMatch } from '@/lib/types';
import { formatBytes, timeAgo } from '@/lib/format';

const POLL_INTERVAL = 4000;

const statusBadge = {
  processing: { label: 'Processing', style: 'bg-amber-50 text-amber-700 ring-amber-200' },
  ready: { label: 'Ready', style: 'bg-emerald-50 text-emerald-700 ring-emerald-200' },
  failed: { label: 'Failed', style: 'bg-rose-50 text-rose-700 ring-rose-200' },
} as const;

export default function StudyMaterials() {
  const { documents, documentsLoaded, health } = useAppState();
  const [dragActive, setDragActive] = useState(false);
  const [uploads, setUploads] = useState<{ name: string; state: 'uploading' | 'done' | 'error'; error?: string }[]>([]);
  const [query, setQuery] = useState('');
  const [searching, setSearching] = useState(false);
  const [searchError, setSearchError] = useState<string | null>(null);
  const [results, setResults] = useState<SearchMatch[] | null>(null);

  // Poll for processing status while any document is still processing
  useEffect(() => {
    const anyProcessing = documents.some((d) => d.status === 'processing');
    if (!anyProcessing || health.status !== 'online') return;
    const id = setInterval(() => {
      appStore.refreshDocuments();
    }, POLL_INTERVAL);
    return () => clearInterval(id);
  }, [documents, health.status]);

  const handleFiles = async (files: FileList | File[]) => {
    for (const file of Array.from(files)) {
      if (file.type !== 'application/pdf' && !file.name.toLowerCase().endsWith('.pdf')) {
        setUploads((u) => [...u, { name: file.name, state: 'error', error: 'Only PDF files are supported.' }]);
        continue;
      }
      setUploads((u) => [...u, { name: file.name, state: 'uploading' }]);
      try {
        const res = await api.uploadDocument(file);
        appStore.addDocument({
          id: res.id,
          filename: res.filename ?? file.name,
          size: file.size,
          pages: res.pages,
          status: 'ready',
          uploaded_at: new Date().toISOString(),
        });
        setUploads((u) => u.map((up) => (up.name === file.name ? { ...up, state: 'done' } : up)));
      } catch (e) {
        const msg = e instanceof BackendError ? e.message : 'Upload failed. Please try again.';
        setUploads((u) => u.map((up) => (up.name === file.name ? { ...up, state: 'error', error: msg } : up)));
      }
    }
  };

  const doSearch = async () => {
    const q = query.trim();
    if (!q) return;
    setSearching(true);
    setSearchError(null);
    setResults(null);
    try {
      const res = await api.searchDocuments(q);
      setResults(res.results ?? []);
    } catch (e) {
      setSearchError(e instanceof BackendError ? e.message : 'Search failed. Please try again.');
    } finally {
      setSearching(false);
    }
  };

  const hasDocs = documents.length > 0;

  return (
    <div className="space-y-6">
      <PageHeader
        icon={FileText}
        title="Study Materials"
        subtitle="Upload lecture notes, textbooks, and papers as PDFs. The AI uses these documents to answer questions, generate notes, and build quizzes."
      />

      {/* Dropzone */}
      <div
        onDragOver={(e) => {
          e.preventDefault();
          setDragActive(true);
        }}
        onDragLeave={() => setDragActive(false)}
        onDrop={(e) => {
          e.preventDefault();
          setDragActive(false);
          if (e.dataTransfer.files?.length) handleFiles(e.dataTransfer.files);
        }}
        className={`rounded-2xl border-2 border-dashed p-10 text-center transition-all duration-200 ${
          dragActive
            ? 'border-brand-400 bg-brand-50/80 scale-[1.01]'
            : 'border-slate-300 bg-white/70 hover:border-brand-300 hover:bg-brand-50/40'
        }`}
      >
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-card">
          <UploadCloud className="h-7 w-7" />
        </div>
        <p className="mt-4 font-display text-lg font-bold text-slate-900">
          Drag &amp; drop your PDFs here
        </p>
        <p className="mt-1 text-sm text-slate-500">or</p>
        <label className="mt-3 inline-flex cursor-pointer items-center gap-2 rounded-xl bg-brand-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-brand-700">
          <Upload className="h-4 w-4" />
          Choose files
          <input
            type="file"
            accept="application/pdf"
            multiple
            className="hidden"
            onChange={(e) => {
              if (e.target.files?.length) handleFiles(e.target.files);
              e.target.value = '';
            }}
          />
        </label>
        <p className="mt-3 text-xs text-slate-400">PDF only, up to 50 MB per file</p>
      </div>

      {/* Upload progress list */}
      {uploads.length > 0 && (
        <div className="space-y-2">
          {uploads.map((up, i) => (
            <Card key={`${up.name}-${i}`} className="flex items-center gap-3 p-4">
              {up.state === 'uploading' && (
                <Loader2 className="h-5 w-5 shrink-0 animate-spin text-brand-500" />
              )}
              {up.state === 'done' && <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-500" />}
              {up.state === 'error' && <AlertTriangle className="h-5 w-5 shrink-0 text-rose-500" />}
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-slate-900">{up.name}</p>
                {up.state === 'uploading' && (
                  <p className="text-xs text-slate-500">Uploading to the backend...</p>
                )}
                {up.state === 'done' && <p className="text-xs text-emerald-600">Uploaded successfully</p>}
                {up.state === 'error' && <p className="text-xs text-rose-600">{up.error}</p>}
              </div>
              {up.state !== 'uploading' && (
                <button
                  onClick={() => setUploads((u) => u.filter((_, idx) => idx !== i))}
                  className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-600"
                  aria-label="Dismiss"
                >
                  <X className="h-4 w-4" />
                </button>
              )}
            </Card>
          ))}
        </div>
      )}

      {/* Search inside documents */}
      <Card className="p-6">
        <div className="mb-4 flex items-center gap-2">
          <FileSearch className="h-5 w-5 text-brand-600" />
          <h2 className="text-lg font-bold">Search inside documents</h2>
        </div>
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Search className="absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && doSearch()}
              placeholder="Search for a topic, phrase, or keyword..."
              className="w-full rounded-xl border border-slate-200 bg-white py-2.5 pl-10 pr-4 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
          </div>
          <Button onClick={doSearch} loading={searching} disabled={!query.trim()}>
            Search
          </Button>
        </div>

        {searching && (
          <div className="mt-4 space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-14 w-full" />
            ))}
          </div>
        )}

        {searchError && (
          <div className="mt-4">
            <ErrorState error={new BackendError(searchError, true)} compact />
          </div>
        )}

        {results && (
          <div className="mt-4">
            {results.length === 0 ? (
              <p className="rounded-xl bg-slate-50 px-4 py-3 text-sm text-slate-500">
                No matches found in your documents.
              </p>
            ) : (
              <ul className="space-y-2">
                {results.map((r, i) => (
                  <li
                    key={`${r.document_id}-${r.page}-${i}`}
                    className="rounded-xl border border-slate-200/80 bg-slate-50/60 p-4 transition-colors hover:border-brand-200 hover:bg-brand-50/50"
                  >
                    <div className="flex items-center gap-2">
                      <span className="rounded bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700">
                        Page {r.page}
                      </span>
                      {r.document_name && (
                        <span className="truncate text-xs font-medium text-slate-500">{r.document_name}</span>
                      )}
                      {typeof r.score === 'number' && (
                        <span className="ml-auto shrink-0 text-xs text-slate-400">
                          relevance {(r.score * 100).toFixed(0)}%
                        </span>
                      )}
                    </div>
                    <p className="mt-2 text-sm leading-relaxed text-slate-700">{r.snippet}</p>
                  </li>
                ))}
              </ul>
            )}
          </div>
        )}
      </Card>

      {/* Document list */}
      <Card className="p-6">
        <div className="mb-4 flex items-center justify-between">
          <h2 className="text-lg font-bold">Your documents</h2>
          <Button variant="ghost" size="sm" onClick={() => appStore.refreshDocuments()}>
            <RefreshCw className="h-4 w-4" />
            Refresh
          </Button>
        </div>

        {!documentsLoaded ? (
          <div className="space-y-2">
            {[0, 1, 2].map((i) => (
              <Skeleton key={i} className="h-16 w-full" />
            ))}
          </div>
        ) : !hasDocs ? (
          <EmptyState
            icon={UploadCloud}
            title="No documents yet"
            description="Upload your first PDF above and it will appear here once processing completes."
          />
        ) : (
          <ul className="divide-y divide-slate-100">
            {documents.map((doc) => {
              const badge = statusBadge[doc.status] ?? statusBadge.processing;
              return (
                <li key={doc.id} className="flex items-center gap-3 py-3 first:pt-0 last:pb-0">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50 ring-1 ring-brand-100">
                    <FileText className="h-5 w-5 text-brand-600" />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{doc.filename}</p>
                    <p className="text-xs text-slate-500">
                      {formatBytes(doc.size)}
                      {doc.pages ? ` · ${doc.pages} pages` : ''} · uploaded {timeAgo(doc.uploaded_at)}
                    </p>
                  </div>
                  <span
                    className={`inline-flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ring-1 ${badge.style}`}
                  >
                    {doc.status === 'processing' && (
                      <Loader2 className="h-3 w-3 animate-spin" />
                    )}
                    {badge.label}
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
