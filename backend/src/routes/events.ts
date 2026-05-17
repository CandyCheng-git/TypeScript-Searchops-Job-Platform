import { NextFunction, Request, Response, Router } from 'express';
import { EventService } from '../services/eventService.js';
import { sendSuccess } from '../utils/apiResponse.js';
import { parseCreateEventBody } from '../validators/eventBodySchema.js';

const router = Router();
const eventService = new EventService();

router.post('/', async (req: Request, res: Response, next: NextFunction) => {
  try {
    const input = parseCreateEventBody(req.body);
    const data = await eventService.createEvent(input);

    sendSuccess(req, res, data, 201);
  } catch (error) {
    next(error);
  }
});

export default router;
