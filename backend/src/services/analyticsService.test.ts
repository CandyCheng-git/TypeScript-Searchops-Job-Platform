import { EventType, ExperimentVariant } from '@prisma/client';
import { describe, expect, it, vi } from 'vitest';
import type { EventRepository } from '../repositories/eventRepository.js';
import { AnalyticsService } from './analyticsService.js';

describe('AnalyticsService', () => {
  it('calculates job views, apply clicks, CTR, searched keywords, viewed jobs, and conversion by variant', async () => {
    const eventRepository = {
      countByType: vi.fn(async (eventType: EventType) => {
        if (eventType === EventType.JOB_VIEW) {
          return 4;
        }

        if (eventType === EventType.APPLY_CLICK) {
          return 2;
        }

        return 0;
      }),
      findSearchTermEvents: vi.fn(async () => [
        { searchTerm: 'backend' },
        { searchTerm: 'backend' },
        { searchTerm: 'data' },
        { searchTerm: ' ' },
        { searchTerm: null },
      ]),
      findJobViewEvents: vi.fn(async () => [
        {
          jobId: 'job-1',
          job: {
            id: 'job-1',
            title: 'Backend Software Engineer',
            slug: 'backend-software-engineer',
          },
        },
        {
          jobId: 'job-1',
          job: {
            id: 'job-1',
            title: 'Backend Software Engineer',
            slug: 'backend-software-engineer',
          },
        },
        {
          jobId: 'job-2',
          job: {
            id: 'job-2',
            title: 'Data Analyst',
            slug: 'data-analyst',
          },
        },
      ]),
      findVariantConversionEvents: vi.fn(async () => [
        { eventType: EventType.JOB_VIEW, variant: ExperimentVariant.A },
        { eventType: EventType.JOB_VIEW, variant: ExperimentVariant.A },
        { eventType: EventType.APPLY_CLICK, variant: ExperimentVariant.A },
        { eventType: EventType.JOB_VIEW, variant: ExperimentVariant.B },
      ]),
    } as unknown as EventRepository;

    const summary = await new AnalyticsService(eventRepository).getSummary();

    expect(summary).toEqual({
      totalJobViews: 4,
      totalApplyClicks: 2,
      applyClickThroughRate: 0.5,
      topSearchedKeywords: [
        {
          searchTerm: 'backend',
          count: 2,
        },
        {
          searchTerm: 'data',
          count: 1,
        },
      ],
      mostViewedJobs: [
        {
          jobId: 'job-1',
          title: 'Backend Software Engineer',
          slug: 'backend-software-engineer',
          views: 2,
        },
        {
          jobId: 'job-2',
          title: 'Data Analyst',
          slug: 'data-analyst',
          views: 1,
        },
      ],
      conversionByVariant: [
        {
          variant: ExperimentVariant.A,
          views: 2,
          applyClicks: 1,
          clickThroughRate: 0.5,
        },
        {
          variant: ExperimentVariant.B,
          views: 1,
          applyClicks: 0,
          clickThroughRate: 0,
        },
      ],
    });
  });
});
