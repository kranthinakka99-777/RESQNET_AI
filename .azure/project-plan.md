# Project Plan

**Status**: Integrated
**Created**: 2026-12-11
**Mode**: NEW
**Execution Mode**: auto

## 1. Project Overview

RESQNET AI is an emergency-response coordination application with a React frontend, a project-owned FastAPI API, and SQLite persistence. It supports account registration/login, incident reporting and triage, resource and route assessment, operational analytics, and advisory AI analysis. Production screens use live API data; no demo records are seeded.

## 2. Technology

| Area | Technology |
|---|---|
| Frontend | React, Vite, Fluent UI v9, React Router |
| Frontend API | Fetch API, isolated in `src/api/liveClient.js` |
| Backend | Python 3.11+, FastAPI, Uvicorn |
| Persistence | SQLAlchemy, SQLite by default; PostgreSQL URL supported |
| Migrations | Alembic |
| Backend tests | pytest, FastAPI TestClient |
| Frontend tests | Vitest |

## 3. Services

No Azure services are required. The repository owns the FastAPI backend and local SQLite database. `DATABASE_URL` defaults to `sqlite:///./resqnet.db` when running from `backend/`. CORS allows `http://localhost:5174` and `http://127.0.0.1:5174`.

## 4. API And Data

The frontend calls the local API through Vite's `/api` proxy to `http://localhost:8000`. Authentication returns a bearer token; newly registered accounts receive the `citizen` role. Incident triage and deletion require `dispatcher` or `admin` privileges. Passwords are hashed; public user responses do not include password hashes.

AI analysis runs the existing classification, duplicate, priority, resource, route, and situation-reporting workflow. Rule-based analysis works without an API key; Gemini is optional. Analysis is advisory and does not dispatch units or change incident priority automatically. There is no verified routing provider, so route assessments use live incident/resource/road-block data and omit ETA.

The database migration creates schema only. No seed data, demo rows, or hardcoded mock API responses are used in production.

## 5. Design System

The existing UI design is preserved: Fluent UI v9 components, a data-dense emergency coordination console, compact operational tables, clear severity signals, and responsive citizen reporting.

**Typography**: IBM Plex Sans, Segoe UI Variable, system-ui, sans-serif.

| Token | Hex | Usage |
|---|---|---|
| `primary` | `#20C4D8` | Active navigation and primary actions |
| `accent` | `#67E8F9` | Route signals, highlights, selected controls |
| `surface` | `#0B1220` | Main workspace |
| `text` | `#E8F1FA` | Operational details |
| `muted` | `#91A4BA` | Supporting labels |
| `border` | `#25364B` | Table and panel divisions |

| Page | Route | Purpose |
|---|---|---|
| RESQNET Home | `/` | Response workspace and task entry points |
| Citizen Portal | `/citizen` | Submit an incident report |
| Command Dashboard | `/command` | Current incident and route overview |
| Incident Management | `/incidents` | Triage and track incidents |
| AI Intelligence Center | `/intelligence` | Run and review AI assessments |
| Resource Management | `/resources` | Review field-unit status |
| Route Intelligence | `/routes` | Review cautious, data-derived route assessments |
| Analytics | `/analytics` | Inspect database-backed period measures |
| Sign In / Create Account | `/login`, `/register` | Authenticate users |

## 6. Project Structure

```text
backend/
  app/main.py
  app/routers/
  app/models/
  app/schemas/
  app/agents/
  migrations/
  tests/
src/
  api/
  app/
  components/
  pages/
  styles/
```

## 7. Implemented Routes

| Method | Path | Purpose |
|---|---|---|
| GET | `/health`, `/api/health` | Health and database connectivity |
| POST | `/api/v1/auth/register` | Register a citizen account |
| POST | `/api/v1/auth/login` | Authenticate and issue bearer token |
| GET | `/api/v1/auth/me` | Read current user |
| GET, POST | `/api/v1/incidents` | List visible incidents and submit reports |
| GET, PATCH, DELETE | `/api/v1/incidents/{incident_id}` | Read, triage, and delete an incident |
| GET, PATCH | `/api/v1/resources`, `/api/v1/resources/{unit_id}` | Read/update persisted resource status |
| GET | `/api/v1/ai/agents` | Read agent capability and assessment state |
| POST | `/api/v1/ai/agents/{agent_id}/run` | Run an agent for a stored incident |
| POST | `/api/v1/ai/analyze` | Analyze supplied incident details |
| GET | `/api/v1/routes/recommendations` | Return live-data route assessments without fabricated ETA |
| GET | `/api/v1/analytics/summary` | Return date-filtered database measures |

## 8. Verification

- Backend tests: 6 passed with temporary SQLite databases.
- Frontend tests: 5 passed.
- Frontend production build: passed; Vite reports a large-chunk advisory.
- Alembic initial schema migration applied; `alembic check` reports no schema drift.
- Uvicorn started with the documented command. `/health` and `/api/health` returned 200; protected paths returned the expected 401 without a token.
- Vite `/api/health` proxy returned 200. CORS preflight from `http://localhost:5174` returned 200 with the matching allow-origin header.
- The initialized SQLite database contains no users or incidents.

## 9. Run Locally (PowerShell)

Backend terminal:

```powershell
Set-Location D:\od_007\backend
.\.venv\Scripts\Activate.ps1
alembic upgrade head
uvicorn app.main:app --reload --port 8000
```

Frontend terminal:

```powershell
Set-Location D:\od_007
npm run dev -- --host 0.0.0.0
```

The frontend serves on `http://localhost:5174`; API docs are at `http://localhost:8000/docs`. Run backend tests with `python -m pytest` from `backend/`, and frontend tests/build with `npm test` and `npm run build` from the workspace root.
