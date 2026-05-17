import { createApp } from './app.js';
import { logger } from './logger.js';

const PORT = process.env.PORT || 5000;

const app = createApp();

const server = app.listen(PORT, () => {
  logger.info(
    {
      port: PORT,
      healthUrl: `http://localhost:${PORT}/health`,
      metricsUrl: `http://localhost:${PORT}/metrics`,
    },
    'SearchOps API started',
  );
});

function shutdown(signal: NodeJS.Signals): void {
  logger.info({ signal }, 'shutdown signal received');
  server.close(() => {
    logger.info({ signal }, 'server shut down');
    process.exit(0);
  });
}

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);

process.on('unhandledRejection', (reason) => {
  logger.error({ err: reason }, 'unhandled promise rejection');
});

process.on('uncaughtException', (error) => {
  logger.error({ err: error }, 'uncaught exception');
  server.close(() => {
    process.exit(1);
  });
});
