import pino from 'pino';

const loggerLevel =
  process.env.LOG_LEVEL ?? (process.env.NODE_ENV === 'test' ? 'silent' : 'info');

export const logger = pino({
  base: {
    service: 'searchops-api',
  },
  formatters: {
    level(label) {
      return { level: label };
    },
  },
  level: loggerLevel,
  timestamp: pino.stdTimeFunctions.isoTime,
});
