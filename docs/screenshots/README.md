# Screenshot Evidence Checklist

This directory is reserved for real screenshots captured from the running app after Phase 7 verification.

Do not add generated placeholders or staged/fake result images. Add binary image files only when they are real screenshots from a local run, CI run, or deployed environment.

## Manual Capture Checklist

| Evidence | Suggested file name | Status |
|---|---|---|
| `/jobs` listing page | `jobs-listing.png` | Not captured |
| `/jobs/[slug]` job detail page | `job-detail.png` | Not captured |
| Apply CTA status after click | `apply-cta-clicked.png` | Not captured |
| Swagger UI at `/api-docs` or `docs/openapi.yaml` | `api-docs.png` | Not captured |
| `/metrics` endpoint output | `metrics-endpoint.png` | Not captured |
| GitHub Actions passing CI | `github-actions-ci.png` | Not captured |
| Playwright E2E passing | `playwright-e2e.png` | Not captured |
| Optional Postman or curl API checks | `postman-or-curl-checks.png` | Optional |

## Notes

- Local app URL: `http://localhost:3000/jobs`
- Local API URL: `http://localhost:5000`
- Local Swagger UI: `http://localhost:5000/api-docs`
- Local OpenAPI YAML: `http://localhost:5000/api-docs/openapi.yaml`
