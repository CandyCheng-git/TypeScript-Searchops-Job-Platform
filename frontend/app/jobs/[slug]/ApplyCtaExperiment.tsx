'use client';

import { useEffect, useRef, useState } from 'react';

type EventType = 'JOB_VIEW' | 'APPLY_CLICK';
type ExperimentVariant = 'A' | 'B';

interface ApplyCtaExperimentProps {
  jobId: string;
}

interface AssignmentResponse {
  data: {
    anonymousUserId: string;
    experimentKey: 'apply_cta_copy';
    variant: ExperimentVariant;
    ctaText: string;
  };
}

const anonymousUserStorageKey = 'searchops_anonymous_user_id';

let fallbackAnonymousIdCounter = 0;

function createAnonymousUserId(): string {
  const browserCrypto = globalThis.crypto;

  if (browserCrypto?.randomUUID) {
    return `anon_${browserCrypto.randomUUID()}`;
  }

  if (browserCrypto?.getRandomValues) {
    const values = new Uint32Array(2);
    browserCrypto.getRandomValues(values);

    return `anon_${Array.from(values)
      .map((value) => value.toString(16))
      .join('')}`;
  }

  fallbackAnonymousIdCounter += 1;

  return `anon_${Date.now().toString(36)}_${fallbackAnonymousIdCounter}`;
}

function getOrCreateAnonymousUserId(): string {
  const storedAnonymousUserId = window.localStorage
    .getItem(anonymousUserStorageKey)
    ?.trim();

  if (storedAnonymousUserId) {
    return storedAnonymousUserId;
  }

  const anonymousUserId = createAnonymousUserId();

  window.localStorage.setItem(anonymousUserStorageKey, anonymousUserId);

  return anonymousUserId;
}

async function postJson<TResponse>(
  path: string,
  body: Record<string, unknown>,
): Promise<TResponse> {
  const response = await fetch(path, {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json',
    },
    body: JSON.stringify(body),
  });

  if (!response.ok) {
    throw new Error(`Request failed: ${path}`);
  }

  return (await response.json()) as TResponse;
}

function recordEvent(
  eventType: EventType,
  jobId: string,
  variant: ExperimentVariant,
): Promise<unknown> {
  return postJson('/api/events', {
    eventType,
    jobId,
    variant,
  });
}

export function ApplyCtaExperiment({ jobId }: ApplyCtaExperimentProps) {
  const [assignment, setAssignment] =
    useState<AssignmentResponse['data'] | null>(null);
  const [statusMessage, setStatusMessage] = useState('');
  const trackedViewRef = useRef(false);

  useEffect(() => {
    let isActive = true;

    async function loadAssignment() {
      try {
        const anonymousUserId = getOrCreateAnonymousUserId();
        const response = await postJson<AssignmentResponse>(
          '/api/experiments/apply-cta-assignment',
          {
            anonymousUserId,
          },
        );

        if (!isActive) {
          return;
        }

        setAssignment(response.data);

        if (!trackedViewRef.current) {
          trackedViewRef.current = true;
          void recordEvent('JOB_VIEW', jobId, response.data.variant).catch(
            () => undefined,
          );
        }
      } catch {
        if (isActive) {
          setStatusMessage('Apply is temporarily unavailable.');
        }
      }
    }

    void loadAssignment();

    return () => {
      isActive = false;
    };
  }, [jobId]);

  async function handleApplyClick() {
    if (!assignment) {
      return;
    }

    await recordEvent('APPLY_CLICK', jobId, assignment.variant).catch(
      () => undefined,
    );
    setStatusMessage('Application flow placeholder saved for this demo.');
  }

  const ctaText = assignment?.ctaText ?? 'Apply now';

  return (
    <div className="apply-cta">
      <button
        className="button-link apply-cta__button"
        disabled={!assignment}
        onClick={handleApplyClick}
        type="button"
      >
        {ctaText}
      </button>
      {statusMessage ? (
        <p className="apply-cta__message" role="status">
          {statusMessage}
        </p>
      ) : null}
    </div>
  );
}
