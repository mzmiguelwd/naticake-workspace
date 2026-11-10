import { AsyncLocalStorage } from 'node:async_hooks';

import { OutOfContextError, type RequestContext } from './request-context.types.js';

/** Request context manager backed by AsyncLocalStorage: one context per async execution tree. */
export class RequestContextManager {
  private readonly storage: AsyncLocalStorage<RequestContext>;

  constructor(storage = new AsyncLocalStorage<RequestContext>()) {
    this.storage = storage;
  }

  /** Runs the callback inside the given context; concurrent branches never share it. */
  run<T>(context: RequestContext, callback: () => T): T {
    return this.storage.run(context, callback);
  }

  /** Reads the active context. Throws OutOfContextError when there is none. */
  get(): RequestContext {
    const store = this.storage.getStore();
    if (!store) throw new OutOfContextError();
    return store;
  }

  /** Reads the active context, or returns undefined when there is none. */
  tryGet(): RequestContext | undefined {
    return this.storage.getStore();
  }

  hasContext(): boolean {
    return this.storage.getStore() !== undefined;
  }
}

/** Shared instance used by the application. */
export const requestContextStore = new RequestContextManager();

export function getRequestContext(): RequestContext {
  return requestContextStore.get();
}

export function tryGetRequestContext(): RequestContext | undefined {
  return requestContextStore.tryGet();
}
