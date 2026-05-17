# Experimentation & A/B Testing Plan

## Phase 5 Experiment

SearchOps includes one lightweight local A/B test for apply CTA copy on the job detail page.

| Field | Value |
|---|---|
| `experimentKey` | `apply_cta_copy` |
| Variant A | `Apply now` |
| Variant B | `Start your application` |
| Primary metric | Apply click-through rate |

## Hypothesis

Changing the apply CTA from a short direct phrase to a more action-oriented phrase may increase the share of job viewers who click the apply CTA.

## Assignment

The browser creates or reuses an anonymous user id in local storage. The frontend sends that id to:

```http
POST /api/experiments/apply-cta-assignment
```

The backend checks `ExperimentAssignment` for the anonymous user and `apply_cta_copy`. If an assignment already exists, it returns the persisted variant. If none exists, it uses a stable hash of `anonymousUserId` to choose variant `A` or `B`, persists the assignment, and returns the CTA text.

Assignment does not use `Math.random()`, so the same anonymous user receives the same variant across visits.

## Tracking

The frontend records:

- `JOB_VIEW` after the apply CTA assignment is known, including `jobId` and `variant`
- `APPLY_CLICK` when the CTA is clicked, including `jobId` and `variant`

Events are sent to:

```http
POST /api/events
```

Phase 7 adds a Playwright E2E test for the browser path from `/jobs` to a job
detail page and through an apply CTA click. The test accepts either variant copy
so it does not depend on a specific A/B assignment.

## Analysis

The lightweight analytics endpoint:

```http
GET /api/analytics/summary
```

returns total job views, total apply clicks, overall apply CTR, top searched keywords, most viewed jobs, and conversion by variant.

Variant conversion is calculated as:

```txt
clickThroughRate = APPLY_CLICK events / JOB_VIEW events
```

When a denominator is zero, CTR returns `0`.

## Limitations

This is a lightweight local demo, not a statistically rigorous production experimentation system. It does not include authentication, bot filtering, cross-device identity, sample-size planning, confidence intervals, p-values, holdouts, traffic allocation controls, dashboarding, or experiment lifecycle management.

## Production Additions

A real production system would add:

- server-side identity and consent-aware tracking
- event deduplication and bot/internal traffic filtering
- experiment configuration, rollout controls, and kill switches
- metric definitions with guardrails and secondary metrics
- statistical analysis with confidence intervals and power calculations
- dashboards, alerting, and data quality checks
