/**
 * Supported actor types operating within the execution context.
 */
export type RequestActor = 'user' | 'system';

/**
 * Standard execution context for the request lifecycle or background tasks.
 * Follows RF-HT09-1 and RF-HT09-3 specifications.
 */
export interface RequestContext {
  /**
   * Unique identifier of the authenticated user.
   * `null` for background jobs, system tasks, or unauthenticated contexts.
   */
  userId: string | null;

  /**
   * Special system role with specific business rules (ADMIN, DEV), or `null`.
   */
  systemRole: 'ADMIN' | 'DEV' | null;

  /**
   * Indicates whether this execution operates on sandbox / test data (isTest = true).
   */
  isSandbox: boolean;

  /**
   * Tracing identifier for the current request or background task.
   */
  requestId: string;

  /**
   * Actor category: 'user' for user requests, 'system' for jobs, webhooks, or scheduled tasks.
   */
  actor: RequestActor;
}

/**
 * Thrown whenever code attempts to read execution context outside of an active store.
 * Never defaults or assumes implicit values (RF-HT09-3).
 */
export class OutOfContextError extends Error {
  constructor(message = 'No request context is currently active') {
    super(message);
    this.name = 'OutOfContextError';
  }
}

/**
 * Alias matching the exact naming in task specification.
 */
export const OutofContextError = OutOfContextError;
export type OutofContextError = OutOfContextError;
