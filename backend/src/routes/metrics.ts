import { Request, Response, Router } from 'express';
import { prometheusContentType, renderMetrics } from '../metrics.js';

const router = Router();

router.get('/', (_req: Request, res: Response) => {
  res.setHeader('Content-Type', prometheusContentType);
  res.status(200).send(renderMetrics());
});

export default router;
