# Architecture Overview

## System Diagram

```mermaid
flowchart TD
  user[Browser / crawler] --> next[Next.js App Router frontend]
  next --> express[Express TypeScript API]
  express --> prisma[Prisma Client]
  prisma --> postgres[(PostgreSQL 15)]
  express --> health[GET /health]
  express --> metrics[GET /metrics]
  express --> swagger[GET /api-docs]
  express --> logs[Pino JSON logs]
  ci[GitHub Actions] --> backendChecks[Backend lint / test / build]
  ci --> frontendChecks[Frontend lint / test / build]
  ci --> e2e[Playwright E2E]
  e2e --> next
```

## Runtime Components

| Component | Responsibility |
|---|---|
| Next.js frontend | Server-rendered job listing/detail pages, metadata, sitemap, robots, client-side apply CTA experiment UI |
| Express API | REST endpoints, validation, request IDs, logs, metrics, Swagger UI |
| Prisma | Type-safe database access and migrations |
| PostgreSQL | Companies, jobs, events, and experiment assignments |
| GitHub Actions | Clean checkout verification with PostgreSQL service container |
| Playwright | Browser-level listing to detail to apply CTA journey |

## Data Flow: Job Listing

1. User or crawler visits `/jobs`.
2. Next.js fetches `GET /api/jobs?limit=100` from the backend.
3. Express validates query parameters.
4. Prisma reads matching jobs and company data from PostgreSQL.
5. Next.js renders crawlable HTML for the listing.

## Data Flow: Job Detail and Apply CTA

1. User or crawler visits `/jobs/[slug]`.
2. Next.js fetches `GET /api/jobs/:slug`.
3. The page renders metadata, Open Graph tags, and JobPosting JSON-LD.
4. The client component creates or reuses an anonymous local storage ID.
5. The browser calls `POST /api/experiments/apply-cta-assignment`.
6. The backend returns stable variant `A` or `B`.
7. The frontend records `JOB_VIEW` and later `APPLY_CLICK` through `POST /api/events`.

## Observability Flow

1. Request middleware assigns or reuses `x-request-id`.
2. Completion middleware logs method, path, route label, status code, and duration.
3. Metrics middleware records request count, error count, and duration histograms.
4. `GET /metrics` exposes Prometheus-style text.
5. Local-only search latency simulation can be enabled for incident-response practice.

## API Documentation Flow

1. `docs/openapi.yaml` is the checked-in OpenAPI contract.
2. The backend serves Swagger UI at `/api-docs`.
3. The backend serves raw YAML at `/api-docs/openapi.yaml`.
4. `/api-docs` is developer documentation, not a product API endpoint.

## Deployment Model

Current deployment status:

- Local app demo: Docker Compose
- CI: GitHub Actions on pull requests and pushes to `main`
- Production deployment: not implemented

Suggested future deployment:

- Frontend on a Next.js-capable host
- Backend on a Node.js container platform
- Managed PostgreSQL
- Secrets for `DATABASE_URL`, frontend/backend origins, and runtime configuration
- Migration deploy step before application rollout

## Key Constraints

- Public demo data only
- No authentication or admin UI
- No production alerting, tracing, log aggregation, or dashboards
- No full-text search index or relevance ranking yet
- No real application workflow beyond the demo apply click status
