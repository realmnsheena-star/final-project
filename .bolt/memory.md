# Project memory

## Product intent & audience

- STUDYMATE AI — real full-stack AI academic learning platform for students; frontend built on Vite + React + TypeScript + Tailwind + lucide-react.
- Frontend connects to an external Python FastAPI backend; no mocked AI responses, fake uploads, or fake results — all data flows from the live API.
- Backend URL is configurable via `VITE_API_URL` (currently `http://localhost:8000` in the local setup).

## Brand personality & voice

- Premium, modern AI SaaS with an academic, trustworthy feel.
- Friendly-but-scholarly tone; clear, honest error messaging (e.g., explicit "backend offline" states with retry rather than pretending success).

## Visual design & UX direction

- Clean light theme; soft lavender/blue accents; rounded cards; subtle shadows; elegant typography.
- Responsive layout: sidebar navigation on desktop, collapsible menu on mobile.
- Loading skeletons, typing indicators, and inline error bubbles for feedback.
- Reusable UI components shared across pages; charts rendered as simple bar visualizations (no extra chart libs).

## Decisions, constraints & rationale

- Centralized API client covers the agreed contract: `GET /health`, `POST /api/documents/upload`, `POST /api/documents/search`, `POST /api/notes/generate`, `POST /api/quiz/generate`, `POST /api/review/accuracy`, `GET /api/history`, plus an added `POST /api/tutor/ask` for the AI Tutor chat.
- Optional API key can be set for the backend; it is kept in client-side settings, never in the repo/memory.
- Notes support copy + download as Markdown; quiz supports retry of incorrect questions with explanations and page-source citations.
- Study preferences persist locally in Settings.
- Build passes typecheck; fixed `unknown`-typed error guards by using explicit null checks.

## Open questions & assumptions

- Backend must implement `/api/tutor/ask` in addition to the originally listed endpoints.
- Exact document-processing status polling cadence on the backend is assumed.
- Auth/user accounts are not yet part of the frontend; settings and history are local for now.