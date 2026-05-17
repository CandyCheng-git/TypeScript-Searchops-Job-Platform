import { EventType, ExperimentVariant, type Prisma } from '@prisma/client';
import { prisma } from '../db/prisma.js';

export interface CreateEventData {
  eventType: EventType;
  jobId?: string;
  variant?: ExperimentVariant;
  searchTerm?: string;
}

export interface VariantEventRecord {
  eventType: EventType;
  variant: ExperimentVariant | null;
}

export interface SearchTermEventRecord {
  searchTerm: string | null;
}

export interface JobViewEventRecord {
  jobId: string | null;
  job: {
    id: string;
    title: string;
    slug: string;
  } | null;
}

const jobViewEventSelect = {
  jobId: true,
  job: {
    select: {
      id: true,
      title: true,
      slug: true,
    },
  },
} satisfies Prisma.EventSelect;

export class EventRepository {
  async createEvent(data: CreateEventData): Promise<{ id: string }> {
    return prisma.event.create({
      data: {
        eventType: data.eventType,
        jobId: data.jobId ?? null,
        variant: data.variant ?? null,
        searchTerm: data.searchTerm ?? null,
      },
      select: {
        id: true,
      },
    });
  }

  async countByType(eventType: EventType): Promise<number> {
    return prisma.event.count({
      where: {
        eventType,
      },
    });
  }

  async findSearchTermEvents(): Promise<SearchTermEventRecord[]> {
    return prisma.event.findMany({
      where: {
        eventType: EventType.SEARCH_PERFORMED,
        searchTerm: {
          not: null,
        },
      },
      select: {
        searchTerm: true,
      },
    });
  }

  async findJobViewEvents(): Promise<JobViewEventRecord[]> {
    return prisma.event.findMany({
      where: {
        eventType: EventType.JOB_VIEW,
        jobId: {
          not: null,
        },
      },
      select: jobViewEventSelect,
    });
  }

  async findVariantConversionEvents(): Promise<VariantEventRecord[]> {
    return prisma.event.findMany({
      where: {
        eventType: {
          in: [EventType.JOB_VIEW, EventType.APPLY_CLICK],
        },
        variant: {
          not: null,
        },
      },
      select: {
        eventType: true,
        variant: true,
      },
    });
  }
}
