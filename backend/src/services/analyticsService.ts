import { EventType, ExperimentVariant } from '@prisma/client';
import {
  EventRepository,
  type JobViewEventRecord,
  type SearchTermEventRecord,
  type VariantEventRecord,
} from '../repositories/eventRepository.js';

export interface TopSearchedKeywordDto {
  searchTerm: string;
  count: number;
}

export interface MostViewedJobDto {
  jobId: string;
  title: string;
  slug: string;
  views: number;
}

export interface VariantConversionDto {
  variant: ExperimentVariant;
  views: number;
  applyClicks: number;
  clickThroughRate: number;
}

export interface AnalyticsSummaryDto {
  totalJobViews: number;
  totalApplyClicks: number;
  applyClickThroughRate: number;
  topSearchedKeywords: TopSearchedKeywordDto[];
  mostViewedJobs: MostViewedJobDto[];
  conversionByVariant: VariantConversionDto[];
}

function calculateClickThroughRate(clicks: number, views: number): number {
  return views === 0 ? 0 : clicks / views;
}

function buildTopSearchedKeywords(
  events: SearchTermEventRecord[],
): TopSearchedKeywordDto[] {
  const counts = new Map<string, number>();

  for (const event of events) {
    const searchTerm = event.searchTerm?.trim();

    if (!searchTerm) {
      continue;
    }

    counts.set(searchTerm, (counts.get(searchTerm) ?? 0) + 1);
  }

  return [...counts.entries()]
    .map(([searchTerm, count]) => ({ searchTerm, count }))
    .sort((left, right) => {
      if (right.count !== left.count) {
        return right.count - left.count;
      }

      return left.searchTerm.localeCompare(right.searchTerm);
    })
    .slice(0, 10);
}

function buildMostViewedJobs(events: JobViewEventRecord[]): MostViewedJobDto[] {
  const jobsById = new Map<
    string,
    {
      title: string;
      slug: string;
      views: number;
    }
  >();

  for (const event of events) {
    if (!event.jobId || !event.job) {
      continue;
    }

    const existing = jobsById.get(event.jobId);

    jobsById.set(event.jobId, {
      title: event.job.title,
      slug: event.job.slug,
      views: (existing?.views ?? 0) + 1,
    });
  }

  return [...jobsById.entries()]
    .map(([jobId, job]) => ({
      jobId,
      title: job.title,
      slug: job.slug,
      views: job.views,
    }))
    .sort((left, right) => {
      if (right.views !== left.views) {
        return right.views - left.views;
      }

      return left.slug.localeCompare(right.slug);
    })
    .slice(0, 10);
}

function buildConversionByVariant(
  events: VariantEventRecord[],
): VariantConversionDto[] {
  const countsByVariant = new Map<
    ExperimentVariant,
    {
      views: number;
      applyClicks: number;
    }
  >([
    [ExperimentVariant.A, { views: 0, applyClicks: 0 }],
    [ExperimentVariant.B, { views: 0, applyClicks: 0 }],
  ]);

  for (const event of events) {
    if (!event.variant) {
      continue;
    }

    const counts = countsByVariant.get(event.variant);

    if (!counts) {
      continue;
    }

    if (event.eventType === EventType.JOB_VIEW) {
      counts.views += 1;
    }

    if (event.eventType === EventType.APPLY_CLICK) {
      counts.applyClicks += 1;
    }
  }

  return [ExperimentVariant.A, ExperimentVariant.B].map((variant) => {
    const counts = countsByVariant.get(variant) ?? {
      views: 0,
      applyClicks: 0,
    };

    return {
      variant,
      views: counts.views,
      applyClicks: counts.applyClicks,
      clickThroughRate: calculateClickThroughRate(
        counts.applyClicks,
        counts.views,
      ),
    };
  });
}

export class AnalyticsService {
  constructor(private readonly eventRepository = new EventRepository()) {}

  async getSummary(): Promise<AnalyticsSummaryDto> {
    const [
      totalJobViews,
      totalApplyClicks,
      searchTermEvents,
      jobViewEvents,
      variantConversionEvents,
    ] = await Promise.all([
      this.eventRepository.countByType(EventType.JOB_VIEW),
      this.eventRepository.countByType(EventType.APPLY_CLICK),
      this.eventRepository.findSearchTermEvents(),
      this.eventRepository.findJobViewEvents(),
      this.eventRepository.findVariantConversionEvents(),
    ]);

    return {
      totalJobViews,
      totalApplyClicks,
      applyClickThroughRate: calculateClickThroughRate(
        totalApplyClicks,
        totalJobViews,
      ),
      topSearchedKeywords: buildTopSearchedKeywords(searchTermEvents),
      mostViewedJobs: buildMostViewedJobs(jobViewEvents),
      conversionByVariant: buildConversionByVariant(variantConversionEvents),
    };
  }
}

export const analyticsCalculations = {
  buildTopSearchedKeywords,
  buildMostViewedJobs,
  buildConversionByVariant,
  calculateClickThroughRate,
};
