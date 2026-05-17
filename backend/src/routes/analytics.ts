import { NextFunction, Request, Response, Router } from 'express';
import { AnalyticsService } from '../services/analyticsService.js';
import { sendSuccess } from '../utils/apiResponse.js';

const router = Router();
const analyticsService = new AnalyticsService();

router.get(
  '/summary',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const data = await analyticsService.getSummary();

      sendSuccess(req, res, data);
    } catch (error) {
      next(error);
    }
  },
);

export default router;
