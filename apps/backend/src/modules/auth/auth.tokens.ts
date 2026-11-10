import { createHash, randomBytes } from 'node:crypto';

import jwt, { type JwtPayload } from 'jsonwebtoken';

import type { SystemRole } from '../../generated/prisma/client.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_BYTES,
  REFRESH_TOKEN_TTL_SECONDS,
  TOKEN_ALGORITHM,
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
  MILLISECONDS_PER_SECOND,
} from './auth.constants.js';
import type { AuthenticatedUser } from './auth.types.js';

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export interface AccessTokenPayload extends JwtPayload {
  sub: string;
  email: string;
  role: string;
  systemRole: SystemRole | null;
}

export interface TokenIssuer {
  createSession(user: AuthenticatedUser): SessionTokens;
}

const VERIFY_OPTIONS = {
  algorithms: [TOKEN_ALGORITHM],
  issuer: TOKEN_ISSUER,
  audience: TOKEN_AUDIENCE,
} satisfies jwt.VerifyOptions;

export function hashRefreshToken(token: string): string {
  return createHash('sha256').update(token).digest('hex');
}

export function createTokenIssuer(jwtSecret: string): TokenIssuer {
  return {
    createSession(user) {
      const payload = {
        email: user.email,
        role: user.role.name,
        systemRole: user.role.systemRole,
      };

      const accessToken = jwt.sign(payload, jwtSecret, {
        algorithm: TOKEN_ALGORITHM,
        subject: user.id,
        expiresIn: ACCESS_TOKEN_TTL_SECONDS,
        issuer: TOKEN_ISSUER,
        audience: TOKEN_AUDIENCE,
      });

      return {
        accessToken,
        refreshToken: randomBytes(REFRESH_TOKEN_BYTES).toString('base64url'),
        refreshExpiresAt: new Date(
          Date.now() + REFRESH_TOKEN_TTL_SECONDS * MILLISECONDS_PER_SECOND,
        ),
      };
    },
  };
}

export function verifyAccessToken(token: string, jwtSecret: string): AccessTokenPayload {
  return jwt.verify(token, jwtSecret, VERIFY_OPTIONS) as AccessTokenPayload;
}
