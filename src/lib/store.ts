import { useEffect, useState } from 'react';
import { API_KEY_STORAGE, api, probeReachable } from './api';
import type { DocumentSummary, HealthResponse } from './types';
export type HealthState = {
  status: 'checking' | 'online' | 'offline';
  info: HealthResponse | Record<string, unknown> | null;
  checkedAt: Date | null;
  corsBlocked?: boolean;
};

type GlobalState = {
  documents: DocumentSummary[];
  documentsLoaded: boolean;
  health: HealthState;
  apiKey: string | null;
  preferences: Preferences;
};

export interface Preferences {
  quizQuestionCount: number;
  detailLevel: 'concise' | 'standard' | 'detailed';
  emailDigest: boolean;
  studyReminders: boolean;
}

const DEFAULT_PREFERENCES: Preferences = {
  quizQuestionCount: 5,
  detailLevel: 'standard',
  emailDigest: false,
  studyReminders: true,
};

const PREFS_STORAGE = 'studymate-preferences';

function loadPreferences(): Preferences {
  try {
    const raw = localStorage.getItem(PREFS_STORAGE);
    if (raw) return { ...DEFAULT_PREFERENCES, ...JSON.parse(raw) };
  } catch {
    /* ignore malformed stored data */
  }
  return DEFAULT_PREFERENCES;
}

let state: GlobalState = {
  documents: [],
  documentsLoaded: false,
  health: { status: 'checking', info: null, checkedAt: null },
  apiKey: localStorage.getItem(API_KEY_STORAGE),
  preferences: loadPreferences(),
};

const listeners = new Set<() => void>();

function setState(patch: Partial<GlobalState>) {
  state = { ...state, ...patch };
  listeners.forEach((l) => l());
}

export function useAppState() {
  const [, force] = useState(0);
  useEffect(() => {
    const l = () => force((n) => n + 1);
    listeners.add(l);
    return () => {
      listeners.delete(l);
    };
  }, []);
  return state;
}

export const appStore = {
  get: () => state,

  setApiKey: (key: string | null) => {
    if (key) localStorage.setItem(API_KEY_STORAGE, key);
    else localStorage.removeItem(API_KEY_STORAGE);
    setState({ apiKey: key });
  },

  setPreferences: (prefs: Partial<Preferences>) => {
    const preferences = { ...state.preferences, ...prefs };
    localStorage.setItem(PREFS_STORAGE, JSON.stringify(preferences));
    setState({ preferences });
  },

  async checkHealth() {
    setState({ health: { status: 'checking', info: null, checkedAt: null } });
    try {
      const info = (await api.health()) as HealthResponse | Record<string, unknown>;
      // Health status is determined ONLY by GET /health succeeding.
      // Optional endpoints (history, etc.) may fail without affecting this.
      setState({
        health: { status: 'online', info, checkedAt: new Date(), corsBlocked: false },
      });
    } catch {
      // /health failed — check if the server is at least reachable. If it is,
      // the failure is CORS, not an outage.
      const reachable = await probeReachable();
      setState({
        health: {
          status: 'offline',
          info: null,
          checkedAt: new Date(),
          corsBlocked: reachable,
        },
      });
    }
  },

  async refreshDocuments() {
    try {
      const history = await api.getHistory();
      const docs = (history as { documents_list?: DocumentSummary[] }).documents_list ?? [];
      setState({ documents: docs, documentsLoaded: true });
    } catch {
      // surfaced by pages via their own error handling; mark loaded so UI stops retrying
      setState({ documentsLoaded: true });
    }
  },

  addDocument: (doc: DocumentSummary) => {
    setState({ documents: [doc, ...state.documents] });
  },

  updateDocument: (id: string, patch: Partial<DocumentSummary>) => {
    setState({
      documents: state.documents.map((d) => (d.id === id ? { ...d, ...patch } : d)),
    });
  },
};
