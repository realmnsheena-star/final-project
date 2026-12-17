import { useCallback, useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertTriangle,
  BookOpen,
  Bot,
  FileText,
  RefreshCw,
  Send,
  Square,
  X,
} from 'lucide-react';
import PageHeader from '@/components/PageHeader';
import Card from '@/components/Card';
import Button from '@/components/Button';
import { api, BackendError } from '@/lib/api';
import { appStore, useAppState } from '@/lib/store';
import type { ChatCitation, ChatResponse } from '@/lib/types';
import { timeAgo } from '@/lib/format';

interface Message {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  citations?: ChatCitation[];
  error?: boolean;
  timestamp: string;
}

let messageId = 0;
const nextId = () => `msg-${Date.now()}-${messageId++}`;

export default function AiTutor() {
  const { documents, documentsLoaded } = useAppState();
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [sending, setSending] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [activeDoc, setActiveDoc] = useState<string>('');
  const bottomRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  const readyDocs = documents.filter((d) => d.status === 'ready');

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, sending]);

  const send = useCallback(async () => {
    const text = input.trim();
    if (!text || sending) return;

    const userMsg: Message = { id: nextId(), role: 'user', content: text, timestamp: new Date().toISOString() };
    setMessages((m) => [...m, userMsg]);
    setInput('');
    setSending(true);
    setError(null);

    try {
      const res: ChatResponse = await api.askTutor({
        question: text,
        document_id: activeDoc || undefined,
        history: messages.slice(-6).map((m) => ({ role: m.role, content: m.content })),
      });
      setMessages((m) => [
        ...m,
        {
          id: nextId(),
          role: 'assistant',
          content: res.answer,
          citations: res.citations,
          timestamp: new Date().toISOString(),
        },
      ]);
    } catch (e) {
      const message =
        e instanceof BackendError ? e.message : 'The tutor could not answer. Please try again.';
      setError(message);
      setMessages((m) => [
        ...m,
        { id: nextId(), role: 'assistant', content: message, error: true, timestamp: new Date().toISOString() },
      ]);
    } finally {
      setSending(false);
      inputRef.current?.focus();
    }
  }, [activeDoc, input, messages, sending]);

  const handleKey = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      send();
    }
  };

  return (
    <div className="flex h-[calc(100vh-8rem)] min-h-[560px] flex-col lg:h-[calc(100vh-7rem)]">
      <PageHeader
        icon={Bot}
        title="AI Tutor"
        subtitle="Ask questions about your uploaded PDFs. Answers include citations to the exact pages they come from."
      />

      {documentsLoaded && readyDocs.length === 0 && (
        <Card className="mb-4 flex flex-col items-center gap-3 p-6 text-center sm:flex-row sm:text-left">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-brand-50">
            <BookOpen className="h-5 w-5 text-brand-600" />
          </div>
          <div className="flex-1">
            <p className="text-sm font-semibold text-slate-900">No study materials yet</p>
            <p className="mt-0.5 text-sm text-slate-500">
              Upload a PDF first so the tutor can answer questions about your content.
            </p>
          </div>
          <Link to="/materials">
            <Button size="sm">Upload a PDF</Button>
          </Link>
        </Card>
      )}

      {/* Document filter */}
      {readyDocs.length > 0 && (
        <div className="mb-4 flex items-center gap-2 overflow-x-auto pb-1 scrollbar-thin">
          <button
            onClick={() => setActiveDoc('')}
            className={`shrink-0 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
              activeDoc === ''
                ? 'bg-brand-600 text-white'
                : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
            }`}
          >
            All documents
          </button>
          {readyDocs.map((d) => (
            <button
              key={d.id}
              onClick={() => setActiveDoc(d.id)}
              className={`flex shrink-0 items-center gap-1.5 rounded-full px-3.5 py-1.5 text-xs font-semibold transition-colors ${
                activeDoc === d.id
                  ? 'bg-brand-600 text-white'
                  : 'bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50'
              }`}
            >
              <FileText className="h-3.5 w-3.5" />
              {d.filename}
            </button>
          ))}
        </div>
      )}

      {/* Messages */}
      <Card className="flex min-h-0 flex-1 flex-col overflow-hidden">
        <div className="min-h-0 flex-1 space-y-4 overflow-y-auto p-4 sm:p-6 scrollbar-thin">
          {messages.length === 0 && !sending && (
            <div className="flex h-full flex-col items-center justify-center py-10 text-center">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-gradient-to-br from-brand-500 to-brand-700 text-white shadow-card">
                <Bot className="h-7 w-7" />
              </div>
              <h3 className="mt-4 text-base font-semibold">Ask anything about your materials</h3>
              <p className="mt-1 max-w-sm text-sm text-slate-500">
                Try "Explain the key idea in chapter 2" or "Summarize page 4 with an example."
              </p>
            </div>
          )}

          {messages.map((msg) => (
            <div
              key={msg.id}
              className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-2xl px-4 py-3 text-sm leading-relaxed sm:max-w-[75%] ${
                  msg.role === 'user'
                    ? 'bg-brand-600 text-white'
                    : msg.error
                      ? 'border border-rose-200 bg-rose-50 text-rose-800'
                      : 'bg-slate-100 text-slate-800'
                }`}
              >
                {msg.error && (
                  <span className="mb-1 flex items-center gap-1.5 text-xs font-semibold text-rose-600">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    Error
                  </span>
                )}
                <p className="whitespace-pre-wrap">{msg.content}</p>
                {msg.citations && msg.citations.length > 0 && (
                  <div className="mt-3 space-y-1.5 border-t border-slate-200 pt-2.5">
                    <p className="text-xs font-semibold text-slate-500">Sources</p>
                    {msg.citations.map((c, i) => (
                      <div
                        key={`${c.document_id}-${c.page}-${i}`}
                        className="flex items-start gap-2 rounded-lg bg-white px-3 py-2 text-xs ring-1 ring-slate-200"
                      >
                        <span className="mt-0.5 shrink-0 rounded bg-brand-100 px-1.5 py-0.5 font-semibold text-brand-700">
                          p.{c.page}
                        </span>
                        <div className="min-w-0">
                          <p className="truncate font-medium text-slate-700">{c.document_name}</p>
                          {c.snippet && (
                            <p className="mt-0.5 line-clamp-2 text-slate-500">"{c.snippet}"</p>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                )}
                <p
                  className={`mt-1.5 text-[10px] ${
                    msg.role === 'user' ? 'text-brand-200' : 'text-slate-400'
                  }`}
                >
                  {timeAgo(msg.timestamp)}
                </p>
              </div>
            </div>
          ))}

          {sending && (
            <div className="flex justify-start">
              <div className="flex items-center gap-1.5 rounded-2xl bg-slate-100 px-4 py-3">
                {[0, 1, 2].map((i) => (
                  <span
                    key={i}
                    className="h-2 w-2 animate-bounce rounded-full bg-slate-400"
                    style={{ animationDelay: `${i * 150}ms` }}
                  />
                ))}
              </div>
            </div>
          )}
          <div ref={bottomRef} />
        </div>

        {/* Composer */}
        <div className="border-t border-slate-200/80 p-3 sm:p-4">
          {error && !sending && (
            <div className="mb-2 flex items-center justify-between gap-2 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700 ring-1 ring-rose-100">
              <span className="flex items-center gap-1.5">
                <AlertTriangle className="h-3.5 w-3.5" />
                {error}
              </span>
              <button onClick={() => setError(null)} aria-label="Dismiss">
                <X className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
          <div className="flex items-end gap-2">
            <textarea
              ref={inputRef}
              value={input}
              onChange={(e) => setInput(e.target.value)}
              onKeyDown={handleKey}
              rows={1}
              placeholder="Ask a question about your materials..."
              className="max-h-32 min-h-[44px] flex-1 resize-none rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm text-slate-800 placeholder:text-slate-400 focus:border-brand-400 focus:outline-none focus:ring-2 focus:ring-brand-100"
            />
            {sending ? (
              <Button
                variant="secondary"
                className="h-[44px] px-4"
                onClick={() => setSending(false)}
                title="Force-stop waiting (request continues in background)"
              >
                <Square className="h-4 w-4" />
              </Button>
            ) : (
              <Button className="h-[44px] px-4" onClick={send} disabled={!input.trim()}>
                <Send className="h-4 w-4" />
                <span className="hidden sm:inline">Send</span>
              </Button>
            )}
          </div>
          <p className="mt-2 text-center text-[11px] text-slate-400">
            Answers are generated from your uploaded materials and may contain mistakes.
          </p>
        </div>
      </Card>
    </div>
  );
}
