import { useState } from 'react';
import {
  BookOpen,
  FileText,
  Lightbulb,
  ListTree,
  NotebookPen,
  Quote,
  Sparkles,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';
import Button from '@/components/Button';
import ErrorState from '@/components/ErrorState';
import Skeleton from '@/components/Skeleton';
import CopyDownload from '@/components/CopyDownload';
import { api } from '@/lib/api';
import { appStore, useAppState } from '@/lib/store';
import type { GeneratedNotes } from '@/lib/types';

export default function AiNotes() {
  const { documents, documentsLoaded, preferences, health } = useAppState();
  const readyDocs = documents.filter((d) => d.status === 'ready');
  const [docId, setDocId] = useState('');
  const [notes, setNotes] = useState<GeneratedNotes | null>(null);
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<unknown>(null);

  const selected = readyDocs.find((d) => d.id === docId) ?? readyDocs[0];

  const generate = async () => {
    if (!selected) return;
    setGenerating(true);
    setError(null);
    setNotes(null);
    try {
      const res = await api.generateNotes(selected.id, {
        detail_level: preferences.detailLevel,
      });
      setNotes(res);
    } catch (e) {
      setError(e);
    } finally {
      setGenerating(false);
    }
  };

  const notesToMarkdown = (n: GeneratedNotes): string => {
    let md = `# ${n.title}\n\n`;
    for (const s of n.sections) {
      md += `## ${s.heading}\n\n${s.content}\n\n`;
      if (s.key_concepts.length) {
        md += `### Key concepts\n${s.key_concepts.map((c) => `- ${c}`).join('\n')}\n\n`;
      }
      if (s.examples.length) {
        md += `### Examples\n${s.examples.map((e) => `- ${e}`).join('\n')}\n\n`;
      }
      if (s.source_pages.length) {
        md += `> Sources: pages ${s.source_pages.join(', ')}\n\n`;
      }
    }
    return md;
  };

  const offline = health.status === 'offline';

  return (
    <div className="space-y-6">
      <PageHeader
        icon={NotebookPen}
        title="AI Notes"
        subtitle="Turn any uploaded PDF into structured study notes with headings, key concepts, worked examples, and page citations."
      />

      <Card className="p-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end">
          <div className="flex-1">
            <label className="mb-1.5 block text-sm font-semibold text-slate-700">
              Choose a document
            </label>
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
          <Button onClick={generate} loading={generating} disabled={!selected || offline}>
            <Sparkles className="h-4 w-4" />
            Generate notes
          </Button>
        </div>
        {offline && (
          <p className="mt-3 rounded-lg bg-amber-50 px-3 py-2 text-xs font-medium text-amber-700 ring-1 ring-amber-100">
            The backend is offline — start your FastAPI server to generate notes.
          </p>
        )}
      </Card>

      {generating && (
        <Card className="space-y-4 p-6">
          <Skeleton className="h-8 w-2/3" />
          {[0, 1, 2].map((i) => (
            <div key={i} className="space-y-2">
              <Skeleton className="h-5 w-1/3" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-full" />
              <Skeleton className="h-4 w-4/5" />
            </div>
          ))}
        </Card>
      )}

      {error !== null && <ErrorState error={error} onRetry={generate} title="Could not generate notes" />}

      {notes && !generating && (
        <Card className="animate-fade-up p-6 sm:p-8">
          <div className="flex flex-col gap-3 border-b border-slate-100 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
                Generated notes
              </p>
              <h2 className="mt-1 font-display text-xl font-extrabold tracking-tight sm:text-2xl">
                {notes.title}
              </h2>
            </div>
            <CopyDownload text={notesToMarkdown(notes)} filename={`${notes.title}.md`} />
          </div>

          <div className="mt-6 space-y-8">
            {notes.sections.map((section, i) => (
              <section key={i}>
                <h3 className="flex items-center gap-2 text-lg font-bold text-slate-900">
                  <ListTree className="h-5 w-5 text-brand-500" />
                  {section.heading}
                </h3>
                <p className="mt-2 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {section.content}
                </p>

                {section.key_concepts.length > 0 && (
                  <div className="mt-4 rounded-xl border border-brand-100 bg-brand-50/60 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-brand-700">
                      <Lightbulb className="h-4 w-4" />
                      Key concepts
                    </p>
                    <div className="mt-2 flex flex-wrap gap-2">
                      {section.key_concepts.map((c, j) => (
                        <span
                          key={j}
                          className="rounded-full bg-white px-3 py-1 text-xs font-medium text-brand-800 ring-1 ring-brand-200"
                        >
                          {c}
                        </span>
                      ))}
                    </div>
                  </div>
                )}

                {section.examples.length > 0 && (
                  <div className="mt-3 rounded-xl border border-sky-100 bg-sky-50/60 p-4">
                    <p className="flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-sky-700">
                      <BookOpen className="h-4 w-4" />
                      Examples
                    </p>
                    <ul className="mt-2 space-y-1.5">
                      {section.examples.map((ex, j) => (
                        <li key={j} className="text-sm leading-relaxed text-slate-700">
                          • {ex}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}

                <div className="mt-3 flex flex-wrap items-center gap-1.5 text-xs text-slate-400">
                  <Quote className="h-3.5 w-3.5" />
                  Source pages:
                  {section.source_pages.map((p) => (
                    <span
                      key={p}
                      className="rounded bg-slate-100 px-1.5 py-0.5 font-semibold text-slate-600"
                    >
                      p.{p}
                    </span>
                  ))}
                </div>
              </section>
            ))}
          </div>
        </Card>
      )}

      {!notes && !generating && !error && (
        <Card className="flex flex-col items-center p-10 text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-50">
            <FileText className="h-7 w-7 text-brand-500" />
          </div>
          <h3 className="mt-4 text-base font-semibold">Notes appear here</h3>
          <p className="mt-1 max-w-sm text-sm leading-relaxed text-slate-500">
            Pick a document and press "Generate notes" to create structured, cited study notes.
          </p>
        </Card>
      )}
    </div>
  );
}
