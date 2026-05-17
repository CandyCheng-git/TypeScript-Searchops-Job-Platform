import type { NextFunction, Request, Response } from 'express';
import { recordHttpRequest } from '../metrics.js';
import { getRouteLabel } from '../utils/routeLabel.js';

function elapsedMs(startTime: bigint): number {
  return Number(process.hrtime.bigint() - startTime) / 1_000_000;
}

export function requestMetrics(
  req: Request,
  res: Response,
  next: NextFunction,
): void {
  const startTime = process.hrtime.bigint();

  res.on('finish', () => {
    recordHttpRequest({
      method: req.method,
      route: getRouteLabel(req),
      statusCode: res.statusCode,
      durationMs: elapsedMs(startTime),
    });
  });

  next();
}
