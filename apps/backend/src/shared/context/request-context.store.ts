import { AsyncLocalStorage } from 'node:async_hooks';
import { randomUUID } from 'node:crypto';

import { OutOfContextError, type RequestContext } from './request-context.types.js';

export interface SystemContextOptions {
  /** Optional custom requestId. Defaults to a new UUID v4. */
  requestId?: string;
  /** Explicit sandbox override. Defaults to false. */
  isSandbox?: boolean;
}

export interface UserContextOptions {
  userId: string;
  systemRole?: 'ADMIN' | 'DEV' | null;
  isSandbox?: boolean;
  requestId?: string;
}

/**
 * Context Manager backed by Node.js AsyncLocalStorage.
 * Encapsulates global context state and lifecycle per asynchronous execution tree.
 */
export class RequestContextManager {
  private readonly storage: AsyncLocalStorage<RequestContext>;

  constructor(storage = new AsyncLocalStorage<RequestContext>()) {
    this.storage = storage;
  }

  /**
   * Executes a callback within the scope of the provided request context.
   * Isolates concurrent asynchronous branches (RF-HT09-2).
   */
  run<T>(context: RequestContext, callback: () => T): T {
    return this.storage.run(context, callback);
  }

  /**
   * Reads the active context.
   * Throws OutOfContextError if called outside of an active execution context (RF-HT09-3).
   */
  get(): RequestContext {
    const store = this.storage.getStore();
    if (!store) {
      throw new OutOfContextError('No request context is currently active');
    }
    return store;
  }

  /**
   * Reads the active context without throwing, or returns undefined.
   */
  tryGet(): RequestContext | undefined {
    return this.storage.getStore();
  }

  /**
   * Checks whether an execution context is currently active.
   */
  hasContext(): boolean {
    return this.storage.getStore() !== undefined;
  }
}

/**
 * Singleton instance of the RequestContextManager used across the application.
 */
export const requestContextStore = new RequestContextManager();

/**
 * Global helper to access the current execution context.
 * Throws OutOfContextError if outside an active context.
 */
export function getRequestContext(): RequestContext {
  return requestContextStore.get();
}

/**
 * Global helper to safely check/read the current execution context without throwing.
 */
export function tryGetRequestContext(): RequestContext | undefined {
  return requestContextStore.tryGet();
}

/**
 * Helper runner for background jobs, webhooks, or scheduled tasks without an active user (RF-HT09-3).
 * Always sets { actor: "system", isSandbox: false } unless explicitly overridden.
 */
export function runInSystemContext<T>(callback: () => T, options: SystemContextOptions = {}): T {
  const context: RequestContext = {
    userId: null,
    systemRole: null,
    isSandbox: options.isSandbox ?? false,
    requestId: options.requestId ?? randomUUID(),
    actor: 'system',
  };

  return requestContextStore.run(context, callback);
}

/**
 * Helper runner for user operations or testing where user context is required.
 */
export function runInUserContext<T>(user: UserContextOptions, callback: () => T): T {
  const context: RequestContext = {
    userId: user.userId,
    systemRole: user.systemRole ?? null,
    isSandbox: user.isSandbox ?? false,
    requestId: user.requestId ?? randomUUID(),
    actor: 'user',
  };

  return requestContextStore.run(context, callback);
}
