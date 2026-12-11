# Integration Handoff

## Services

- Frontend: workspace root (`.`); `npm run dev`; `npm run build`; `npm test`.
- Backend: project-owned FastAPI application in `backend/`; start from that directory with `uvicorn app.main:app --reload --port 8000`.
- Database: SQLite at `backend/resqnet.db` by default; SQLAlchemy creates missing tables at startup and Alembic manages schema revisions.
- Classification: local frontend + API + SQLite; no Azure services are provisioned.

## Frontend API Seam

- Swap point: `src/api/index.js` exports `liveClient` from `src/api/liveClient.js`; demo fixtures and preview-state controls are removed.
- `src/api/types.d.ts` is the frontend contract. The client stores the bearer token for the current browser session and sends it on protected calls.
- Build/dev commands: `npm run build`, `npm test`, `npm run dev` from workspace root. Vite serves on port 5174 and proxies `/api` to `http://localhost:8000`.

## API Contract To Map

The local FastAPI service implements the paths consumed by `src/api/types.d.ts`.

| Method | Path | Request |
|---|---|---|
| GET | `/api/health` | — |
| POST | `/api/v1/auth/login` | `{ email, password }` |
| POST | `/api/v1/auth/register` | `{ name, email, password }` |
| GET | `/api/v1/auth/me` | — |
| GET | `/api/v1/incidents` | Optional triage filters |
| POST | `/api/v1/incidents` | `{ category, description, location, contact }` |
| GET | `/api/v1/incidents/{incidentId}` | — |
| PATCH | `/api/v1/incidents/{incidentId}` | `{ priority?, status? }` (dispatcher/admin only; dispatch assignment is not auto-approved) |
| DELETE | `/api/v1/incidents/{incidentId}` | — (dispatcher/admin only) |
| GET | `/api/v1/ai/agents` | — |
| POST | `/api/v1/ai/agents/{agentId}/run` | `{ incidentId }` |
| POST | `/api/v1/ai/analyze` | Incident analysis input |
| GET | `/api/v1/resources` | — |
| PATCH | `/api/v1/resources/{unitId}` | `{ status?, incidentId? }` |
| GET | `/api/v1/routes/recommendations?incidentId={incidentId}` | — |
| GET | `/api/v1/analytics/summary?from={date}&to={date}` | — |

Registration and login return a bearer `access_token` plus a public user. Registration assigns the citizen role; triage and delete operations require a dispatcher or admin role. Logout clears the browser-session token; no server logout endpoint is needed for the signed-token flow.

## Data And Migrations

- Database: SQLite by default, configurable with `DATABASE_URL` in `backend/.env`.
- Migration tool/directory: Alembic, `backend/migrations/`; apply with `python -m alembic upgrade head` from `backend/`.
- The initial migration creates schema only. No seeds, demo rows, or mock API responses are used in production.

## Verification

- Backend tests: `python -m pytest` from `backend/`.
- Frontend tests/build: `npm test`, `npm run build` from the workspace root.
- Health: `GET /health` and `GET /api/health`; browser origin `http://localhost:5174` is allowed by CORS.

## Integration Results (2026-12-11)

- Backend app starts with the documented Uvicorn command; startup connects to SQLite and initializes missing ORM tables.
- Initial Alembic migration applied successfully; `alembic check` reports no schema drift. Database contains no initialized user or incident rows.
- Backend tests: 6 passed. Frontend tests: 5 passed. Production build passed (Vite reports the existing large-chunk advisory).
- Live smoke checks: `/health` and `/api/health` returned 200; protected routes returned expected 401 without auth; OpenAPI lists auth, incident CRUD, resources, AI, routes, and analytics.
- Vite `GET /api/health` proxied to FastAPI with 200; CORS preflight from `http://localhost:5174` returned 200 with the matching allow-origin header.
- Route assessments use current incident/resource/road-block data. No verified routing provider is configured, so ETAs remain unavailable and route review is explicitly manual.
- No seed or demo records were created. Project status is `Integrated`.