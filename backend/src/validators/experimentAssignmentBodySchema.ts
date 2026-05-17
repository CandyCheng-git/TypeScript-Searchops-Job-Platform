import { HttpError, type ApiErrorDetail } from '../errors/httpError.js';

export interface ApplyCtaAssignmentInput {
  anonymousUserId: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

export function parseApplyCtaAssignmentBody(
  body: unknown,
): ApplyCtaAssignmentInput {
  const details: ApiErrorDetail[] = [];

  if (!isRecord(body)) {
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      'Invalid experiment assignment payload',
      [
        {
          message: 'Request body must be an object',
        },
      ],
    );
  }

  const anonymousUserId = body.anonymousUserId;

  if (anonymousUserId === undefined || anonymousUserId === null) {
    details.push({
      field: 'anonymousUserId',
      message: 'anonymousUserId is required',
    });
  } else if (typeof anonymousUserId !== 'string') {
    details.push({
      field: 'anonymousUserId',
      message: 'anonymousUserId must be a string',
    });
  } else if (anonymousUserId.trim().length === 0) {
    details.push({
      field: 'anonymousUserId',
      message: 'anonymousUserId must not be empty',
    });
  }

  if (details.length > 0 || typeof anonymousUserId !== 'string') {
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      'Invalid experiment assignment payload',
      details,
    );
  }

  return {
    anonymousUserId: anonymousUserId.trim(),
  };
}
