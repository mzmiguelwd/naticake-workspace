import { verify } from 'argon2';

import { httpErrors } from '../../shared/errors/app-error.js';
import type { AuthRepository, SessionUser, StoredRefreshToken } from './auth.repository.js';
import type { LoginInput } from './auth.schemas.js';
import {
  ACCESS_TOKEN_TTL_SECONDS,
  hashRefreshToken,
  type SessionTokens,
  type TokenIssuer,
} from './auth.tokens.js';

const INVALID_CREDENTIALS = 'Credenciales inválidas';

/**
 * Two tabs share one refresh cookie, so both can present the same token at once.
 * A token rotated less than this long ago is accepted once more instead of being
 * treated as theft (RF-HU02-7). Trade-off: a stolen token also works inside this
 * window. It is a constant on purpose; it is not worth an environment variable.
 */
export const REFRESH_GRACE_WINDOW_MS = 10_000;

// Keeps unknown and inactive accounts on roughly the same Argon2 timing path.
const DUMMY_PASSWORD_HASH =
  '$argon2id$v=19$m=65536,p=4,t=3$v9eCLr6EeYsq7suBSP73TQ$ylHS73YIabyS/w0LtWljxXdMTJRt+0M5y4qqF9VGIdr0';

export interface AuthenticatedUser {
  id: string;
  email: string;
  name: string;
  role: {
    id: string;
    name: string;
    systemRole: 'ADMIN' | 'DEV' | null;
  };
}

export interface LoginSession {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: AuthenticatedUser;
}

export interface RefreshSessionResult {
  accessToken: string;
  expiresIn: number;
  refreshToken: string;
  refreshExpiresAt: Date;
  user: AuthenticatedUser;
}

export type ReuseReason = 'rotated_token_reused' | 'revoked_token_presented';

export interface ReuseDetectedEvent {
  userId: string;
  refreshTokenId: string;
  reason: ReuseReason;
}

export interface AuthServiceOptions {
  /** Clock, injectable so the grace window can be tested without waiting. */
  now?: () => Date;
  /** Called when a revoked refresh token is presented. Must never include secrets. */
  onReuseDetected?: (event: ReuseDetectedEvent) => void;
}

export interface AuthService {
  login(input: LoginInput): Promise<LoginSession>;
  refresh(refreshToken: string): Promise<RefreshSessionResult>;
  /** Revokes the given refresh token. Idempotent: unknown or missing tokens are not an error. */
  logout(refreshToken: string): Promise<void>;
}

// One response for missing, unknown, expired, revoked and reused tokens: the cause is never revealed.
const invalidRefreshToken = () =>
  httpErrors.unauthorized('INVALID_REFRESH_TOKEN', 'Sesión inválida');

function toAuthenticatedUser(user: SessionUser): AuthenticatedUser {
  return { id: user.id, email: user.email, name: user.name, role: user.role };
}

function toSession(user: AuthenticatedUser, tokens: SessionTokens): LoginSession {
  return {
    accessToken: tokens.accessToken,
    expiresIn: ACCESS_TOKEN_TTL_SECONDS,
    refreshToken: tokens.refreshToken,
    refreshExpiresAt: tokens.refreshExpiresAt,
    user,
  };
}

export function createAuthService(
  repository: AuthRepository,
  tokenIssuer: TokenIssuer,
  { now = () => new Date(), onReuseDetected }: AuthServiceOptions = {},
): AuthService {
  /** A revoked token is either a recent rotation (grace) or reuse (revoke the whole family). */
  async function resolveRevokedToken(token: StoredRefreshToken): Promise<RefreshSessionResult> {
    const { revokedAt, replacedById } = token;

    // Grace only applies to ROTATED tokens whose replacement is still alive. A token revoked by
    // logout or by a previous reuse detection has no replacement and must never be accepted.
    if (
      revokedAt !== null &&
      replacedById !== null &&
      now().getTime() - revokedAt.getTime() <= REFRESH_GRACE_WINDOW_MS &&
      (await repository.isRefreshTokenActive(replacedById))
    ) {
      const user = toAuthenticatedUser(token.user);
      const tokens = tokenIssuer.createSession(user);
      await repository.createRefreshToken({
        userId: token.userId,
        tokenHash: hashRefreshToken(tokens.refreshToken),
        expiresAt: tokens.refreshExpiresAt,
      });
      return toSession(user, tokens);
    }

    try {
      onReuseDetected?.({
        userId: token.userId,
        refreshTokenId: token.id,
        reason: replacedById === null ? 'revoked_token_presented' : 'rotated_token_reused',
      });
    } catch {
      // Observability must never change the outcome of the request.
    }

    // Reuse of a rotated token: assume it leaked and close every session of the user.
    await repository.revokeAllForUser(token.userId);
    throw invalidRefreshToken();
  }

  return {
    async login({ email, password }) {
      const user = await repository.findByEmail(email);
      const passwordMatches = await verify(user?.passwordHash ?? DUMMY_PASSWORD_HASH, password);

      if (!user || !user.isActive || !passwordMatches) {
        throw httpErrors.unauthorized('INVALID_CREDENTIALS', INVALID_CREDENTIALS);
      }

      const authenticatedUser = toAuthenticatedUser(user);
      const tokens = tokenIssuer.createSession(authenticatedUser);

      await repository.markLogin(authenticatedUser.id);
      await repository.createRefreshToken({
        userId: authenticatedUser.id,
        tokenHash: hashRefreshToken(tokens.refreshToken),
        expiresAt: tokens.refreshExpiresAt,
      });

      return toSession(authenticatedUser, tokens);
    },

    async refresh(refreshToken) {
      if (!refreshToken) throw invalidRefreshToken();

      const tokenHash = hashRefreshToken(refreshToken);
      const stored = await repository.findRefreshTokenByHash(tokenHash);
      if (!stored || !stored.user.isActive || stored.expiresAt.getTime() <= now().getTime()) {
        throw invalidRefreshToken();
      }

      if (stored.revokedAt !== null) return resolveRevokedToken(stored);

      const user = toAuthenticatedUser(stored.user);
      const tokens = tokenIssuer.createSession(user);
      const rotated = await repository.rotateRefreshToken({
        refreshTokenId: stored.id,
        userId: stored.userId,
        tokenHash: hashRefreshToken(tokens.refreshToken),
        expiresAt: tokens.refreshExpiresAt,
      });
      if (rotated) return toSession(user, tokens);

      // Lost a race against a concurrent refresh: re-read to decide between grace and reuse.
      const current = await repository.findRefreshTokenByHash(tokenHash);
      if (!current || current.revokedAt === null) throw invalidRefreshToken();
      return resolveRevokedToken(current);
    },

    async logout(refreshToken) {
      if (!refreshToken) return;
      await repository.revokeByHash(hashRefreshToken(refreshToken));
    },
  };
}
