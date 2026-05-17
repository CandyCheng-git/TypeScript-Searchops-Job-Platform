import type { NextFunction, Request, RequestHandler, Response } from 'express';
import { logger } from '../logger.js';
import { incrementSearchLatencySimulation } from '../metrics.js';
import { getRouteLabel } from '../utils/routeLabel.js';

export const defaultSearchLatencyDelayMs = 1200;
export const maxSearchLatencyDelayMs = 3000;

type SleepFunction = (delayMs: number) => Promise<void>;

interface SimulatedLatencyOptions {
  sleep?: SleepFunction;
}

function sleep(delayMs: number): Promise<void> {
  return new Promise((resolve) => {
    setTimeout(resolve, delayMs);
  });
}

function readSingleHeaderValue(value: string | string[] | undefined): string | undefined {
  if (Array.isArray(value)) {
    return value[0];
  }

  return value;
}

function parseDelayMs(value: string | undefined): number | undefined {
  if (!value) {
    return undefined;
  }

  const parsedValue = Number(value);

  if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
    return undefined;
  }

  return Math.min(Math.round(parsedValue), maxSearchLatencyDelayMs);
}

function hasSlowSearchQuery(req: Request): boolean {
  const rawValue = req.query.simulateSlowSearch;
  const value = Array.isArray(rawValue) ? rawValue[0] : rawValue;

  return value === 'true';
}

function isSearchListRequest(req: Request): boolean {
  const mountedPath = req.path.replace(/\/+$/, '') || '/';

  return req.method === 'GET' && mountedPath === '/';
}

export function isIncidentSimulationEnabled(): boolean {
  return (
    process.env.NODE_ENV !== 'production' &&
    process.env.ENABLE_INCIDENT_SIMULATION === 'true'
  );
}

export function resolveSearchLatencyDelayMs(req: Request): number | undefined {
  if (!isSearchListRequest(req) || !isIncidentSimulationEnabled()) {
    return undefined;
  }

  const headerDelayMs = parseDelayMs(
    readSingleHeaderValue(req.headers['x-searchops-simulate-latency-ms']),
  );

  if (headerDelayMs !== undefined) {
    return headerDelayMs;
  }

  return hasSlowSearchQuery(req) ? defaultSearchLatencyDelayMs : undefined;
}

export function createSimulatedLatencyMiddleware(
  options: SimulatedLatencyOptions = {},
): RequestHandler {
  const sleepFn = options.sleep ?? sleep;

  return async (
    req: Request,
    _res: Response,
    next: NextFunction,
  ): Promise<void> => {
    const delayMs = resolveSearchLatencyDelayMs(req);

    if (delayMs === undefined) {
      next();
      return;
    }

    const route = getRouteLabel(req);

    incrementSearchLatencySimulation(route);
    logger.warn(
      {
        requestId: req.requestId,
        route,
        delayMs,
      },
      'search latency simulation triggered',
    );

    try {
      await sleepFn(delayMs);
      next();
    } catch (error) {
      next(error);
    }
  };
}

export const simulatedLatency = createSimulatedLatencyMiddleware();
