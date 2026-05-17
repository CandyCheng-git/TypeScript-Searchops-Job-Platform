# Incident Response Runbook

## Incident Title

Simulated search latency caused by an intentionally enabled local delay flag.

## Scope

This Phase 6 runbook is a local incident simulation. It does not describe a real production outage, real alerting, distributed tracing, log aggregation, Grafana, or a Prometheus server.

Phase 7 adds CI, OpenAPI/Swagger documentation, and Playwright E2E coverage, but
it does not change the incident simulation mechanism or claim production
incident-response readiness.

The implemented incident mechanism is an intentionally gated delay on `GET /api/jobs`.

The simulation only works when:

- `ENABLE_INCIDENT_SIMULATION=true`
- `NODE_ENV` is not `production`
- the individual request includes `simulateSlowSearch=true` or `x-searchops-simulate-latency-ms`

## Reproduction Steps

Start PostgreSQL:

```bash
docker compose up -d postgres
```

Build the backend image with current dependencies:

```bash
docker compose build backend
```

Apply migrations and seed the local database:

```bash
docker compose run --rm backend sh -lc "npx prisma migrate deploy && npx prisma db seed"
```

Start the backend with the local incident simulation enabled:

```bash
docker compose run --rm --service-ports -e NODE_ENV=development -e ENABLE_INCIDENT_SIMULATION=true backend sh -lc "npm run dev"
```

In another terminal, confirm the service is healthy:

```bash
curl http://localhost:5000/health
```

Capture baseline metrics:

```bash
curl http://localhost:5000/metrics
```

Trigger the simulated incident with the query parameter:

```bash
curl "http://localhost:5000/api/jobs?q=backend&limit=3&simulateSlowSearch=true"
```

Trigger the simulated incident with an explicit delay header:

```bash
curl -H "x-searchops-simulate-latency-ms: 1200" "http://localhost:5000/api/jobs?q=backend&limit=3"
```

Verify the cap by requesting a delay above the maximum:

```bash
curl -H "x-searchops-simulate-latency-ms: 9999" "http://localhost:5000/api/jobs?q=backend&limit=3"
```

The final request is capped at `3000ms`.

## Detection Method

Use `/metrics` to confirm the simulation was triggered:

```bash
curl http://localhost:5000/metrics
```

Expected metric signals include:

```txt
search_latency_simulation_total{route="/api/jobs"} 1
http_requests_total{method="GET",route="/api/jobs",statusCode="200"} 1
http_request_duration_ms_count{method="GET",route="/api/jobs",statusCode="200"} 1
```

Use backend logs to confirm the simulated delay:

```bash
docker compose logs backend
```

On PowerShell, filter logs with:

```powershell
docker compose logs backend | Select-String "search latency simulation triggered"
docker compose logs backend | Select-String "slow request completed"
```

Expected log signals:

- `search latency simulation triggered` with `requestId`, `route`, and `delayMs`
- `slow request completed` with `requestId`, `method`, `route`, `statusCode`, and `durationMs`

## Root Cause

The delay was intentionally enabled for local testing:

- backend was started with `ENABLE_INCIDENT_SIMULATION=true`
- backend was not running with `NODE_ENV=production`
- a request to `GET /api/jobs` included the simulation query parameter or latency header

No database index is dropped or recreated by this Phase 6 simulation.

## Fix / Mitigation

Stop sending the per-request trigger:

```bash
curl "http://localhost:5000/api/jobs?q=backend&limit=3"
```

Or restart the backend without the simulation flag:

```bash
docker compose run --rm --service-ports -e NODE_ENV=development -e ENABLE_INCIDENT_SIMULATION=false backend sh -lc "npm run dev"
```

Running with `NODE_ENV=production` also prevents the simulation from applying:

```bash
docker compose run --rm --service-ports -e NODE_ENV=production -e ENABLE_INCIDENT_SIMULATION=true backend sh -lc "npm start"
```

The mitigation works because the middleware only delays exact `GET /api/jobs` requests when the local flag is enabled, the environment is not production, and the request explicitly asks for a delay.

## Prevention

Phase 6 includes these safeguards:

- simulation is disabled by default
- simulation is ignored in production
- delay is per request, not global
- delay is capped at `3000ms`
- simulation only targets `GET /api/jobs`
- every trigger increments `search_latency_simulation_total`
- every trigger emits a structured JSON log

Operational prevention for a real production system would require future work such as alerting, dashboards, log aggregation, and production monitoring.

## Follow-Up Test

After mitigation, send a normal search request:

```bash
curl "http://localhost:5000/api/jobs?q=backend&limit=3"
```

Check metrics again:

```bash
curl http://localhost:5000/metrics
```

Expected result:

- `http_requests_total` continues to increase for `route="/api/jobs"`
- no new `search_latency_simulation_total` increment occurs for normal requests
- new normal requests should not produce `search latency simulation triggered` logs

## Future Real-World Variant

A missing database index could be a realistic future search-latency incident, but it is not the implemented Phase 6 reproduction mechanism. Only document or drill that scenario after the actual query path uses such an index and the schema/migrations implement it.

## Related Documentation

- [Observability](observability.md)
- [API Contract](api-contract.md)
- [Testing Strategy](testing-strategy.md)
