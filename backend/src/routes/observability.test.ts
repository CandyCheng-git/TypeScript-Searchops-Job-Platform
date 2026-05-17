import express, { Express, NextFunction, Request, Response } from 'express';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { createApp } from '../app.js';
import { resetMetrics, renderMetrics } from '../metrics.js';
import {
  createSimulatedLatencyMiddleware,
  defaultSearchLatencyDelayMs,
  maxSearchLatencyDelayMs,
} from '../middleware/simulatedLatency.js';

const originalNodeEnv = process.env.NODE_ENV;
const originalEnableIncidentSimulation =
  process.env.ENABLE_INCIDENT_SIMULATION;

function restoreEnv(): void {
  if (originalNodeEnv === undefined) {
    delete process.env.NODE_ENV;
  } else {
    process.env.NODE_ENV = originalNodeEnv;
  }

  if (originalEnableIncidentSimulation === undefined) {
    delete process.env.ENABLE_INCIDENT_SIMULATION;
  } else {
    process.env.ENABLE_INCIDENT_SIMULATION = originalEnableIncidentSimulation;
  }
}

function createLatencyTestApp(
  sleep: (delayMs: number) => Promise<void>,
): Express {
  const app = express();

  app.use((req: Request, _res: Response, next: NextFunction) => {
    req.requestId = 'req_test_observability';
    next();
  });
  app.use('/api/jobs', createSimulatedLatencyMiddleware({ sleep }));
  app.get('/api/jobs', (_req: Request, res: Response) => {
    res.status(200).json({ ok: true });
  });

  return app;
}

beforeEach(() => {
  resetMetrics();
  vi.restoreAllMocks();
  process.env.NODE_ENV = 'test';
  delete process.env.ENABLE_INCIDENT_SIMULATION;
});

afterEach(() => {
  resetMetrics();
  vi.restoreAllMocks();
  restoreEnv();
});

describe('GET /metrics', () => {
  it('returns Prometheus-compatible text', async () => {
    const app = createApp();
    const res = await request(app).get('/metrics').expect(200);

    expect(res.headers['content-type']).toContain('text/plain');
    expect(res.text).toContain('# TYPE http_requests_total counter');
    expect(res.text.trim().startsWith('{')).toBe(false);
  });

  it('contains request count and duration metrics after a request', async () => {
    const app = createApp();

    await request(app).get('/health').expect(200);

    const res = await request(app).get('/metrics').expect(200);

    expect(res.text).toContain(
      'http_requests_total{method="GET",route="/health",statusCode="200"} 1',
    );
    expect(res.text).toContain(
      'http_request_duration_ms_count{method="GET",route="/health",statusCode="200"} 1',
    );
    expect(res.text).toContain(
      'http_request_duration_ms_bucket{method="GET",route="/health",statusCode="200",le="+Inf"} 1',
    );
  });

  it('increments error metrics for 404 responses', async () => {
    const app = createApp();

    await request(app).get('/missing-observability-route').expect(404);

    const res = await request(app).get('/metrics').expect(200);

    expect(res.text).toContain(
      'http_errors_total{method="GET",route="/missing-observability-route",statusCode="404"} 1',
    );
  });
});

describe('search latency simulation', () => {
  it('is ignored when ENABLE_INCIDENT_SIMULATION is not enabled', async () => {
    process.env.NODE_ENV = 'development';
    delete process.env.ENABLE_INCIDENT_SIMULATION;
    const sleep = vi.fn((_delayMs: number) => Promise.resolve());
    const app = createLatencyTestApp(sleep);

    await request(app)
      .get('/api/jobs?simulateSlowSearch=true')
      .set('x-searchops-simulate-latency-ms', '25')
      .expect(200);

    expect(sleep).not.toHaveBeenCalled();
    expect(renderMetrics()).not.toContain(
      'search_latency_simulation_total{route="/api/jobs"}',
    );
  });

  it('is applied when enabled in a non-production environment', async () => {
    process.env.NODE_ENV = 'development';
    process.env.ENABLE_INCIDENT_SIMULATION = 'true';
    const sleep = vi.fn((_delayMs: number) => Promise.resolve());
    const app = createLatencyTestApp(sleep);

    await request(app).get('/api/jobs?simulateSlowSearch=true').expect(200);

    expect(sleep).toHaveBeenCalledWith(defaultSearchLatencyDelayMs);
    expect(renderMetrics()).toContain(
      'search_latency_simulation_total{route="/api/jobs"} 1',
    );
  });

  it('is not applied in production even when enabled', async () => {
    process.env.NODE_ENV = 'production';
    process.env.ENABLE_INCIDENT_SIMULATION = 'true';
    const sleep = vi.fn((_delayMs: number) => Promise.resolve());
    const app = createLatencyTestApp(sleep);

    await request(app)
      .get('/api/jobs?simulateSlowSearch=true')
      .set('x-searchops-simulate-latency-ms', '25')
      .expect(200);

    expect(sleep).not.toHaveBeenCalled();
  });

  it('caps the maximum simulated delay', async () => {
    process.env.NODE_ENV = 'development';
    process.env.ENABLE_INCIDENT_SIMULATION = 'true';
    const sleep = vi.fn((_delayMs: number) => Promise.resolve());
    const app = createLatencyTestApp(sleep);

    await request(app)
      .get('/api/jobs')
      .set('x-searchops-simulate-latency-ms', '9999')
      .expect(200);

    expect(sleep).toHaveBeenCalledWith(maxSearchLatencyDelayMs);
  });
});
