import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, RequestHandler, Response } from 'express';

import { type RequestContextManager, requestContextStore } from './request-context.store.js';
import type { RequestContext } from './request-context.types.js';

export interface RequestContextMiddlewareOptions {
  /** Optional custom RequestContextManager instance for dependency injection */
  store?: RequestContextManager;
  /** Optional resolver to determine if sandbox mode is active for this request */
  isSandboxActive?: (req: Request) => boolean;
}

/** Safe requestId format check (matches existing pattern in shared/http/request-context.ts) */
const SAFE_REQUEST_ID = /^[A-Za-z0-9_-]{8,64}$/;

/**
 * Express middleware that initializes an AsyncLocalStorage RequestContext for the HTTP request.
 * Extracts authenticated user details (if available), determines sandbox state, and binds
 * the context to the execution of downstream middleware and route handlers.
 */
export function createRequestContextMiddleware(
  options: RequestContextMiddlewareOptions = {},
): RequestHandler {
  const store = options.store ?? requestContextStore;

  return (req: Request, res: Response, next: NextFunction): void => {
    // Reuse existing requestId if already established or accept safe incoming header, else generate
    const incomingHeader = req.header('x-request-id');
    const existingId =
      req.id ||
      (incomingHeader && SAFE_REQUEST_ID.test(incomingHeader) ? incomingHeader : undefined);
    const requestId = existingId ?? randomUUID();

    if (!req.id) {
      req.id = requestId;
    }

    if (!res.getHeader('X-Request-Id')) {
      res.setHeader('X-Request-Id', requestId);
    }

    const user = req.user;
    const headerSandbox = req.headers['x-sandbox'];
    const isHeaderSandbox =
      headerSandbox === 'true' || (Array.isArray(headerSandbox) && headerSandbox.includes('true'));

    const userSandbox = (user as { sandbox?: boolean } | undefined)?.sandbox === true;

    const isSandbox = options.isSandboxActive
      ? options.isSandboxActive(req)
      : isHeaderSandbox || userSandbox;

    const context: RequestContext = {
      userId: user?.id ?? null,
      systemRole: user?.role?.systemRole ?? null,
      isSandbox,
      requestId,
      actor: user ? 'user' : 'system',
    };

    store.run(context, () => {
      next();
    });
  };
}

export const requestContextMiddleware: RequestHandler = createRequestContextMiddleware();
