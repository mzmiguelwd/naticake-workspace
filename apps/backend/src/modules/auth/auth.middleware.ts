import type { NextFunction, Request, RequestHandler, Response } from 'express';

import { env } from '../../config/index.js';
import { httpErrors } from '../../shared/errors/app-error.js';
import {
  type CachedUserPermissions,
  type UserPermissionCache,
  userPermissionCache,
} from './auth.cache.js';
import { authRepository, type AuthRepository } from './auth.repository.js';
import { verifyAccessToken } from './auth.tokens.js';

/** The authenticated user attached to `req.user`. Never includes the password hash. */
export type RequestUser = CachedUserPermissions;

export interface AuthenticateOptions {
  jwtSecret?: string;
  repository?: Pick<AuthRepository, 'findByIdWithPermissions'>;
  cache?: UserPermissionCache;
}

// One generic message for every authentication failure: the cause is never revealed.
const unauthorized = () => httpErrors.unauthorized('No autenticado', 'UNAUTHORIZED');

/** Validates the bearer JWT (HS256 only) and loads the user, role and permissions. */
export function createAuthenticate(options: AuthenticateOptions = {}): RequestHandler {
  const repository = options.repository ?? authRepository;
  const cache = options.cache ?? userPermissionCache;
  const getSecret = () => options.jwtSecret ?? env.JWT_SECRET;

  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const header = req.headers.authorization;
      if (!header?.startsWith('Bearer ')) {
        next(unauthorized());
        return;
      }

      const token = header.slice(7).trim();
      if (!token) {
        next(unauthorized());
        return;
      }

      let userId: string | undefined;
      try {
        userId = verifyAccessToken(token, getSecret()).sub;
      } catch {
        next(unauthorized());
        return;
      }
      if (!userId) {
        next(unauthorized());
        return;
      }

      // RF-HT06-3: cache first, then the repository (never Prisma directly, RF-HT06-8).
      let user = cache.get(userId);
      if (!user) {
        const found = await repository.findByIdWithPermissions(userId);
        if (!found) {
          next(unauthorized());
          return;
        }
        user = found;
        if (user.isActive) cache.set(userId, user);
      }

      // RF-HT06-5 and RF-HT06-6: an inactive user is rejected, Admin included.
      if (!user.isActive) {
        cache.invalidate(userId);
        next(unauthorized());
        return;
      }

      req.user = user;
      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Requires at least one of the given permissions (RF-HT06-2). Admin bypasses the permission
 * check (RF-HT06-6). Dev is authorized like any other role: it always works in the sandbox,
 * and that is enforced by the data layer (isTest = true), not here (adjustment A-6).
 */
export function createRequirePermission() {
  return (permissionOrPermissions: string | string[]): RequestHandler => {
    const required = Array.isArray(permissionOrPermissions)
      ? permissionOrPermissions
      : [permissionOrPermissions];

    return (req: Request, _res: Response, next: NextFunction): void => {
      const user = req.user;
      if (!user || !user.isActive) {
        next(unauthorized());
        return;
      }

      if (user.role.systemRole === 'ADMIN') {
        next();
        return;
      }

      if (!required.some((key) => user.permissions.includes(key))) {
        // Generic message: it does not list which permissions the route requires.
        next(httpErrors.forbidden(undefined, 'FORBIDDEN'));
        return;
      }

      next();
    };
  };
}

/** Catalog mutations are reserved for the Admin system role, regardless of permission rows. */
export function createRequireAdmin(): RequestHandler {
  return (req: Request, _res: Response, next: NextFunction): void => {
    const user = req.user;
    if (!user || !user.isActive) {
      next(unauthorized());
      return;
    }

    if (user.role.systemRole !== 'ADMIN') {
      next(httpErrors.forbidden(undefined, 'FORBIDDEN'));
      return;
    }

    next();
  };
}

export const authenticate: RequestHandler = createAuthenticate();
export const requirePermission = createRequirePermission();
export const requireAdmin = createRequireAdmin();
