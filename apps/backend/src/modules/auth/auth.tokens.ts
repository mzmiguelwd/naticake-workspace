import { createHash, randomBytes } from 'node:crypto';

import jwt from 'jsonwebtoken';
import type { z } from 'zod';

import { MILLISECONDS_PER_SECOND } from '../../shared/time/time.constants.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  REFRESH_TOKEN_BYTES,
  REFRESH_TOKEN_TTL_SECONDS,
  TOKEN_ALGORITHM,
  TOKEN_AUDIENCE,
  TOKEN_ISSUER,
} from './auth.constants.js';
import { accessTokenPayloadSchema } from './auth.schemas.js';
import type { AuthenticatedUser } from './auth.types.js';

export interface SessionTokens {
  accessToken: string;
  refreshToken: string;
  refreshExpiresAt: Date;
}

export type AccessTokenPayload = z.infer<typeof accessTokenPayloadSchema>;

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

export function createTokenIssuer(
  jwtSecret: string,
  now: () => Date = () => new Date(),
): TokenIssuer {
  return {
    createSession(user) {
      const payload = {
        username: user.username,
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
          now().getTime() + REFRESH_TOKEN_TTL_SECONDS * MILLISECONDS_PER_SECOND,
        ),
      };
    },
  };
}

/**
 * Verifies signature, algorithm, issuer, audience and expiry, then the shape of the claims.
 * Throws on any failure; `authenticate` turns every failure into a 401.
 */
export function verifyAccessToken(token: string, jwtSecret: string): AccessTokenPayload {
  return accessTokenPayloadSchema.parse(jwt.verify(token, jwtSecret, VERIFY_OPTIONS));
}
