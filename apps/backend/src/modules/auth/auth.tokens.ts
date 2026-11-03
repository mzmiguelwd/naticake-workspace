import { createHash, randomBytes } from 'node:crypto';
import jwt, { type JwtPayload } from 'jsonwebtoken';

import type { AuthenticatedUser } from './auth.service.js';

export const ACCESS_TOKEN_TTL_SECONDS = 15 * 60;
export const REFRESH_TOKEN_TTL_SECONDS = 7 * 24 * 60 * 60;

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  email: string;
  role: string;
  systemRole: 'ADMIN' | 'DEV' | null;
  sandbox?: boolean;
}

export interface TokenIssuer {
  createSession(user: AuthenticatedUser, options?: { sandbox?: boolean }): SessionTokens;
}

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function createTokenIssuer(jwtSecret: string): TokenIssuer {
  return {
    createSession(user, options) {
      const payload: Record<string, unknown> = {
        email: user.email,
        role: user.role.name,
        systemRole: user.role.systemRole,
      };

      if (options?.sandbox !== undefined) {
        payload.sandbox = options.sandbox;
      }

      const accessToken = jwt.sign(payload, jwtSecret, {
        algorithm: 'HS256',
        subject: user.id,
        expiresIn: ACCESS_TOKEN_TTL_SECONDS,
        issuer: 'naticake',
        audience: 'naticake-web',
      });

      const refreshToken = randomBytes(64).toString('base64url');

      return {
        accessToken,
        refreshToken,
        refreshExpiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_SECONDS * 1_000),
      };
    },
  };
}

export function verifyAccessToken(token: string, jwtSecret: string): AccessTokenPayload {
  return jwt.verify(token, jwtSecret, {
    algorithms: ['HS256'],
    issuer: 'naticake',
    audience: 'naticake-web',
  }) as AccessTokenPayload;
}
