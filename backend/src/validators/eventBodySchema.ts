import { EventType, ExperimentVariant } from '@prisma/client';
import { HttpError, type ApiErrorDetail } from '../errors/httpError.js';

export interface CreateEventInput {
  eventType: EventType;
  jobId?: string;
  variant?: ExperimentVariant;
  searchTerm?: string;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function parseRequiredEnum<T extends string>(
  body: Record<string, unknown>,
  field: string,
  allowedValues: readonly T[],
  details: ApiErrorDetail[],
): T | undefined {
  const value = body[field];

  if (value === undefined || value === null) {
    details.push({
      field,
      message: `${field} is required`,
    });
    return undefined;
  }

  if (typeof value !== 'string') {
    details.push({
      field,
      message: `${field} must be a string`,
    });
    return undefined;
  }

  const trimmedValue = value.trim();

  if (!allowedValues.includes(trimmedValue as T)) {
    details.push({
      field,
      message: `${field} must be one of: ${allowedValues.join(', ')}`,
    });
    return undefined;
  }

  return trimmedValue as T;
}

function parseOptionalEnum<T extends string>(
  body: Record<string, unknown>,
  field: string,
  allowedValues: readonly T[],
  details: ApiErrorDetail[],
): T | undefined {
  const value = body[field];

  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== 'string') {
    details.push({
      field,
      message: `${field} must be a string`,
    });
    return undefined;
  }

  const trimmedValue = value.trim();

  if (!allowedValues.includes(trimmedValue as T)) {
    details.push({
      field,
      message: `${field} must be one of: ${allowedValues.join(', ')}`,
    });
    return undefined;
  }

  return trimmedValue as T;
}

function parseOptionalTrimmedString(
  body: Record<string, unknown>,
  field: string,
  details: ApiErrorDetail[],
): string | undefined {
  const value = body[field];

  if (value === undefined || value === null) {
    return undefined;
  }

  if (typeof value !== 'string') {
    details.push({
      field,
      message: `${field} must be a string`,
    });
    return undefined;
  }

  const trimmedValue = value.trim();

  return trimmedValue.length > 0 ? trimmedValue : undefined;
}

export function parseCreateEventBody(body: unknown): CreateEventInput {
  const details: ApiErrorDetail[] = [];

  if (!isRecord(body)) {
    throw new HttpError(400, 'VALIDATION_ERROR', 'Invalid event payload', [
      {
        message: 'Request body must be an object',
      },
    ]);
  }

  const eventType = parseRequiredEnum(
    body,
    'eventType',
    Object.values(EventType),
    details,
  );
  const variant = parseOptionalEnum(
    body,
    'variant',
    Object.values(ExperimentVariant),
    details,
  );
  const jobId = parseOptionalTrimmedString(body, 'jobId', details);
  const searchTerm = parseOptionalTrimmedString(body, 'searchTerm', details);

  if (
    (eventType === EventType.JOB_VIEW || eventType === EventType.APPLY_CLICK) &&
    !jobId
  ) {
    details.push({
      field: 'jobId',
      message: `jobId is required for ${eventType}`,
    });
  }

  if (details.length > 0 || !eventType) {
    throw new HttpError(
      400,
      'VALIDATION_ERROR',
      'Invalid event payload',
      details,
    );
  }

  return {
    eventType,
    jobId,
    variant,
    searchTerm,
  };
}
