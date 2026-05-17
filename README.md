# SearchOps Job Platform

SearchOps is a portfolio-grade job platform demo for SEO-ready public job pages, job search APIs, conversion tracking, A/B testing, observability, and automated verification.

## Why This Exists

Job marketplaces need crawlable job detail pages, reliable search/filter APIs, measurable apply funnels, and basic operational signals. This project demonstrates those concerns end to end with a TypeScript backend, a Next.js frontend, PostgreSQL data, Docker Compose, CI, Swagger/OpenAPI documentation, and Playwright E2E coverage.

Live demo: not deployed yet. Local Docker Compose is the supported demo path for now.

## Architecture

```mermaid
flowchart LR
  browser[Browser or crawler] --> frontend[Next.js App Router frontend<br/>localhost:3000]
  frontend --> api[Express TypeScript API<br/>localhost:5000]
  api --> db[(PostgreSQL 15)]
  api --> logs[Pino JSON logs]
  api --> metrics[/GET /metrics/]
  api --> docs[/GET /api-docs/]
  ci[GitHub Actions CI] --> api
  ci --> frontend
  ci --> e2e[Playwright E2E]
```

## Tech Stack

| Area | Version / tool |
|---|---|
| Runtime | Node 20 (`node:20-alpine` in backend/frontend Dockerfiles, Node 20 in CI) |
| Backend | Express `^4.18.2`, TypeScript `^5.1.3`, Pino `^10.3.1` |
| Database | PostgreSQL `15-alpine`, Prisma / `@prisma/client` `^6.19.3` |
| Frontend | Next.js `16.2.6`, React `18.3.1`, TypeScript `5.6.3` |
| Tests | Vitest backend `^0.34.4`, Vitest frontend `1.6.1`, Supertest `^6.3.3`, Playwright `^1.60.0` |
| E2E runtime | `mcr.microsoft.com/playwright:v1.60.0-noble` via `frontend-e2e` service |
| Docs | OpenAPI `3.0.3`, Swagger UI via `/api-docs` |
| Local orchestration | Docker Compose |

## Implemented Features

Backend APIs:

- `GET /health`
- `GET /metrics`
- `GET /api/jobs` with search, filters, sorting, and pagination
- `GET /api/jobs/:slug`
- `POST /api/events`
- `GET /api/analytics/summary`
- `POST /api/experiments/apply-cta-assignment`

SEO:

- Server-rendered `/jobs` listing and `/jobs/[slug]` detail pages
- JobPosting JSON-LD
- Canonical and Open Graph metadata
- `sitemap.xml` and `robots.txt`

Analytics and A/B testing:

- Job view, apply click, search, and filter event recording
- Stable anonymous apply CTA assignment
- Variant A: `Apply now`
- Variant B: `Start your application`
- Lightweight analytics summary and variant conversion calculation

Observability:

- Pino JSON request logs with request IDs and duration
- Prometheus-style `/metrics`
- HTTP request/error/duration metrics
- Local-only search latency simulation guarded by environment flags

Testing:

- Backend unit and integration tests
- Frontend rendering/SEO tests
- Playwright E2E journey from job listing to detail to apply CTA click
- GitHub Actions CI with PostgreSQL service container

## Local Demo Setup

Docker Compose is the supported local app demo path.

```bash
docker compose down -v
docker compose up -d postgres
docker compose build backend frontend
docker compose run --rm backend sh -lc "npx prisma generate && npx prisma migrate deploy && npx prisma db seed"
docker compose up --build
```

Open:

- Frontend: `http://localhost:3000/jobs`
- API health: `http://localhost:5000/health`
- Metrics: `http://localhost:5000/metrics`
- Swagger UI: `http://localhost:5000/api-docs`

## Local Test Commands

```bash
docker compose up -d postgres
docker compose run --rm backend sh -lc "npx prisma generate && npx prisma migrate deploy && npx prisma db seed"
docker compose run --rm backend sh -lc "npm run lint && npm test && npm run build"
docker compose run --rm frontend sh -lc "npm run lint && npm test && npm run build"
```

## E2E Test Commands

Recommended Docker E2E workflow:

```bash
docker compose up -d postgres
docker compose run --rm backend sh -lc "npx prisma generate && npx prisma migrate deploy && npx prisma db seed"
docker compose up -d backend frontend
docker compose build frontend-e2e
docker compose run --rm frontend-e2e
```

Or run the E2E script explicitly inside the Playwright container:

```bash
docker compose run --rm frontend-e2e sh -lc "npm run test:e2e"
```

Do not run Playwright E2E inside the normal Alpine `frontend` service. The dedicated `frontend-e2e` service uses Microsoft’s Playwright image with the required browser runtime.

Optional host-machine workflow, when Node 20 and Playwright dependencies are available locally:

```bash
cd frontend
npm ci
npx playwright install chromium
PLAYWRIGHT_BASE_URL=http://localhost:3000 npm run test:e2e
```

PowerShell equivalent for the final command:

```powershell
$env:PLAYWRIGHT_BASE_URL="http://localhost:3000"; npm run test:e2e
```

## API Smoke Check

A local curl smoke-check log is included as evidence:

- `docs/screenshots/API-check.txt`

It verifies:

- `GET /health`
- `GET /api/jobs?limit=3`
- `GET /api/jobs?q=backend&limit=3`
- `GET /api/jobs/backend-software-engineer-melbourne-seek`
- `POST /api/experiments/apply-cta-assignment`
- `POST /api/events` for `JOB_VIEW`
- `POST /api/events` for `APPLY_CLICK`
- `GET /api/analytics/summary`

The captured run ends with:

```txt
===== API SMOKE CHECK PASSED =====
```

Recommended command if re-running locally:

```bash
./scripts/api-smoke-check.sh
```

If the script is not present, the same checks can be reproduced with curl against `http://localhost:5000`.

## CI

GitHub Actions workflow: `.github/workflows/ci.yml`

It runs on pull requests and pushes to `main` with a clean PostgreSQL service container. The job performs:

```txt
backend npm ci
backend prisma generate
backend prisma migrate deploy
backend prisma db seed
backend lint
backend tests
backend build
frontend npm ci
frontend lint
frontend tests
frontend build
Playwright E2E
```

No passing CI result is claimed here until GitHub Actions has actually run on the repository.

## Swagger / OpenAPI

Source contract: `docs/openapi.yaml`

When the backend is running:

- Swagger UI: `http://localhost:5000/api-docs`
- Raw YAML through backend: `http://localhost:5000/api-docs/openapi.yaml`

`/api-docs` is developer documentation only, not a product API endpoint.

## Screenshots and Evidence

Screenshot and verification evidence is stored under `docs/screenshots/`.

| Evidence | File | Status |
|---|---|---|
| `/jobs` listing page | `docs/screenshots/jobs-listing-page.png` | Captured |
| `/jobs/[slug]` detail page | `docs/screenshots/jobs-[slug]-detail-page.png` | Captured |
| Apply CTA status after click | `docs/screenshots/apply-cta-clicked.png` | Captured |
| `/metrics` endpoint output | `docs/screenshots/metrics-endpoint.png` | Captured |
| Swagger UI overview | `docs/screenshots/Swagger-UI-1.png` | Captured |
| Swagger UI schema/detail view | `docs/screenshots/Swagger-UI-2.png` | Captured |
| Playwright E2E passing | `docs/screenshots/playwright-e2e-passed.png` | Captured |
| curl API smoke check output | `docs/screenshots/API-check.txt` | Captured |
| GitHub Actions passing CI | `docs/screenshots/github-actions-ci-passed.png` | Not captured yet |

Evidence checklist: `docs/screenshots/README.md`

Only real screenshots or real command outputs from a local run, CI run, or deployed environment should be committed. Generated placeholders, fake CI results, and fake deployment screenshots are intentionally excluded.

## Optional API Collection

Postman collection: `docs/postman/SearchOps.postman_collection.json`

Postman is optional and is not part of CI. The committed curl smoke-check output is the current API verification evidence.

## Environment Variables

Backend:

- `PORT` default `5000`
- `DATABASE_URL` PostgreSQL connection string
- `NODE_ENV`
- `LOG_LEVEL`
- `SLOW_REQUEST_THRESHOLD_MS`
- `ENABLE_INCIDENT_SIMULATION`

Frontend:

- `BACKEND_API_URL` default `http://localhost:5000`
- `FRONTEND_SITE_URL` default `http://localhost:3000`
- `NEXT_TELEMETRY_DISABLED`

E2E:

- `PLAYWRIGHT_BASE_URL` default `http://localhost:3000`, or `http://frontend:3000` inside Docker Compose

## Limitations

- No production deployment yet
- No authentication, authorization, admin dashboard, or content management UI
- No real application submission flow; apply click shows a demo status message
- No full-text search index or relevance ranking
- No production monitoring stack, alerting, tracing, log aggregation, or dashboards
- A/B testing is deterministic and local-friendly, not a full experimentation platform
- GitHub Actions passing screenshot is not included until a real PR/run passes on GitHub
- No fake benchmark results, deployment URLs, or CI results are included

## Production Roadmap

- Deploy frontend, backend, and PostgreSQL to a real hosting target
- Add secret management and production environment variables
- Run migrations through a controlled deployment job
- Add rate limiting, CORS policy, authentication, and admin workflows
- Add managed logs, metrics scraping, dashboards, alerts, and tracing
- Add search indexing and relevance ranking
- Add analytics warehouse/event pipeline and experiment analysis
- Add backup/restore, disaster recovery, and operational runbooks

## Key Docs

- [Architecture](docs/architecture.md)
- [API Contract](docs/api-contract.md)
- [OpenAPI](docs/openapi.yaml)
- [Testing Strategy](docs/testing-strategy.md)
- [SEO Strategy](docs/seo-strategy.md)
- [Observability](docs/observability.md)
- [Incident Response](docs/incident-response.md)
- [Experiment Plan](docs/experiment-plan.md)
- [Screenshot Checklist](docs/screenshots/README.md)
