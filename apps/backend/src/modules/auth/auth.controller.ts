import type { CookieOptions, Request, Response } from 'express';

import { loginSchema } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';
import { REFRESH_TOKEN_TTL_SECONDS } from './auth.tokens.js';

export const REFRESH_COOKIE_NAME = 'refreshToken';

// The browser only deletes a cookie when name, path, secure and sameSite match the ones
// it was set with, so setting and clearing share this single definition.
const REFRESH_COOKIE_BASE: CookieOptions = {
  httpOnly: true,
  secure: true,
  sameSite: 'strict',
  path: '/api/auth',
};

const REFRESH_COOKIE_SET_OPTIONS: CookieOptions = {
  ...REFRESH_COOKIE_BASE,
  maxAge: REFRESH_TOKEN_TTL_SECONDS * 1_000,
};

function readRefreshCookie(req: Request): string {
  const value: unknown = req.cookies?.[REFRESH_COOKIE_NAME];
  return typeof value === 'string' ? value : '';
}

function sendSession(
  res: Response,
  session: {
    accessToken: string;
    expiresIn: number;
    refreshToken: string;
    user: unknown;
  },
): void {
  res.cookie(REFRESH_COOKIE_NAME, session.refreshToken, REFRESH_COOKIE_SET_OPTIONS);
  // The refresh token travels only in the cookie, never in the body.
  res.status(200).json({
    accessToken: session.accessToken,
    expiresIn: session.expiresIn,
    user: session.user,
  });
}

export function createAuthController(service: AuthService) {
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
      res.clearCookie(REFRESH_COOKIE_NAME, REFRESH_COOKIE_BASE);
      res.status(204).end();
    },
  };
}

export type AuthController = ReturnType<typeof createAuthController>;
