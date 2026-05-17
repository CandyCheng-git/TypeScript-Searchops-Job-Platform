import { NextFunction, Request, Response, Router } from 'express';
import { ExperimentService } from '../services/experimentService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { parseApplyCtaAssignmentBody } from '../validators/experimentAssignmentBodySchema.js';

const router = Router();
const experimentService = new ExperimentService();

router.post(
  '/apply-cta-assignment',
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const input = parseApplyCtaAssignmentBody(req.body);
      const data = await experimentService.getApplyCtaAssignment(input);

      sendSuccess(req, res, data);
    } catch (error) {
      next(error);
    }
  },
);

export default router;
