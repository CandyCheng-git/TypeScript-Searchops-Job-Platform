import { HttpError } from '../errors/httpError.js';
import { EventRepository } from '../repositories/eventRepository.js';
import { JobRepository } from '../repositories/jobRepository.js';
import type { CreateEventInput } from '../validators/eventBodySchema.js';

export interface CreateEventResult {
  eventId: string;
  status: 'recorded';
}

export class EventService {
  constructor(
    private readonly eventRepository = new EventRepository(),
    private readonly jobRepository = new JobRepository(),
  ) {}

  async createEvent(input: CreateEventInput): Promise<CreateEventResult> {
    if (input.jobId) {
      const jobExists = await this.jobRepository.jobExistsById(input.jobId);

      if (!jobExists) {
        throw new HttpError(404, 'NOT_FOUND', 'Job not found');
      }
    }

    const event = await this.eventRepository.createEvent(input);

    return {
      eventId: event.id,
      status: 'recorded',
    };
  }
}
