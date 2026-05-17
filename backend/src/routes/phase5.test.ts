import { EventType, ExperimentVariant } from '@prisma/client';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import request from 'supertest';
import { createApp } from '../app.js';
import { prisma } from '../db/prisma.js';
import {
  applyCtaExperimentKey,
  assignApplyCtaVariant,
} from '../services/experimentService.js';

const app = createApp();
const jobSlug = 'backend-software-engineer-melbourne-seek';
const missingJobId = 'missing-phase-5-job-id';

let jobId: string;

async function deletePhase5Events(): Promise<void> {
  await prisma.event.deleteMany({
    where: {
      OR: [
        {
          jobId,
        },
        {
          searchTerm: {
            startsWith: 'phase5 ',
          },
        },
      ],
    },
  });
}

async function deletePhase5Assignments(): Promise<void> {
  await prisma.experimentAssignment.deleteMany({
    where: {
      experimentKey: applyCtaExperimentKey,
      anonymousUserId: {
        startsWith: 'phase5-anon-',
      },
    },
  });
}

beforeAll(async () => {
  const job = await prisma.job.findUnique({
    where: {
      slug: jobSlug,
    },
    select: {
      id: true,
    },
  });

  if (!job) {
    throw new Error(`Seeded job not found: ${jobSlug}`);
  }

  jobId = job.id;
});

beforeEach(async () => {
  await deletePhase5Events();
  await deletePhase5Assignments();
});

describe('POST /api/events', () => {
  it('records a valid JOB_VIEW event', async () => {
    const res = await request(app)
      .post('/api/events')
      .send({
        eventType: 'JOB_VIEW',
        jobId,
      })
      .expect(201);

    expect(res.body).toEqual({
      data: {
        eventId: expect.any(String),
        status: 'recorded',
      },
      meta: expect.objectContaining({
        timestamp: expect.any(String),
        requestId: expect.any(String),
      }),
    });

    const event = await prisma.event.findUnique({
      where: {
        id: res.body.data.eventId as string,
      },
    });

    expect(event?.eventType).toBe(EventType.JOB_VIEW);
    expect(event?.jobId).toBe(jobId);
  });

  it('records a valid APPLY_CLICK event with a variant', async () => {
    const res = await request(app)
      .post('/api/events')
      .send({
        eventType: 'APPLY_CLICK',
        jobId,
        variant: 'B',
      })
      .expect(201);

    const event = await prisma.event.findUnique({
      where: {
        id: res.body.data.eventId as string,
      },
    });

    expect(event?.eventType).toBe(EventType.APPLY_CLICK);
    expect(event?.jobId).toBe(jobId);
    expect(event?.variant).toBe(ExperimentVariant.B);
  });

  it.each([
    ['SEARCH_PERFORMED', 'phase5 backend'],
    ['FILTER_USED', 'phase5 remote'],
  ])('records a valid %s event', async (eventType, searchTerm) => {
    const res = await request(app)
      .post('/api/events')
      .send({
        eventType,
        searchTerm,
      })
      .expect(201);

    const event = await prisma.event.findUnique({
      where: {
        id: res.body.data.eventId as string,
      },
    });

    expect(event?.eventType).toBe(eventType);
    expect(event?.jobId).toBeNull();
    expect(event?.searchTerm).toBe(searchTerm);
  });

  it('returns 400 for an invalid event payload', async () => {
    const res = await request(app)
      .post('/api/events')
      .send({
        eventType: 'JOB_VIEW',
      })
      .expect(400);

    expect(res.body).toEqual({
      error: {
        code: 'VALIDATION_ERROR',
        message: 'Invalid event payload',
        details: expect.arrayContaining([
          expect.objectContaining({
            field: 'jobId',
          }),
        ]),
      },
      meta: expect.objectContaining({
        timestamp: expect.any(String),
        requestId: expect.any(String),
      }),
    });
  });

  it('returns 404 when the referenced jobId does not exist', async () => {
    const res = await request(app)
      .post('/api/events')
      .send({
        eventType: 'JOB_VIEW',
        jobId: missingJobId,
      })
      .expect(404);

    expect(res.body).toEqual({
      error: {
        code: 'NOT_FOUND',
        message: 'Job not found',
        details: [],
      },
      meta: expect.objectContaining({
        timestamp: expect.any(String),
        requestId: expect.any(String),
      }),
    });
  });
});

describe('POST /api/experiments/apply-cta-assignment', () => {
  it('persists an apply CTA variant assignment', async () => {
    const anonymousUserId = 'phase5-anon-persist';
    const res = await request(app)
      .post('/api/experiments/apply-cta-assignment')
      .send({
        anonymousUserId: ` ${anonymousUserId} `,
      })
      .expect(200);

    const expectedVariant = assignApplyCtaVariant(anonymousUserId);

    expect(res.body).toEqual({
      data: {
        anonymousUserId,
        experimentKey: applyCtaExperimentKey,
        variant: expectedVariant,
        ctaText:
          expectedVariant === ExperimentVariant.A
            ? 'Apply now'
            : 'Start your application',
      },
      meta: expect.objectContaining({
        timestamp: expect.any(String),
        requestId: expect.any(String),
      }),
    });

    const assignment = await prisma.experimentAssignment.findUnique({
      where: {
        anonymousUserId_experimentKey: {
          anonymousUserId,
          experimentKey: applyCtaExperimentKey,
        },
      },
    });

    expect(assignment?.variant).toBe(expectedVariant);
  });

  it('returns the same variant for the same anonymousUserId', async () => {
    const anonymousUserId = 'phase5-anon-stable';

    const first = await request(app)
      .post('/api/experiments/apply-cta-assignment')
      .send({ anonymousUserId })
      .expect(200);
    const second = await request(app)
      .post('/api/experiments/apply-cta-assignment')
      .send({ anonymousUserId })
      .expect(200);

    expect(second.body.data.variant).toBe(first.body.data.variant);

    const assignmentCount = await prisma.experimentAssignment.count({
      where: {
        anonymousUserId,
        experimentKey: applyCtaExperimentKey,
      },
    });

    expect(assignmentCount).toBe(1);
  });

  it('assigns different anonymousUserIds deterministically without Math.random', async () => {
    const randomSpy = vi.spyOn(Math, 'random').mockImplementation(() => {
      throw new Error('Math.random must not be used for assignment');
    });

    try {
      const firstAnonymousUserId = 'phase5-anon-one';
      const secondAnonymousUserId = 'phase5-anon-two';

      const first = await request(app)
        .post('/api/experiments/apply-cta-assignment')
        .send({ anonymousUserId: firstAnonymousUserId })
        .expect(200);
      const second = await request(app)
        .post('/api/experiments/apply-cta-assignment')
        .send({ anonymousUserId: secondAnonymousUserId })
        .expect(200);

      expect(first.body.data.variant).toBe(
        assignApplyCtaVariant(firstAnonymousUserId),
      );
      expect(second.body.data.variant).toBe(
        assignApplyCtaVariant(secondAnonymousUserId),
      );
    } finally {
      randomSpy.mockRestore();
    }
  });
});

afterAll(async () => {
  await deletePhase5Events();
  await deletePhase5Assignments();
  await prisma.$disconnect();
});
