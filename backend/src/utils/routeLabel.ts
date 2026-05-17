import type { Request } from 'express';

export function getRequestPath(req: Request): string {
  const [path] = (req.originalUrl || req.url || req.path || '/').split('?');

  return path || '/';
}

export function getRouteLabel(req: Request): string {
  const path = getRequestPath(req).replace(/\/+$/, '') || '/';

  if (path === '/health' || path === '/metrics') {
    return path;
  }

  if (path === '/api/jobs') {
    return '/api/jobs';
  }

  if (/^\/api\/jobs\/[^/]+$/.test(path)) {
    return '/api/jobs/:slug';
  }

  if (path === '/api/events') {
    return '/api/events';
  }

  if (path === '/api/analytics/summary') {
    return '/api/analytics/summary';
  }

  if (path === '/api/experiments/apply-cta-assignment') {
    return '/api/experiments/apply-cta-assignment';
  }

  return path;
}
