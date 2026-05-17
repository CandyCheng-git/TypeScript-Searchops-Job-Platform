import { type ExperimentAssignment, ExperimentVariant } from '@prisma/client';
import { prisma } from '../db/prisma.js';

export interface CreateExperimentAssignmentData {
  anonymousUserId: string;
  experimentKey: string;
  variant: ExperimentVariant;
}

export type ExperimentAssignmentRecord = Pick<
  ExperimentAssignment,
  'anonymousUserId' | 'experimentKey' | 'variant'
>;

const assignmentSelect = {
  anonymousUserId: true,
  experimentKey: true,
  variant: true,
};

export class ExperimentAssignmentRepository {
  async findAssignment(
    anonymousUserId: string,
    experimentKey: string,
  ): Promise<ExperimentAssignmentRecord | null> {
    return prisma.experimentAssignment.findUnique({
      where: {
        anonymousUserId_experimentKey: {
          anonymousUserId,
          experimentKey,
        },
      },
      select: assignmentSelect,
    });
  }

  async createAssignment(
    data: CreateExperimentAssignmentData,
  ): Promise<ExperimentAssignmentRecord> {
    return prisma.experimentAssignment.create({
      data,
      select: assignmentSelect,
    });
  }
}
