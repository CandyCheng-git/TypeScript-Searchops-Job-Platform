import { ExperimentVariant, Prisma } from '@prisma/client';
import { ExperimentAssignmentRepository } from '../repositories/experimentAssignmentRepository.js';
import type { ApplyCtaAssignmentInput } from '../validators/experimentAssignmentBodySchema.js';

export const applyCtaExperimentKey = 'apply_cta_copy';

const applyCtaTextByVariant: Record<ExperimentVariant, string> = {
  [ExperimentVariant.A]: 'Apply now',
  [ExperimentVariant.B]: 'Start your application',
};

export interface ApplyCtaAssignmentDto {
  anonymousUserId: string;
  experimentKey: typeof applyCtaExperimentKey;
  variant: ExperimentVariant;
  ctaText: string;
}

export function stableHash(value: string): number {
  let hash = 2166136261;

  for (let index = 0; index < value.length; index += 1) {
    hash ^= value.charCodeAt(index);
    hash = Math.imul(hash, 16777619);
  }

  return hash >>> 0;
}

export function assignApplyCtaVariant(
  anonymousUserId: string,
): ExperimentVariant {
  return stableHash(anonymousUserId) % 2 === 0
    ? ExperimentVariant.A
    : ExperimentVariant.B;
}

function toApplyCtaAssignmentDto(
  anonymousUserId: string,
  variant: ExperimentVariant,
): ApplyCtaAssignmentDto {
  return {
    anonymousUserId,
    experimentKey: applyCtaExperimentKey,
    variant,
    ctaText: applyCtaTextByVariant[variant],
  };
}

export class ExperimentService {
  constructor(
    private readonly assignmentRepository =
      new ExperimentAssignmentRepository(),
  ) {}

  async getApplyCtaAssignment(
    input: ApplyCtaAssignmentInput,
  ): Promise<ApplyCtaAssignmentDto> {
    const existingAssignment = await this.assignmentRepository.findAssignment(
      input.anonymousUserId,
      applyCtaExperimentKey,
    );

    if (existingAssignment) {
      return toApplyCtaAssignmentDto(
        existingAssignment.anonymousUserId,
        existingAssignment.variant,
      );
    }

    const variant = assignApplyCtaVariant(input.anonymousUserId);

    try {
      const assignment = await this.assignmentRepository.createAssignment({
        anonymousUserId: input.anonymousUserId,
        experimentKey: applyCtaExperimentKey,
        variant,
      });

      return toApplyCtaAssignmentDto(
        assignment.anonymousUserId,
        assignment.variant,
      );
    } catch (error) {
      if (
        error instanceof Prisma.PrismaClientKnownRequestError &&
        error.code === 'P2002'
      ) {
        const assignment = await this.assignmentRepository.findAssignment(
          input.anonymousUserId,
          applyCtaExperimentKey,
        );

        if (assignment) {
          return toApplyCtaAssignmentDto(
            assignment.anonymousUserId,
            assignment.variant,
          );
        }
      }

      throw error;
    }
  }
}
