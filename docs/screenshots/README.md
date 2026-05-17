# Screenshot and Evidence Checklist

This directory contains real screenshots and command-output evidence captured from the running SearchOps app after Phase 7 verification.

Do not add generated placeholders, staged/fake result images, fake CI screenshots, or fake deployment screenshots. Add binary image files only when they are real screenshots from a local run, CI run, or deployed environment. Add text logs only when they are real command outputs from repeatable verification commands.

## Captured Evidence

| Evidence | File | Source | Status |
|---|---|---|---|
| `/jobs` listing page | `jobs-listing-page.png` | Local frontend at `http://localhost:3000/jobs` | Captured |
| `/jobs/[slug]` job detail page | `jobs-[slug]-detail-page.png` | Local frontend job detail page | Captured |
| Apply CTA status after click | `apply-cta-clicked.png` | Local frontend job detail page after clicking the assigned apply CTA | Captured |
| `/metrics` endpoint output | `metrics-endpoint.png` | Local backend at `http://localhost:5000/metrics` | Captured |
| Swagger UI overview | `Swagger-UI-1.png` | Local Swagger UI at `http://localhost:5000/api-docs` | Captured |
| Swagger UI schema/detail view | `Swagger-UI-2.png` | Local Swagger UI at `http://localhost:5000/api-docs` | Captured |
| Playwright E2E passing | `playwright-e2e-passed.png` | Local Docker `frontend-e2e` run | Captured |
| curl API smoke check output | `API-check.txt` | Local curl/API smoke-check run | Captured |

## Pending Evidence

| Evidence | Suggested file name | Status |
|---|---|---|
| GitHub Actions passing CI | `github-actions-ci-passed.png` | Not captured yet |

## API Smoke Check Evidence

`API-check.txt` is a real local command-output log from `scripts/api-smoke-check.sh`.

It verifies:

- `GET /health`
- `GET /api/jobs?limit=3`
- `GET /api/jobs?q=backend&limit=3`
- `GET /api/jobs/backend-software-engineer-melbourne-seek`
- `POST /api/experiments/apply-cta-assignment`
- `POST /api/events` for `JOB_VIEW`
- `POST /api/events` for `APPLY_CLICK`
- `GET /api/analytics/summary`

Expected final line:

```txt
===== API SMOKE CHECK PASSED =====
```

## Manual Capture Notes

Recommended local app URLs:

- Frontend listing page: `http://localhost:3000/jobs`
- Example job detail page: `http://localhost:3000/jobs/backend-software-engineer-melbourne-seek`
- Local API health: `http://localhost:5000/health`
- Local metrics: `http://localhost:5000/metrics`
- Local Swagger UI: `http://localhost:5000/api-docs`
- Local OpenAPI YAML: `http://localhost:5000/api-docs/openapi.yaml`

Recommended command before capturing app screenshots:

```bash
docker compose up -d postgres
docker compose run --rm backend sh -lc "npx prisma generate && npx prisma migrate deploy && npx prisma db seed"
docker compose up -d backend frontend
```

Recommended Playwright E2E command for the passing screenshot:

```bash
docker compose run --rm frontend-e2e
```

Expected evidence in the terminal screenshot:

```txt
Running 1 test using 1 worker
✓ job seeker can browse jobs, open a detail page, and click the assigned apply CTA
1 passed
```

Recommended API smoke-check command for regenerating `API-check.txt`:

```bash
./scripts/api-smoke-check.sh | tee docs/screenshots/API-check.txt
```

For GitHub Actions evidence, use the real PR checks area or the Actions run page after CI has passed on GitHub. Do not use a local terminal screenshot as a substitute for GitHub Actions CI.
