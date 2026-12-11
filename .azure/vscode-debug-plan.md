# Azure Debug Plan

> This plan is the source of truth for generating the
> VS Code debug setup in this workspace.
>
> **Status:** Approved
> **Execution Mode:** Auto
> **Created:** 2026-12-11T14:04:47+05:30
> **Last Updated:** 2026-12-11T14:04:47+05:30

---

## Prerequisites

| Tool / Extension | Category | Service(s) | Installed | Version |
|------------------|----------|------------|-----------|---------|
| Node.js | Runtime | frontend | ✅ | 26.7.0 |
| npm | Package manager | frontend | ✅ | 11.19.0 |
| Google Chrome | Browser | frontend | ✅ | 158.0.8127.38 |

---

## Debug Configurations

Each checked row produces a VS Code debug configuration in `.vscode/launch.json`.

| Generate | Debug Config Name | Service Label | Service Root | Project Type | Runtime | Version | Azure Dependencies |
|----------|--------------------|---------------|--------------|--------------|---------|---------|---------------------|
| [x] | RESQNET Frontend (Vite) | RESQNET Frontend | `.` | frontend-spa | node-js | 26.7.0 | — |

<details>
<summary>Project Type Descriptions</summary>

| Project Type | Description |
|-------------|-------------|
| frontend-spa | Single-page React application served by the Vite development server. |

</details>

> The Vite `/api` proxy targets the separately operated FastAPI service at `http://localhost:8000` by default. The API is not a service root in this workspace and must be started independently; `VITE_API_BASE_URL` can target another FastAPI origin.

---

## Orchestrator

| Orchestrator | Container Runtime | Compose Command | Description |
|-------------|-------------------|-----------------|-------------|
| Not required | — | — | No Azure dependencies or local emulator containers are used by this frontend. |

---

## Emulators

| Dependent Service | Emulator | Purpose |
|-------------------|----------|---------|
| — | None | No Azure service dependencies were detected in the project manifests or source. |

---

## Architecture Diagram

The Vite frontend runs locally and forwards API traffic to the external FastAPI service; no emulator or project-owned backend is required.

```mermaid
graph LR
    WEB["RESQNET Frontend<br/>Vite"] -->|"HTTP /api"| API["External FastAPI<br/>localhost:8000"]
```

---

## API Test Collections

These are external FastAPI contract paths, not endpoints hosted by this frontend. Run the collection only after the external service is available at the configured API origin. The integration plan does not define authentication routes, so none are invented here.

| Generate | Service | Description |
|----------|---------|-------------|
| [x] | External FastAPI API | <details><summary>HTTP Endpoints (9)</summary><br>GET /api/health<br>GET /api/v1/incidents<br>POST /api/v1/incidents<br>PATCH /api/v1/incidents/{incidentId}<br>GET /api/v1/resources<br>PATCH /api/v1/resources/{unitId}<br>GET /api/v1/routes/recommendations<br>GET /api/v1/intelligence/briefings<br>GET /api/v1/analytics/summary<br><br></details> |

---

## Convenience Scripts

No additional scripts are needed: `npm run dev`, `npm run build`, and `npm test` already exist in `package.json`. No emulator lifecycle or migration commands will be generated.

| Generate | Script | Registered In | Description |
|----------|--------|---------------|-------------|
| [ ] | — | — | No additional convenience scripts required. |