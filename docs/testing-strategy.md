# Testing Strategy

## Goal

SearchOps testing focuses on implemented behaviour: API contracts, database-backed job search, SEO rendering, event tracking, apply CTA assignment, observability signals, and one browser-level apply journey.

The project does not claim benchmark results or production reliability results until they are measured in a real environment.

## Current Test Layers

| Layer | Location | Tooling | What it covers |
|---|---|---|---|
| Backend unit/integration | `backend/src/**/*.test.ts` | Vitest, Supertest, Prisma | Validators, job service logic, API routes, events, analytics, experiments, metrics, latency simulation guards |
| Database integration | `backend/src/db/prisma.integration.test.ts` | Vitest, Prisma | Seeded data, relationships, unique slugs, nullable events, experiment assignment uniqueness |
| Frontend tests | `frontend/tests/job-pages.test.tsx` | Vitest, React Testing Library, jsdom | Listing/detail rendering, metadata, JSON-LD, sitemap, robots, CTA variants and apply click event |
| E2E tests | `frontend/e2e/job-apply.spec.ts` | Playwright | Browse `/jobs`, open a detail page, wait for variant A or B CTA, click it, and verify the demo status message |
| CI | `.github/workflows/ci.yml` | GitHub Actions | Clean checkout install, migrate, seed, lint, tests, builds, and Playwright E2E against PostgreSQL service |

## Backend Commands

```bash
docker compose up -d postgres
docker compose run --rm backend sh -lc "npx prisma generate && npx prisma migrate deploy && npx prisma db seed"
docker compose run --rm backend sh -lc "npm run lint"
docker compose run --rm backend sh -lc "npm test"
docker compose run --rm backend sh -lc "npm run build"
```

## Frontend Commands

```bash
docker compose run --rm frontend sh -lc "npm run lint"
docker compose run --rm frontend sh -lc "npm test"
docker compose run --rm frontend sh -lc "npm run build"
```

## Playwright E2E

The E2E test expects the full stack to be running and seeded.

```bash
docker compose up --build
```

In a Node 20 environment:

```bash
cd frontend
npm ci
npx playwright install chromium
PLAYWRIGHT_BASE_URL=http://localhost:3000 npm run test:e2e
```

The test intentionally accepts either apply CTA copy:

```txt
Apply now
Start your application
```

This keeps the browser test robust to deterministic A/B assignment.

## CI Structure

The GitHub Actions workflow runs on:

- `pull_request`
- `push` to `main`

It uses `postgres:15-alpine` as a service container and Node 20 for both apps.

CI steps:

1. Backend install
2. Backend Prisma generate
3. Backend Prisma migrate deploy
4. Backend seed
5. Backend lint
6. Backend tests
7. Backend build
8. Frontend install
9. Frontend lint
10. Frontend tests
11. Frontend build
12. Install Playwright Chromium
13. Start backend and frontend locally
14. Run Playwright E2E

## Test Data

The seed script inserts realistic Australian demo data:

- 6 companies
- 22 jobs
- locations across Melbourne, Sydney, Brisbane, and Remote Australia
- onsite, hybrid, and remote roles
- software engineering, data analytics, cloud/devops, cybersecurity, product, and design categories

Tests currently use the seeded PostgreSQL database. A separate isolated test database per test file is future work.

## Out of Scope

- Load testing
- Real latency benchmarks
- Code coverage gates
- Visual regression screenshots
- Cross-browser matrix beyond Chromium
- Production smoke tests against a deployed environment
