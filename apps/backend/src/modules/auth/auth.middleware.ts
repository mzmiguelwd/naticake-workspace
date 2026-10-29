import type { NextFunction, Request, RequestHandler, Response } from 'express';

import { env } from '../../config/index.js';
import { httpErrors } from '../../shared/errors/app-error.js';
import {
  type CachedUserPermissions,
  type UserPermissionCache,
  userPermissionCache,
} from './auth.cache.js';
import { authRepository, type AuthRepository } from './auth.repository.js';
import { type AccessTokenPayload, verifyAccessToken } from './auth.tokens.js';

export interface RequestUser extends CachedUserPermissions {
  sandbox: boolean;
}

export interface AuthenticateOptions {
  jwtSecret?: string;
  repository?: Pick<AuthRepository, 'findByIdWithPermissions'>;
  cache?: UserPermissionCache;
  isSandboxActive?: (req: Request, payload: AccessTokenPayload) => boolean;
}

export interface RequirePermissionOptions {
  isSandboxActive?: (req: Request) => boolean;
}

function resolveSandboxState(
  req: Request,
  payload: AccessTokenPayload,
  customResolver?: (req: Request, payload: AccessTokenPayload) => boolean,
): boolean {
  if (customResolver) {
    return customResolver(req, payload);
  }

  const headerSandbox = req.headers['x-sandbox'];
  const hasSandboxHeader =
    headerSandbox === 'true' || (Array.isArray(headerSandbox) && headerSandbox.includes('true'));

  return payload.sandbox === true || hasSandboxHeader;
}

/**
 * Creates an instance of the `authenticate` middleware with injected dependencies.
 */
export function createAuthenticate(options: AuthenticateOptions = {}): RequestHandler {
  const repository = options.repository ?? authRepository;
  const cache = options.cache ?? userPermissionCache;
  const getSecret = () => options.jwtSecret ?? env.JWT_SECRET;

  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    try {
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        next(
          httpErrors.unauthorized(
            'Token de autenticación no proporcionado o con formato inválido',
            'UNAUTHORIZED',
          ),
        );
        return;
      }

      const token = authHeader.slice(7).trim();
      if (!token) {
        next(httpErrors.unauthorized('Token de autenticación ausente', 'UNAUTHORIZED'));
        return;
      }

      let payload: AccessTokenPayload;
      try {
        payload = verifyAccessToken(token, getSecret());
      } catch {
        next(httpErrors.unauthorized('Token inválido, expirado o manipulado', 'UNAUTHORIZED'));
        return;
      }

      const userId = payload.sub;
      if (!userId) {
        next(httpErrors.unauthorized('Token inválido: sujeto no identificado', 'UNAUTHORIZED'));
        return;
      }

      // Check cache first (RF-HT06-3)
      let cachedUser = cache.get(userId);

      if (!cachedUser) {
        // Query repository (RF-HT06-8: strictly through repository layer, zero direct Prisma)
        const dbUser = await repository.findByIdWithPermissions(userId);
        if (!dbUser) {
          next(httpErrors.unauthorized('Usuario no encontrado', 'UNAUTHORIZED'));
          return;
        }

        cachedUser = dbUser;
        // Cache user data and permissions if active
        if (cachedUser.isActive) {
          cache.set(userId, cachedUser);
        }
      }

      // RF-HT06-5: Comprobación de Usuario Activo
      // If inactive, respond 401 even if access token is still valid.
      // This applies to ALL users, including Admins (RF-HT06-6).
      if (!cachedUser.isActive) {
        cache.invalidate(userId);
        next(
          httpErrors.unauthorized('El usuario se encuentra inactivo o desactivado', 'UNAUTHORIZED'),
        );
        return;
      }

      const isSandbox = resolveSandboxState(req, payload, options.isSandboxActive);

      req.user = {
        ...cachedUser,
        sandbox: isSandbox,
      };

      next();
    } catch (error) {
      next(error);
    }
  };
}

/**
 * Creates an instance of the `requirePermission` middleware factory.
 */
export function createRequirePermission(options: RequirePermissionOptions = {}) {
  return (permissionOrPermissions: string | string[]): RequestHandler => {
    const requiredPermissions = Array.isArray(permissionOrPermissions)
      ? permissionOrPermissions
      : [permissionOrPermissions];

    return (req: Request, _res: Response, next: NextFunction): void => {
      const user = req.user;

      if (!user) {
        next(httpErrors.unauthorized('No autenticado', 'UNAUTHORIZED'));
        return;
      }

      // Defense-in-depth: check active status
      if (!user.isActive) {
        next(
          httpErrors.unauthorized('El usuario se encuentra inactivo o desactivado', 'UNAUTHORIZED'),
        );
        return;
      }

      // RF-HT06-6: Bypass para Admin
      // Si el cargo posee systemRole = "ADMIN", se autoriza sin consultar permisos asignados.
      if (user.role.systemRole === 'ADMIN') {
        next();
        return;
      }

      // RF-HT06-7: Regla Dev y Sandbox
      // Si systemRole = "DEV", sus permisos solo son efectivos con sandbox activo (Ajuste A-6).
      if (user.role.systemRole === 'DEV') {
        const isSandbox = options.isSandboxActive
          ? options.isSandboxActive(req)
          : user.sandbox === true || req.headers['x-sandbox'] === 'true';

        if (!isSandbox) {
          next(
            httpErrors.forbidden(
              'El cargo DEV solo puede operar con el modo sandbox activo',
              'FORBIDDEN',
            ),
          );
          return;
        }
      }

      // RF-HT06-2: Autorización por Permisos (al menos uno si es un arreglo)
      const hasPermission = requiredPermissions.some((permissionKey) =>
        user.permissions.includes(permissionKey),
      );

      if (!hasPermission) {
        next(
          httpErrors.forbidden(
            `No cuentas con los permisos requeridos (${requiredPermissions.join(', ')})`,
            'FORBIDDEN',
          ),
        );
        return;
      }

      next();
    };
  };
}

/** Default authenticate middleware singleton */
export const authenticate: RequestHandler = createAuthenticate();

/** Default requirePermission middleware helper */
export const requirePermission = createRequirePermission();
