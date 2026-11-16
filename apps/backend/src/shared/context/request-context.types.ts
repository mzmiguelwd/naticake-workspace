import type { SystemRole } from '../../generated/prisma/client.js';

/** Who is acting: a signed-in user, or the system itself (jobs, webhooks). */
export type RequestActor = 'user' | 'system';

/** Data every layer may need about the request being served. */
export interface RequestContext {
  /** Authenticated user id, or `null` when there is none. */
  userId: string | null;
  systemRole: SystemRole | null;
  /** True when the actor is Dev: everything it writes is test data (isTest = true). */
  isTest: boolean;
  requestId: string;
  actor: RequestActor;
}

/** Thrown when the context is read outside an active request or task. Never assumes defaults. */
export class OutOfContextError extends Error {
  constructor(message = 'No request context is currently active') {
    super(message);
    this.name = 'OutOfContextError';
  }
}
