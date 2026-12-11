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

## Deploying the frontend to Vercel

Vercel serves the Vite frontend; it does not automatically run the `backend/` FastAPI application. Deploy FastAPI separately with a persistent database, then add `VITE_API_BASE_URL` in the Vercel project settings as the backend origin only, such as `https://your-api.example.com` (no trailing slash and no `/api` suffix). Redeploy the frontend after changing this build-time variable. Configure the backend's `CORS_ORIGINS` to include the exact Vercel site origin, for example `https://your-project.vercel.app`.

Do not set the production API URL to `localhost`; visitors' browsers would send requests to their own computers. SQLite is suitable for local development; use persistent managed storage for a hosted backend.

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