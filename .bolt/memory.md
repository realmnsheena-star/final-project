# Project memory

## Product intent & audience

- STUDYMATE AI — full-stack AI academic learning platform for students; frontend on Vite + React + TypeScript + Tailwind + lucide-react.
- Frontend connects to an external Python FastAPI backend (`http://127.0.0.1:8000` locally); no mocked AI responses, fake uploads, or fake data — everything comes from the live API.
- Backend URL configured via `VITE_API_URL` (`.env` set to `http://127.0.0.1:8000`; frontend dev server at `http://localhost:5173`).

## Brand personality & voice

- Premium, modern AI SaaS with an academic, trustworthy feel.
- Friendly-but-scholarly tone; honest, specific error states (e.g., distinguish "backend offline" vs "blocked by CORS" vs "endpoint missing" rather than a generic failure).

## Visual design & UX direction

- Clean light theme; soft lavender/blue accents; rounded cards; subtle shadows; elegant typography.
- Responsive: sidebar nav on desktop, collapsible menu on mobile; green/red connection badge at the sidebar bottom.
- Loading skeletons, typing indicators, inline error bubbles; charts as simple bar visualizations (no extra chart libs).
- Existing pages/UI are considered stable — connection-layer changes must not redesign or remove pages.

## Decisions, constraints & rationale

- Backend health is determined **only** by `GET /health`; failures of optional endpoints (e.g., 404 on `/api/history`) must not mark the whole backend offline — they degrade gracefully (e.g., empty history).
- Added `probeReachable()` in `src/lib/api.ts` to distinguish "server not running" from "server running but CORS-blocked" (a CORS block looks identical to downtime from the browser).
- Store (`src/lib/store.ts`) tracks a `corsBlocked` flag; history refresh failures don't affect health status.
- API client contract: `GET /health`, `POST /api/documents/upload`, `POST /api/documents/search`, `POST /api/notes/generate`, `POST /api/quiz/generate`, `POST /api/review/accuracy`, `GET /api/history`, `POST /api/tutor/ask`. Always verify actual backend routes before calling; never invent endpoints.
- CORS must be enabled in the user's FastAPI backend for `http://localhost:5173` and `http://127.0.0.1:5173` (backend code lives outside this project; fix provided to user, not in repo).
- Optional backend API key is kept in client-side settings only, never committed to repo or memory.
- Notes: copy + download as Markdown; quiz: retry incorrect questions with explanations and page-source citations. Study preferences persist locally in Settings.

## Open questions & assumptions

- `/api/history` returned 404; frontend gracefully shows empty stats until the user adds a real route on the backend (fed from actual available data).
- Backend must implement `/api/tutor/ask` in addition to the originally listed endpoints.
- Assumed CORS was the root cause of the "offline" symptom (logs showed 200 while browser blocked); needs user confirmation after restart.
- Document-processing status polling cadence on the backend is assumed.
- No auth/user accounts yet; settings and history are local. Keep any future auth/token handling out of the repo and memory.