# SearchOps Engineering Case Study

**Project:** SearchOps Job Platform  
**Repository:** https://github.com/CandyCheng-git/Searchops-Job-Platform  
**Type:** Portfolio engineering project  
**Focus:** SEO-aware job pages, backend APIs, conversion tracking, A/B testing, observability, automated testing, and Docker-based local verification  
**Status:** Portfolio MVP complete; production deployment not implemented

---

## 1. Executive Summary

SearchOps is a portfolio-grade job listing platform built to demonstrate more than basic CRUD development. The project focuses on the engineering concerns behind public job marketplaces: crawlable job detail pages, reliable search/filter APIs, structured job data, conversion event tracking, lightweight experimentation, operational signals, and automated verification.

The platform uses a **Next.js frontend**, **Express + TypeScript backend**, **PostgreSQL database**, **Prisma ORM**, **Docker Compose**, **GitHub Actions CI**, **Vitest/Supertest**, and **Playwright E2E testing**.

The main goal was not to build a large job board. The goal was to show that a public job platform needs coordinated backend data modelling, API contracts, server-rendered frontend pages, SEO metadata, structured data, testing, and observability.

The final result is a local Docker-based demo where a user can browse job listings, open SEO-ready job detail pages, receive an assigned apply CTA variant, click the CTA, record events, inspect analytics, view backend metrics, and verify behaviour through automated tests.

---

## 2. Project Goal

The project was designed to answer one practical engineering question:

> How can a small job listing platform demonstrate the core engineering patterns behind search visibility, user conversion measurement, and platform reliability?

The project intentionally targets these capabilities:

- SEO-ready public job listing and job detail pages
- Backend APIs for job search, filtering, and detail retrieval
- PostgreSQL-backed data model for companies, jobs, events, and experiment assignments
- JobPosting JSON-LD structured data for job detail pages
- Canonical URLs, Open Graph metadata, sitemap, and robots.txt
- Event tracking for job views, apply clicks, search activity, and filter usage
- Lightweight A/B testing for apply CTA wording
- Analytics summary endpoint for apply click-through behaviour
- Structured request logging and Prometheus-style metrics
- Simulated local search-latency incident workflow
- Automated backend, frontend, and browser-level verification

The project deliberately avoids features that would distract from the engineering focus, including authentication, resume parsing, AI recommendations, payment workflows, and a full admin dashboard.

---

## 3. Problem Context

Job platforms depend heavily on search visibility and user conversion. A job detail page must be discoverable by search engines, understandable to crawlers, fast enough for users, and measurable after a user lands on the page.

A weak implementation may still show job cards in the browser, but fail in the areas that matter for a real marketplace:

- Search engines may not receive meaningful HTML on first response.
- Job detail URLs may not be descriptive or crawlable.
- Metadata may be generic or missing.
- Structured data may be absent or fabricated.
- Search/filter APIs may not have stable contracts.
- Apply clicks may not be measurable.
- Backend health and latency may not be observable.
- Tests may only check simple rendering rather than business-critical behaviour.

SearchOps addresses these concerns in a focused local demo rather than trying to become a full production marketplace.

---

## 4. Architecture Overview

SearchOps uses a monorepo structure with separate frontend, backend, documentation, and verification assets.

```text
Searchops-Job-Platform/
├── backend/
├── frontend/
├── docs/
├── scripts/
├── docker-compose.yml
└── README.md
```

### Runtime Components

| Component | Responsibility |
|---|---|
| Next.js frontend | Server-rendered job listing/detail pages, metadata, sitemap, robots, and apply CTA UI |
| Express TypeScript API | REST endpoints, validation, request IDs, logs, metrics, Swagger/OpenAPI documentation |
| Prisma | Type-safe database access and migrations |
| PostgreSQL 15 | Companies, jobs, events, and experiment assignments |
| Docker Compose | Local full-stack orchestration |
| GitHub Actions | Clean checkout verification with PostgreSQL service container |
| Playwright | Browser-level job browsing and apply CTA journey |

### Main Data Flow

1. A browser or crawler visits `/jobs` or `/jobs/[slug]`.
2. The Next.js frontend fetches job data from the Express backend.
3. The Express API validates query parameters and reads data through Prisma.
4. Prisma queries PostgreSQL for companies, jobs, events, or experiment assignments.
5. Next.js renders crawlable HTML and SEO metadata.
6. Client-side apply CTA logic requests a stable experiment assignment.
7. Job view and apply click events are recorded through the backend.
8. Metrics and logs provide local operational visibility.

---

## 5. Key Architecture Decisions

### 5.1 Next.js Instead of a Pure SPA

The frontend uses Next.js because the project is SEO-focused. A pure client-rendered SPA can show job content after JavaScript loads, but public job pages need meaningful HTML, metadata, canonical URLs, and structured data in the server-rendered response.

Next.js supports:

- App Router pages for `/jobs` and `/jobs/[slug]`
- dynamic metadata generation
- server-rendered job detail HTML
- sitemap and robots route handlers
- canonical and Open Graph metadata generation

This makes the frontend suitable for demonstrating crawlability and indexation patterns.

### 5.2 Separate Express Backend

The backend is separated from the frontend to make API boundaries explicit. This design shows how a frontend consumes a stable backend contract rather than hiding all logic inside the frontend framework.

The backend is responsible for:

- job listing and detail APIs
- query validation
- database access
- event ingestion
- analytics aggregation
- experiment assignment
- metrics and structured logs
- Swagger/OpenAPI documentation

This separation makes the project easier to explain in interviews because each layer has a clear role.

### 5.3 PostgreSQL and Prisma

PostgreSQL is used because the project needs relational structures: companies have jobs, jobs have events, and anonymous users have experiment assignments. Prisma provides type-safe access, migrations, and a repeatable seed workflow.

The database foundation supports realistic product behaviour without overbuilding the system.

### 5.4 Docker Compose as the Primary Demo Path

The project currently uses Docker Compose as the supported demo path. This avoids dependency drift across machines and gives a repeatable way to run the frontend, backend, database, migrations, seed data, smoke checks, and E2E tests.

This project is not deployed to production yet. That is a deliberate limitation, not something hidden.

---

## 6. Backend and API Design

The backend exposes infrastructure endpoints and product API endpoints.

### Implemented Endpoints

```text
GET  /health
GET  /metrics
GET  /api/jobs
GET  /api/jobs/:slug
POST /api/events
GET  /api/analytics/summary
POST /api/experiments/apply-cta-assignment
GET  /api-docs
```

### Job Search and Detail API

`GET /api/jobs` supports job discovery using query parameters such as keyword, location, work mode, category, employment type, company, salary range, page, limit, and sorting.

`GET /api/jobs/:slug` returns one job detail record using a slug-based identifier. This supports readable public URLs such as:

```text
/jobs/backend-software-engineer-melbourne-seek
```

The API design keeps job listing and job detail concerns separate while allowing the frontend to build SEO-ready pages from backend data.

### Validation and Error Handling

The backend validates query parameters before applying search logic. This prevents invalid values from reaching business logic or Prisma queries. Standardised response helpers and typed errors keep successful responses and error responses predictable.

### Swagger/OpenAPI

The project includes an OpenAPI contract in `docs/openapi.yaml` and serves Swagger UI locally at:

```text
http://localhost:5000/api-docs
```

This gives reviewers and recruiters a quick way to inspect the API without reading the source code first.

---

## 7. Data Model

The data model is intentionally small but designed around the product behaviours the project needs to demonstrate.

### Core Entities

| Entity | Purpose |
|---|---|
| Company | Hiring organisation shown on job listings and detail pages |
| Job | Public job posting with title, slug, location, work mode, employment type, salary, dates, and company relation |
| Event | Product analytics event such as job view, apply click, search performed, or filter used |
| ExperimentAssignment | Stable anonymous user assignment for the apply CTA experiment |

### Seed Data

The seed data includes realistic Australian demo records:

- 6 companies
- 22 jobs
- locations across Melbourne, Sydney, Brisbane, and Remote Australia
- onsite, hybrid, and remote work modes
- multiple categories including software engineering, data analytics, cloud/devops, cybersecurity, product, and design

The seed data exists so the project can demonstrate real search/filter behaviour instead of relying on empty mock screens.

---

## 8. SEO Engineering

SEO is the strongest product-engineering theme in SearchOps.

The project is not just rendering a list of jobs. It shows how backend data, server-rendered frontend pages, metadata, structured data, and URL design work together.

### Implemented SEO Features

- Server-rendered `/jobs` listing page
- Server-rendered `/jobs/[slug]` job detail pages
- Slug-based public job URLs
- Dynamic page titles
- Dynamic meta descriptions
- Canonical URLs
- Open Graph metadata
- JobPosting JSON-LD structured data
- `sitemap.xml`
- `robots.txt`

### JobPosting JSON-LD

Each job detail page embeds `JobPosting` JSON-LD using fields returned from the backend, including:

- job title
- description
- date posted
- valid-through date where available
- employment type
- hiring organisation name
- organisation website where available
- location
- salary range where available

The implementation avoids fabricating fields that are not present in the backend response. That matters because structured data should reflect real page content and real source data.

### Why This Matters

For a job marketplace, SEO is not cosmetic. A job detail page must be discoverable, readable by crawlers, and clearly associated with the correct job, company, location, and salary data.

SearchOps demonstrates the chain:

```text
Backend API → server-rendered page → metadata → structured data → crawlability → indexation readiness
```

That chain is the real engineering story behind the project.

---

## 9. Product Analytics and A/B Testing

SearchOps includes lightweight event tracking and A/B testing to show product thinking beyond CRUD.

### Event Tracking

The backend records events for:

- `JOB_VIEW`
- `APPLY_CLICK`
- `SEARCH_PERFORMED`
- `FILTER_USED`

The frontend records a job view after the apply CTA assignment is known, and records an apply click when the user clicks the CTA.

### Analytics Summary

`GET /api/analytics/summary` returns metrics such as:

- total job views
- total apply clicks
- apply click-through rate
- top searched keywords
- most viewed jobs
- conversion by CTA variant

This keeps the analytics layer small but meaningful.

### Apply CTA Experiment

The project includes one deterministic A/B test:

| Field | Value |
|---|---|
| Experiment key | `apply_cta_copy` |
| Variant A | `Apply now` |
| Variant B | `Start your application` |
| Primary metric | Apply click-through rate |

The browser creates or reuses an anonymous local storage ID. The backend assigns a stable variant based on that ID and persists the assignment. The same anonymous user receives the same CTA across visits.

The assignment does not depend on `Math.random()`, which makes the behaviour stable and testable.

### Limitations of the Experiment

This is not a production experimentation platform. It does not include:

- statistical significance testing
- confidence intervals
- sample-size planning
- bot filtering
- identity resolution across devices
- rollout controls
- kill switches
- dashboards
- lifecycle management

The goal is to demonstrate the engineering shape of experimentation, not to claim statistically valid product results.

---

## 10. Observability and Incident Simulation

SearchOps includes local-friendly observability features in the backend.

### Implemented Observability Signals

- Pino JSON structured logs
- request IDs via `x-request-id`
- request completion logs
- request duration logging
- slow request warning logs
- 5xx error logs
- `GET /health`
- Prometheus-style `GET /metrics`
- request count metric
- error count metric
- request duration histogram-style metric
- local-only search latency simulation metric

The `/metrics` endpoint is intentionally separate from `/api` because it is an infrastructure endpoint, not a product API.

### Local Incident Simulation

The project includes a controlled local search-latency simulation for `GET /api/jobs`.

The simulation only runs when:

- `ENABLE_INCIDENT_SIMULATION=true`
- `NODE_ENV` is not `production`
- the request includes `simulateSlowSearch=true` or `x-searchops-simulate-latency-ms`

The delay is capped at 3000ms. When triggered, the backend logs the simulated delay, increments a simulation counter, and records the slower request duration.

### Why This Is Useful

The incident simulation gives the project a concrete operational story:

- how latency can be detected
- how request IDs help investigation
- how metrics expose degraded behaviour
- how local reproduction steps are documented
- how mitigation can be verified

The project does not pretend to have production alerting, tracing, Grafana dashboards, or log aggregation. Those are listed as future production work.

---

## 11. Testing and Verification

Testing is a major part of the project because the repo is meant to prove engineering maturity, not just visual output.

### Test Layers

| Layer | Tooling | Coverage |
|---|---|---|
| Backend unit/integration | Vitest, Supertest, Prisma | validators, services, API routes, events, analytics, experiments, metrics, latency simulation guards |
| Database integration | Vitest, Prisma | seeded data, relations, unique slugs, nullable events, experiment assignment uniqueness |
| Frontend tests | Vitest, React Testing Library, jsdom | listing/detail rendering, metadata, JSON-LD, sitemap, robots, CTA variants, apply click event |
| E2E tests | Playwright | browse jobs, open detail page, wait for CTA variant, click apply, verify status message |
| CI | GitHub Actions | clean checkout install, migrate, seed, lint, test, build, E2E |

### Key Verification Commands

Backend:

```bash
docker compose up -d postgres
docker compose run --rm backend sh -lc "npx prisma generate && npx prisma migrate deploy && npx prisma db seed"
docker compose run --rm backend sh -lc "npm run lint && npm test && npm run build"
```

Frontend:

```bash
docker compose run --rm frontend sh -lc "npm run lint && npm test && npm run build"
```

E2E:

```bash
docker compose up -d postgres
docker compose run --rm backend sh -lc "npx prisma generate && npx prisma migrate deploy && npx prisma db seed"
docker compose up -d backend frontend
docker compose build frontend-e2e
docker compose run --rm frontend-e2e
```

### Smoke Check Evidence

The repo includes a curl-based API smoke check output under `docs/screenshots/API-check.txt`. It verifies key endpoints including health, job listing, job detail, experiment assignment, event tracking, and analytics summary.

### Screenshot Evidence

The repo includes real screenshot or command-output evidence for:

- `/jobs` listing page
- job detail page
- apply CTA click result
- `/metrics` endpoint
- Swagger UI
- Playwright E2E passing
- curl API smoke check
- GitHub Actions passing CI

This matters because a portfolio repo should not only claim features; it should show evidence that the features were run.

---

## 12. CI/CD Scope

GitHub Actions is configured to run on pull requests and pushes to `main`.

The CI workflow uses a PostgreSQL service container and performs:

- backend dependency install
- Prisma generate
- migration deploy
- database seed
- backend lint
- backend tests
- backend build
- frontend dependency install
- frontend lint
- frontend tests
- frontend build
- Playwright browser E2E flow

The project does not yet include deployment automation. That is intentionally listed as future work.

---

## 13. What This Project Demonstrates

SearchOps demonstrates the following engineering capabilities:

### Backend Engineering

- REST API design
- query validation
- service/repository separation
- typed database access with Prisma
- PostgreSQL schema and seed workflow
- event ingestion and analytics aggregation

### Frontend Engineering

- Next.js App Router
- server-rendered public pages
- SEO metadata generation
- structured data rendering
- client-side apply CTA behaviour
- frontend tests around SEO-critical output

### Product Engineering

- conversion event tracking
- apply click-through calculation
- stable anonymous A/B assignment
- analytics summary endpoint
- scope control around experiment limitations

### Platform Engineering

- Docker Compose local environment
- GitHub Actions CI
- health and metrics endpoints
- structured request logging
- local incident simulation
- documented operational runbook

### Documentation Discipline

- architecture documentation
- API contract
- data model notes
- SEO strategy
- testing strategy
- observability notes
- incident response runbook
- experiment plan
- screenshot/evidence checklist

---

## 14. Limitations

The project is intentionally not a production marketplace.

Current limitations:

- no production deployment yet
- no authentication or authorization
- no admin dashboard or content management workflow
- no real job application submission flow
- no full-text search index or relevance ranking
- no production monitoring stack, alerting, tracing, or log aggregation
- no managed secrets or production environment configuration
- no analytics warehouse or long-term event pipeline
- no statistical analysis for the A/B test
- no load testing or benchmark claims
- no cross-browser E2E matrix beyond the current browser test scope

These limitations are important because overstating this project would weaken credibility. The project is strong as a focused engineering demo, not as a complete SaaS product.

---

## 15. Production Roadmap

If this project moved beyond portfolio MVP, the next production steps would be:

1. Deploy frontend, backend, and PostgreSQL to a real hosting environment.
2. Add proper secrets management and environment-specific configuration.
3. Add deployment-safe migration handling.
4. Add authentication and admin workflows for managing jobs and companies.
5. Add real application submission or outbound apply tracking.
6. Add managed logs, metrics scraping, dashboards, alerts, and tracing.
7. Add full-text search and relevance ranking.
8. Add rate limiting, stricter CORS policy, and security headers.
9. Add event deduplication and analytics pipeline design.
10. Add experiment configuration, rollout controls, and statistical analysis.
11. Add backup/restore and disaster recovery runbooks.
12. Add production smoke tests after deployment.

---

## 16. Key Trade-Offs

### Scope vs Feature Count

The project avoids extra features such as login, AI recommendations, resume parsing, and payments. Adding them would make the project larger but less focused.

The stronger decision was to keep the project centred on:

```text
SEO pages + job APIs + analytics + A/B testing + observability + automated verification
```

### Local Demo vs Live Deployment

A live deployment would improve recruiter accessibility. However, the current Docker Compose path gives a repeatable full-stack demo with database, seed data, frontend, backend, metrics, Swagger, smoke checks, and E2E tests.

The current repo is honest about not being deployed. That is better than pretending a local-only project is production-ready.

### Lightweight Metrics vs Full Monitoring Stack

The project includes logs and `/metrics`, but not Prometheus, Grafana, tracing, or alerting. That is appropriate for version 1. The project demonstrates observability fundamentals without overbuilding infrastructure.

### Deterministic A/B Assignment vs Real Experiment Platform

The experiment uses stable anonymous assignment and basic conversion tracking. It proves the engineering pattern but does not claim statistical rigour.

---

## 17. Interview Explanation

A concise interview explanation would be:

> SearchOps is a portfolio project where I built an SEO-aware job listing platform to demonstrate backend API design, server-rendered job pages, structured data, conversion tracking, A/B testing, observability, and automated testing. The backend is Express and TypeScript with PostgreSQL and Prisma. The frontend is Next.js so job pages can render meaningful HTML, metadata, canonical URLs, and JobPosting JSON-LD. I also added event tracking for job views and apply clicks, a deterministic apply CTA experiment, analytics summary, structured logs, a Prometheus-style metrics endpoint, a local latency simulation runbook, and CI with backend, frontend, and Playwright E2E checks.

A more technical explanation would be:

> The main engineering decision was to connect API design, SSR, metadata, structured data, and crawlable URLs. The backend exposes stable job listing and slug-based detail APIs. Next.js consumes those APIs server-side to render public job pages with dynamic metadata and JSON-LD. The frontend records product events after a stable CTA experiment assignment, and the backend aggregates those events into analytics. Observability is handled through Pino logs, request IDs, request duration metrics, `/health`, `/metrics`, and a controlled search-latency simulation. The repo includes automated tests and evidence screenshots so the implementation can be reviewed rather than only described.

---

## 18. Final Assessment

SearchOps is successful as a focused portfolio engineering project because it proves a connected set of practical skills:

- TypeScript backend development
- API contract design
- PostgreSQL/Prisma data modelling
- Next.js SEO rendering
- JobPosting structured data
- conversion event tracking
- deterministic A/B assignment
- analytics aggregation
- structured logging and metrics
- incident-response thinking
- Docker-based local verification
- GitHub Actions CI
- Playwright E2E testing
- recruiter-readable technical documentation

The project should not be expanded randomly. The next valuable improvement is not another feature; it is either deployment or a sharper public presentation through README, screenshots, and this case study.

The project is strongest when positioned as:

> An SEO-aware, cloud-ready job platform demo showing how public job pages, backend APIs, structured data, conversion tracking, observability, and automated testing work together.

