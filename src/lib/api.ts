import type { ApiError } from './types';

export const API_URL = (
  import.meta.env.VITE_API_URL ?? 'http://localhost:8000'
).replace(/\/+$/, '');

export const API_KEY_STORAGE = 'studymate-api-key';

export class BackendError extends Error implements ApiError {
  offline: boolean;
  status?: number;

  constructor(message: string, offline: boolean, status?: number) {
    super(message);
    this.name = 'BackendError';
    this.offline = offline;
    this.status = status;
  }
}

export function isNotFound(e: unknown): boolean {
  return e instanceof BackendError && e.status === 404;
}

// Opaque probe: succeeds whenever the server responds at all, regardless of CORS.
// Used to distinguish "server not running" from "server reachable but CORS-blocked".
export async function probeReachable(): Promise<boolean> {
  try {
    await fetch(`${API_URL}/health`, { mode: 'no-cors', cache: 'no-store' });
    return true;
  } catch {
    return false;
  }
}

type Params = Record<string, string | number | undefined>;

function buildUrl(path: string, params?: Params): string {
  const url = new URL(path, `${API_URL}/`);
  if (params) {
    for (const [key, value] of Object.entries(params)) {
      if (value !== undefined) url.searchParams.set(key, String(value));
    }
  }
  return url.toString();
}

function authHeaders(): Record<string, string> {
  const key = localStorage.getItem(API_KEY_STORAGE);
  return key ? { Authorization: `Bearer ${key}` } : {};
}

async function parseError(res: Response): Promise<string> {
  try {
    const data = await res.json();
    return (
      data?.detail ?? data?.error ?? data?.message ?? `Request failed (${res.status})`
    );
  } catch {
    return `Request failed (${res.status} ${res.statusText})`;
  }
}

async function request<T>(
  path: string,
  init: RequestInit = {},
  params?: Params
): Promise<T> {
  let res: Response;
  try {
    res = await fetch(buildUrl(path, params), {
      ...init,
      headers: {
        ...authHeaders(),
        ...(init.body && !(init.body instanceof FormData)
          ? { 'Content-Type': 'application/json' }
          : {}),
        ...init.headers,
      },
    });
  } catch {
    throw new BackendError(
      'Cannot reach the backend. Make sure your FastAPI server is running and the API URL is correct in Settings.',
      true
    );
  }
  if (!res.ok) {
    throw new BackendError(await parseError(res), false, res.status);
  }
  if (res.status === 204) return {} as T;
  const text = await res.text();
  if (!text) return {} as T;
  try {
    return JSON.parse(text) as T;
  } catch {
    return {} as T;
  }
}

export const api = {
  health: () => request<unknown>('/health'),

  uploadDocument: (file: File) => {
    const form = new FormData();
    form.append('file', file);
    return request<{ id: string; filename: string; status: string; pages?: number }>(
      '/api/documents/upload',
      { method: 'POST', body: form }
    );
  },

  askTutor: (payload: {
    question: string;
    document_id?: string;
    history?: { role: string; content: string }[];
  }) =>
    request<import('./types').ChatResponse>('/api/tutor/ask', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  searchDocuments: (query: string, documentId?: string) =>
    request<{ results: import('./types').SearchMatch[] }>(
      '/api/documents/search',
      {
        method: 'POST',
        body: JSON.stringify({ query, document_id: documentId ?? null }),
      }
    ),

  generateNotes: (documentId: string, options?: Record<string, unknown>) =>
    request<import('./types').GeneratedNotes>('/api/notes/generate', {
      method: 'POST',
      body: JSON.stringify({ document_id: documentId, ...options }),
    }),

  generateQuiz: (documentId: string, questionCount: number) =>
    request<import('./types').GeneratedQuiz>('/api/quiz/generate', {
      method: 'POST',
      body: JSON.stringify({ document_id: documentId, num_questions: questionCount }),
    }),

  reviewAccuracy: (documentId: string) =>
    request<import('./types').AccuracyReport>('/api/review/accuracy', {
      method: 'POST',
      body: JSON.stringify({ document_id: documentId }),
    }),

  getHistory: async () => {
    try {
      return await request<import('./types').HistoryResponse>('/api/history');
    } catch (e) {
      if (isNotFound(e)) {
        // Endpoint not implemented yet on the backend — treat as empty history,
        // not as a backend outage.
        return {
          documents: 0,
          sessions: 0,
          quiz_history: [],
          weak_topics: [],
          recent_activity: [],
        } satisfies import('./types').HistoryResponse;
      }
      throw e;
    }
  },
};
