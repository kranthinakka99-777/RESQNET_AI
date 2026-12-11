# RESQNET AI

RESQNET AI is an emergency-response coordination application with a React/Vite frontend and FastAPI backend. The backend uses SQLite by default, SQLAlchemy for persistence, Alembic for schema migrations, and the existing rules-based AI workflow with optional Gemini analysis.

## Run

```powershell
# Terminal 1: API
Set-Location D:\od_007\backend
.\.venv\Scripts\Activate.ps1
alembic upgrade head
uvicorn app.main:app --reload --port 8000

# Terminal 2: frontend
Set-Location D:\od_007
npm run dev -- --host 0.0.0.0
```

The frontend is served at `http://localhost:5174`; `/api` calls are proxied to `http://localhost:8000`. The backend serves the OpenAPI specification at `/docs`, the health checks at `/health` and `/api/health`, and API routes under `/api/v1`.

## Deploying to Vercel

The Vercel Python entrypoint serves both FastAPI and the built Vite frontend on one origin, so the browser uses same-origin `/api/...` requests. Vercel runs the build from `pyproject.toml` and reads production Python dependencies from the root `requirements.txt`.

`vercel.json` explicitly selects Vercel's **FastAPI** framework preset (overriding the Vite auto-detection). Keep the Vercel **Root Directory** at the repository root and let the Python preset use the build script in `pyproject.toml`. The `backend/vercel_app.py` entrypoint mounts the Vite `dist/` output after the build.

Configure these Vercel environment variables before deploying:

- `DATABASE_URL`: a persistent PostgreSQL connection string. Vercel serverless SQLite is rejected because its filesystem is not durable.
- `JWT_SECRET_KEY`: a private random value of at least 32 characters; never use the local development default.
- `APP_ENV=production`

No `VITE_API_BASE_URL` is needed for the cohosted deployment. If the API is hosted separately, set it to the API origin only and configure backend CORS for the Vercel site origin. Redeploy after changing environment variables.

## Setup

```powershell
Set-Location D:\od_007\backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
Copy-Item .env.example .env
alembic upgrade head
```

Set a private `JWT_SECRET_KEY` in `backend/.env` before exposing the API beyond local development. Gemini analysis is optional; when disabled or unconfigured, the built-in rules workflow is used. It never writes dispatch decisions automatically. No demo records are created; the SQLite database starts empty.

## Tests

```powershell
# Backend tests
Set-Location D:\od_007\backend
.\.venv\Scripts\Activate.ps1
python -m pytest

# Frontend tests and production build
Set-Location D:\od_007
npm test
npm run build
```

## Routes

`/`, `/citizen`, `/command`, `/incidents`, `/intelligence`, `/resources`, `/routes`, and `/analytics`. Login and account creation are available at `/login` and `/register` (`/create-account` remains an alias).

Theme mode (light, dark, or system) is persisted locally.