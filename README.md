# SearchOps Job Platform

A cloud-native TypeScript project demonstrating how public job pages can be built for search visibility, conversion tracking, testability, and platform reliability.

## Project Status

- Phase 1 complete: backend bootstrap with Docker local environment and `GET /health`.
- Phase 2 complete: Prisma schema, persisted migrations, seed data, and direct database integration tests.
- Phase 3 complete: public job listing, search/filtering, sorting, pagination, and job detail APIs under `/api`.
- Phase 4 complete: Next.js App Router frontend with crawlable public job listing/detail pages, SEO metadata, JobPosting JSON-LD, `sitemap.xml`, and `robots.txt`.
- Phase 5 complete: event tracking, analytics summary, and lightweight anonymous A/B assignment for apply CTA copy.
- Phase 6 complete: backend Pino JSON logs, request duration logging, Prometheus-style `/metrics`, and a controlled local-only search latency simulation.

Phase 6 does not include Grafana, a Prometheus server, OpenTelemetry tracing, CloudWatch, alerting, log aggregation, production dashboards, authentication, rate limiting, deployment tooling, or a full-text search index.

## Tech Stack

- Backend: Node.js, Express, TypeScript
- Frontend: Next.js App Router, React, TypeScript
- Database: PostgreSQL, Prisma
- Testing: Vitest, React Testing Library, Supertest
- Local workflow: Docker Compose only

## Local Development

Docker is the supported local workflow. Do not run npm or Prisma commands on the host machine for normal project setup.

Start PostgreSQL:

```bash
docker compose up -d postgres
```

Build the backend and frontend images:

```bash
docker compose build backend frontend
```

Format and generate Prisma inside Docker:

```bash
docker compose run --rm backend sh -lc "npx prisma format"
docker compose run --rm backend sh -lc "npx prisma generate"
```

Apply existing persisted migrations:

```bash
docker compose run --rm backend sh -lc "npx prisma migrate deploy"
```

Seed the development database:

```bash
docker compose run --rm backend sh -lc "npx prisma db seed"
```

Run backend tests and build:

```bash
docker compose run --rm backend sh -lc "npm test"
docker compose run --rm backend sh -lc "npm run build"
docker compose run --rm backend sh -lc "npm run lint"
```

Run frontend tests, build, and lint:

```bash
docker compose run --rm frontend sh -lc "npm test"
docker compose run --rm frontend sh -lc "npm run build"
docker compose run --rm frontend sh -lc "npm run lint"
```

Start the full stack:

```bash
docker compose up --build
```

The API runs on `http://localhost:5000`.
The frontend runs on `http://localhost:3000`.

## Frontend Configuration

The frontend reads these environment variables:

| Variable | Default | Purpose |
|---|---|---|
| `BACKEND_API_URL` | `http://localhost:5000` | Backend origin used for server-side API fetches |
| `FRONTEND_SITE_URL` | `http://localhost:3000` | Absolute site origin used for canonical URLs, Open Graph URLs, sitemap URLs, and robots.txt |

Inside Docker Compose, the frontend uses `BACKEND_API_URL=http://backend:5000` and exposes port `3000`.

## Frontend Pages

Current public frontend routes:

```txt
GET /jobs
GET /jobs/[slug]
GET /sitemap.xml
GET /robots.txt
```

The frontend uses the existing backend API only:

```txt
GET /api/jobs
GET /api/jobs/:slug
POST /api/events
POST /api/experiments/apply-cta-assignment
```

There is no `/api/jobs/search` endpoint.

## Migration Persistence

Migrations are committed under `backend/prisma/migrations`.

If a fresh repo state has no migration yet, create the first migration through Docker with a bind mount so generated files are persisted to the host:

```bash
docker compose run --rm -v "$PWD/backend/prisma:/app/prisma" backend sh -lc "npx prisma migrate dev --name init_job_platform_schema --skip-seed"
```

Do not create migrations only inside a disposable container.

## Database Seed Data

The Phase 2 seed script is `backend/prisma/seed.ts`. It resets dependent records in a safe order and inserts realistic Australian demo data:

- 6 companies
- 22 jobs
- locations across Melbourne, Sydney, Brisbane, and Remote Australia
- onsite, hybrid, and remote roles
- software engineering, data analytics, cloud/devops, cybersecurity, product, and design categories
- full-time, contract, internship, and part-time employment types
- realistic AUD salary ranges

## Tests

Run the test suite through Docker:

```bash
docker compose run --rm backend sh -lc "npm test"
```

The current test suite includes:

- existing `GET /health` tests
- Phase 2 Prisma integration tests that use the Docker PostgreSQL database directly
- Phase 3 unit tests for job query validation, pagination, sorting, and Prisma filter construction
- Phase 3 Supertest API integration tests for `GET /api/jobs` and `GET /api/jobs/:slug`
- Phase 4 frontend tests for listing rendering, detail rendering, JobPosting JSON-LD, canonical metadata, sitemap output, and robots.txt output
- Phase 5 tests for event recording, analytics calculations, deterministic assignment, and apply CTA tracking
- Phase 6 tests for `/metrics`, HTTP metrics, error metrics, and local-only search latency simulation guards

The project does not introduce a separate test database yet. These are local development integration tests against the Docker Compose PostgreSQL service.

## API Endpoints

Current infrastructure endpoint:

```http
GET /health
GET /metrics
```

Current response shape:

```json
{
  "data": {
    "status": "ok"
  },
  "meta": {
    "timestamp": "2026-05-11T00:00:00.000Z",
    "requestId": "req_abc123"
  }
}
```

Metrics response shape:

```txt
http_requests_total{method="GET",route="/health",statusCode="200"} 1
http_request_duration_ms_count{method="GET",route="/health",statusCode="200"} 1
search_latency_simulation_total{route="/api/jobs"} 1
```

`GET /metrics` returns Prometheus-style text and does not use the product API JSON envelope.

Current product API endpoints are mounted under `/api`:

```http
GET /api/jobs
GET /api/jobs/:slug
POST /api/events
GET /api/analytics/summary
POST /api/experiments/apply-cta-assignment
```

Future planned product APIs:

- none currently

Tracing, alerting, dashboards, log aggregation, authentication, rate limiting, and production experimentation remain out of scope.

## Phase 3 Job API Examples

Start the API after migrating and seeding the database:

```bash
docker compose up backend
```

List jobs:

```bash
curl "http://localhost:5000/api/jobs"
```

Search jobs:

```bash
curl "http://localhost:5000/api/jobs?q=backend"
```

Filter jobs by location and work mode:

```bash
curl "http://localhost:5000/api/jobs?location=Melbourne&workMode=HYBRID"
```

Filter jobs by company and salary range:

```bash
curl "http://localhost:5000/api/jobs?company=seek&salaryMin=120000"
```

Get a job by SEO-friendly slug:

```bash
curl "http://localhost:5000/api/jobs/backend-software-engineer-melbourne-seek"
```

## Phase 4 Frontend Examples

After migrating and seeding the database, start the full stack:

```bash
docker compose up --build
```

Smoke-test URLs:

```bash
curl http://localhost:5000/health
curl "http://localhost:5000/api/jobs?limit=3"
curl http://localhost:3000/jobs
curl http://localhost:3000/jobs/backend-software-engineer-melbourne-seek
curl http://localhost:3000/sitemap.xml
curl http://localhost:3000/robots.txt
```

SEO checks for a rendered job detail page:

```bash
html=$(curl -s http://localhost:3000/jobs/backend-software-engineer-melbourne-seek)
echo "$html" | grep -i "Backend Software Engineer"
echo "$html" | grep -i "application/ld+json"
echo "$html" | grep -i "canonical"
echo "$html" | grep -i "og:title"
echo "$html" | grep -i "JobPosting"
echo "$html" | grep -i "AUD"
```

## Phase 5 Event, Analytics, and Experiment Examples

Record a job view event:

```bash
curl -X POST http://localhost:5000/api/events \
  -H "Content-Type: application/json" \
  -d '{"eventType":"JOB_VIEW","jobId":"JOB_ID","variant":"A"}'
```

Get an anonymous apply CTA assignment:

```bash
curl -X POST http://localhost:5000/api/experiments/apply-cta-assignment \
  -H "Content-Type: application/json" \
  -d '{"anonymousUserId":"anon_demo_user"}'
```

View the lightweight analytics summary:

```bash
curl http://localhost:5000/api/analytics/summary
```

## Phase 6 Observability and Incident Simulation Examples

Check health and metrics:

```bash
curl http://localhost:5000/health
curl http://localhost:5000/metrics
```

The metrics endpoint returns Prometheus-style text, including:

```txt
http_requests_total
http_errors_total
http_request_duration_ms
search_latency_simulation_total
```

Run the backend locally with the controlled incident simulation enabled:

```bash
docker compose up -d postgres
docker compose build backend
docker compose run --rm backend sh -lc "npx prisma migrate deploy && npx prisma db seed"
docker compose run --rm --service-ports -e NODE_ENV=development -e ENABLE_INCIDENT_SIMULATION=true backend sh -lc "npm run dev"
```

In another terminal, trigger a simulated slow `GET /api/jobs` request:

```bash
curl "http://localhost:5000/api/jobs?q=backend&limit=3&simulateSlowSearch=true"
curl -H "x-searchops-simulate-latency-ms: 1200" "http://localhost:5000/api/jobs?q=backend&limit=3"
```

The delay is local-only, ignored in production, and capped at `3000ms`.

Expected observable signals:

- JSON log: `search latency simulation triggered` with `requestId`, `route`, and `delayMs`
- JSON request log: `slow request completed` with `durationMs`
- metric: `search_latency_simulation_total{route="/api/jobs"}`
- metric: increased `http_request_duration_ms` for `route="/api/jobs"`

## Useful Docker Commands

```bash
docker compose up -d postgres
docker compose up backend
docker compose up frontend
docker compose up --build
docker compose logs -f backend
docker compose logs -f frontend
docker compose logs -f postgres
docker compose down
docker compose down -v
```

`docker compose down -v` removes the PostgreSQL volume and clears local database state.

## Documentation

- [Product Brief](docs/product-brief.md)
- [Architecture](docs/architecture.md)
- [API Contract](docs/api-contract.md)
- [Data Model](docs/data-model.md)
- [Testing Strategy](docs/testing-strategy.md)
- [SEO Strategy](docs/seo-strategy.md)
- [Observability](docs/observability.md)
- [Incident Response](docs/incident-response.md)
- [Experimentation](docs/experiment-plan.md)

## License

See [LICENSE](LICENSE).
