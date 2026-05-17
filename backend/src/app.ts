import express, { Express, Request, Response, NextFunction } from 'express';
import { v4 as uuidv4 } from 'uuid';
import { HttpError } from './errors/httpError.js';
import { logger } from './logger.js';
import { requestLogger } from './middleware/requestLogger.js';
import { requestMetrics } from './middleware/requestMetrics.js';
import { simulatedLatency } from './middleware/simulatedLatency.js';
import analyticsRouter from './routes/analytics.js';
import apiDocsRouter from './routes/apiDocs.js';
import eventsRouter from './routes/events.js';
import experimentsRouter from './routes/experiments.js';
import healthRouter from './routes/health.js';
import jobsRouter from './routes/jobs.js';
import metricsRouter from './routes/metrics.js';
import { sendError } from './utils/apiResponse.js';

export function createApp(): Express {
  const app = express();

  // Middleware
  app.use(express.json());

  // Request ID middleware
  app.use((req: Request, res: Response, next: NextFunction) => {
    const requestIdHeader = req.headers['x-request-id'];
    const requestId = Array.isArray(requestIdHeader)
      ? requestIdHeader[0] ?? uuidv4()
      : requestIdHeader ?? uuidv4();
    req.requestId = requestId;
    res.setHeader('x-request-id', requestId);
    next();
  });

  app.use(requestMetrics);
  app.use(requestLogger);

  // Routes
  app.use('/api-docs', apiDocsRouter);
  app.use('/metrics', metricsRouter);
  app.use('/health', healthRouter);
  app.use('/api/jobs', simulatedLatency, jobsRouter);
  app.use('/api/events', eventsRouter);
  app.use('/api/analytics', analyticsRouter);
  app.use('/api/experiments', experimentsRouter);

  // 404 handler
  app.use((req: Request, res: Response) => {
    sendError(req, res, 404, 'NOT_FOUND', 'Route not found');
  });

  // Error handler
  app.use((err: unknown, req: Request, res: Response, _next: NextFunction) => {
    if (err instanceof HttpError) {
      sendError(req, res, err.statusCode, err.code, err.message, err.details);
      return;
    }

    logger.error(
      {
        err,
        requestId: req.requestId,
        method: req.method,
        path: req.originalUrl,
      },
      'unhandled request error',
    );
    sendError(req, res, 500, 'INTERNAL_ERROR', 'Internal server error');
  });

  return app;
}
