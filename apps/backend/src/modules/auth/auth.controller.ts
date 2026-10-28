import type { Request, Response } from 'express';

import { loginSchema } from './auth.schemas.js';
import type { AuthService } from './auth.service.js';

export function createAuthController(service: AuthService) {
  return {
    async login(req: Request, res: Response): Promise<void> {
      const input = loginSchema.parse(req.body);
      const session = await service.login(input);

      res.cookie('refreshToken', session.refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        path: '/api/auth',
        maxAge: 7 * 24 * 60 * 60 * 1_000,
      });

      res.status(200).json({
        accessToken: session.accessToken,
        expiresIn: session.expiresIn,
        user: session.user,
      });
    },

    async refresh(req: Request, res: Response): Promise<void> {
      const refreshToken = typeof req.cookies.refreshToken === 'string'
        ? req.cookies.refreshToken
        : '';
      const session = await service.refresh(refreshToken);

      res.cookie('refreshToken', session.refreshToken, {
        httpOnly: true,
        secure: true,
        sameSite: 'strict',
        path: '/api/auth',
        maxAge: 7 * 24 * 60 * 60 * 1_000,
      });

      res.status(200).json({
        accessToken: session.accessToken,
        expiresIn: session.expiresIn,
        user: session.user,
      });
    },
  };
}

export type AuthController = ReturnType<typeof createAuthController>;
