import type { NextFunction, Request, Response } from 'express';
import { logger } from '../logger.js';
import { getRequestPath, getRouteLabel } from '../utils/routeLabel.js';

const defaultSlowRequestThresholdMs = 500;

function getSlowRequestThresholdMs(): number {
  const rawValue = process.env.SLOW_REQUEST_THRESHOLD_MS;

  if (!rawValue) {
    return defaultSlowRequestThresholdMs;
  }

  const parsedValue = Number(rawValue);

  return Number.isFinite(parsedValue) && parsedValue > 0
    ? parsedValue
    : defaultSlowRequestThresholdMs;
}

function elapsedMs(startTime: bigint): number {
  return Number(process.hrtime.bigint() - startTime) / 1_000_000;
}

export function requestLogger(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    const durationMs = elapsedMs(startTime);
    const logContext = {
      requestId: req.requestId,
      method: req.method,
      path: getRequestPath(req),
      route: getRouteLabel(req),
      statusCode: res.statusCode,
      durationMs: Number(durationMs.toFixed(2)),
    };

    if (res.statusCode >= 500) {
      logger.error(logContext, 'request completed with server error');
      return;
    }

    if (durationMs >= getSlowRequestThresholdMs()) {
      logger.warn(logContext, 'slow request completed');
      return;
    }

    logger.info(logContext, 'request completed');
  });

  next();
}
