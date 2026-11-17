import { randomUUID } from 'node:crypto';

import type { NextFunction, Request, RequestHandler, Response } from 'express';

import { env } from '../../config/index.js';
import {
  type RequestContext,
  type RequestContextManager,
  requestContextStore,
} from '../../shared/context/index.js';
import { httpErrors } from '../../shared/errors/app-error.js';
import { type UserPermissionCache, userPermissionCache } from './auth.cache.js';
import { BEARER_PREFIX } from './auth.constants.js';
import { authErrors } from './auth.errors.js';
import { type AuthRepository, authRepository } from './auth.repository.js';
import { type AccessTokenPayload, verifyAccessToken } from './auth.tokens.js';
import type { UserWithPermissions } from './auth.types.js';
import type { PermissionKey } from '../../shared/permissions/permissions.js';
import { hasPermission } from './auth.permissions.js';

/** The authenticated user attached to `req.user`. Never includes the password hash. */
export type RequestUser = UserWithPermissions;

export type AuthenticateOptions = {
  jwtSecret?: string;
  repository?: Pick<AuthRepository, 'findUserWithPermissions'>;
  cache?: UserPermissionCache;
  contextStore?: RequestContextManager;
};

/** Returns the bearer token of the request, or `null` when there is none. */
function extractBearerToken(req: Request): string | null {
  const header = req.headers.authorization;
  if (!header?.startsWith(BEARER_PREFIX)) return null;

  return header.slice(BEARER_PREFIX.length).trim() || null;
}

/** Dev always works with test data (isTest = true). Derived from the role, never from the client. */
function isTestActor(user: UserWithPermissions): boolean {
  return user.role.systemRole === 'DEV';
}

/** RF-HT09-1: after `authenticate`, a context with the request data is open for every service. */
function buildContext(req: Request, user: UserWithPermissions): RequestContext {
  return {
    userId: user.id,
    systemRole: user.role.systemRole,
    isTest: isTestActor(user),
    requestId: req.id || randomUUID(),
    actor: 'user',
  };
}

/** Validates the bearer JWT (HS256 only) and loads the user, role and permissions. */
export function createAuthenticate(options: AuthenticateOptions = {}): RequestHandler {
  const repository = options.repository ?? authRepository;
  const cache = options.cache ?? userPermissionCache;
  const store = options.contextStore ?? requestContextStore;
  const getSecret = () => options.jwtSecret ?? env.JWT_SECRET;

  function verifyToken(token: string): AccessTokenPayload | null {
    try {
      return verifyAccessToken(token, getSecret());
    } catch {
      return null;
    }
  }

  /** RF-HT06-3: cache first, then the repository (never Prisma directly, RF-HT06-8). */
  async function loadUser(userId: string): Promise<UserWithPermissions | null> {
    const cached = cache.get(userId);
    if (cached) return cached;

    const found = await repository.findUserWithPermissions(userId);
    if (found?.isActive) cache.set(userId, found);

    return found;
  }

  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const token = extractBearerToken(req);
      const payload = token ? verifyToken(token) : null;
      const userId = payload?.sub;

      if (!userId) {
        next(authErrors.unauthenticated());
        return;
      }

      const user = await loadUser(userId);

      // RF-HT06-5 and RF-HT06-6: an inactive user is rejected, Admin included.
      if (!user?.isActive) {
        if (user) cache.invalidate(userId);
        next(authErrors.unauthenticated());
        return;
      }

      req.user = user;
      store.run(buildContext(req, user), () => next());
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Requires at least one of the given permissions (RF-HT06-2). Admin bypasses the permission
 * check (RF-HT06-6). Dev is authorized like any other role: it always works with test data,
 * and that is enforced by the data layer (isTest = true), not here (adjustment A-6).
 */
export function createRequirePermission() {
  return (permissionOrPermissions: PermissionKey | PermissionKey[]): RequestHandler => {
    const required = Array.isArray(permissionOrPermissions)
      ? permissionOrPermissions
      : [permissionOrPermissions];

    return (req: Request, _res: Response, next: NextFunction): void => {
      const user = req.user;

      if (!user?.isActive) {
        next(authErrors.unauthenticated());
        return;
      }

      const isAllowed = required.some((key) => hasPermission(user, key));

      // Generic message: it does not list which permissions the route requires.
      next(isAllowed ? undefined : httpErrors.forbidden());
    };
  };
}

/** Catalog mutations are reserved for the Admin system role, regardless of permission rows. */
export function createRequireAdmin(): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = req.user;

    if (!user?.isActive) {
      next(authErrors.unauthenticated());
      return;
    }

    next(user.role.systemRole === 'ADMIN' ? undefined : httpErrors.forbidden());
  };
}

export const authenticate: RequestHandler = createAuthenticate();
export const requirePermission = createRequirePermission();
export const requireAdmin = createRequireAdmin();
