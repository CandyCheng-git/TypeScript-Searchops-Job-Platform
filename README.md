# SearchOps Job Platform

SearchOps is a portfolio-grade job platform demo for SEO-ready public job pages, job search APIs, conversion tracking, A/B testing, observability, and automated verification.

## Why This Exists

Job marketplaces need crawlable job detail pages, reliable search/filter APIs, measurable apply funnels, and basic operational signals. This project demonstrates those concerns end to end with a TypeScript backend, a Next.js frontend, PostgreSQL data, Docker Compose, CI, and Playwright E2E coverage.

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
| Runtime | Node 20 (`node:20-alpine` in both Dockerfiles, Node 20 in CI) |
| Backend | Express `^4.18.2`, TypeScript `^5.1.3`, Pino `^10.3.1` |
| Database | PostgreSQL `15-alpine`, Prisma / `@prisma/client` `^6.19.3` |
| Frontend | Next.js `16.2.6`, React `18.3.1`, TypeScript `5.6.3` |
| Tests | Vitest backend `^0.34.4`, Vitest frontend `1.6.1`, Supertest `^6.3.3`, Playwright `^1.60.0` |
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

Start the full stack first:

```bash
docker compose up --build
```

Then run Playwright from a Node 20 environment:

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

## Screenshots

No screenshots are committed yet.

Evidence checklist: `docs/screenshots/README.md`

| Screenshot | Status |
|---|---|
| `/jobs` listing page | Not captured |
| `/jobs/[slug]` detail page | Not captured |
| Apply CTA after click | Not captured |
| Swagger UI or OpenAPI file | Not captured |
| `/metrics` endpoint | Not captured |
| GitHub Actions passing CI | Not captured |
| Playwright E2E passing | Not captured |

## Optional API Collection

Postman collection: `docs/postman/SearchOps.postman_collection.json`

Postman is optional and is not part of CI.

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

## Limitations

- No production deployment yet
- No authentication, authorization, admin dashboard, or content management UI
- No real application submission flow; apply click shows a demo status message
- No full-text search index or relevance ranking
- No production monitoring stack, alerting, tracing, log aggregation, or dashboards
- A/B testing is deterministic and local-friendly, not a full experimentation platform
- No fake screenshots, benchmark results, deployment URLs, or CI results are included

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
