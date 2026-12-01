import type { CookieOptions, Request, Response } from 'express';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { MILLISECONDS_PER_SECOND } from '../../shared/time/time.constants.js';
import {
  REFRESH_COOKIE_NAME,
  REFRESH_COOKIE_PATH,
  REFRESH_TOKEN_TTL_SECONDS,
} from './auth.constants.js';
import { authErrors } from './auth.errors.js';
import { loginSchema } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';
import type { AuthSession } from './auth.types.js';

export type AuthControllerOptions = {
  /** Defaults to true; set to false only in local HTTP development. */
  secureCookies?: boolean;
};

function readRefreshCookie(req: Request): string {
  const value: unknown = req.cookies?.[REFRESH_COOKIE_NAME];

  return typeof value === 'string' ? value : '';
}

export function createAuthController(
  service: AuthService,
  { secureCookies = true }: AuthControllerOptions = {},
) {
  // The browser only deletes a cookie when name, path, secure and sameSite match the ones
  // it was set with, so setting and clearing share this single definition.
  const refreshCookieBase: CookieOptions = {
    httpOnly: true,
    secure: secureCookies,
    sameSite: 'strict',
    path: REFRESH_COOKIE_PATH,
  };

  const refreshCookieSetOptions: CookieOptions = {
    ...refreshCookieBase,
    maxAge: REFRESH_TOKEN_TTL_SECONDS * MILLISECONDS_PER_SECOND,
  };

  function sendSession(res: Response, session: AuthSession): void {
    res.setHeader('Cache-Control', 'no-store');
    res.cookie(REFRESH_COOKIE_NAME, session.refreshToken, refreshCookieSetOptions);
    // The refresh token travels only in the cookie, never in the body.
    res.status(HTTP_STATUS.ok).json({
      accessToken: session.accessToken,
      expiresIn: session.expiresIn,
      user: session.user,
    });
  }

  return {
    async login(req: Request, res: Response): Promise<void> {
      const input = loginSchema.parse(req.body);

      sendSession(res, await service.login(input));
    },

    async refresh(req: Request, res: Response): Promise<void> {
      sendSession(res, await service.refresh(readRefreshCookie(req)));
    },

    async logout(req: Request, res: Response): Promise<void> {
      await service.logout(readRefreshCookie(req));

      res.clearCookie(REFRESH_COOKIE_NAME, refreshCookieBase);
      res.status(HTTP_STATUS.noContent).end();
    },

    /** GET /auth/me: who is calling, their role and effective permissions. */
    me(req: Request, res: Response): void {
      const current = req.user;
      // authenticate always sets req.user; this guards against a route mounted without it.
      if (!current) throw authErrors.unauthenticated();

      res.setHeader('Cache-Control', 'no-store');
      res.status(HTTP_STATUS.ok).json({
        user: {
          id: current.id,
          username: current.username,
          email: current.email,
          name: current.name,
        },
        role: current.role,
        // ADMIN has no permission rows: the server applies a bypass instead.
        permissions: current.permissions,
      });
    },
  };
}

export type AuthController = ReturnType<typeof createAuthController>;
