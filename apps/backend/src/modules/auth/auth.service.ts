import { verify } from 'argon2';

import {
  ACCESS_TOKEN_TTL_SECONDS,
  DUMMY_PASSWORD_HASH,
  REFRESH_GRACE_WINDOW_MS,
} from './auth.constants.js';
import { authErrors } from './auth.errors.js';
import type { AuthRepository } from './auth.repository.js';
import type { LoginInput } from './auth.schemas.js';
import { hashRefreshToken, type TokenIssuer } from './auth.tokens.js';
import type {
  AuthenticatedUser,
  AuthSession,
  ReuseDetectedEvent,
  SessionUser,
  StoredRefreshToken,
} from './auth.types.js';

export type AuthServiceOptions = {
  /** Clock, injectable so the grace window can be tested without waiting. */
  now?: () => Date;
  /** Called when a revoked refresh token is presented. Must never include secrets. */
  onReuseDetected?: (event: ReuseDetectedEvent) => void;
};

export interface AuthService {
  login(input: LoginInput): Promise<AuthSession>;
  refresh(refreshToken: string): Promise<AuthSession>;
  /** Revokes the given refresh token. Idempotent: unknown or missing tokens are not an error. */
  logout(refreshToken: string): Promise<void>;
}

function toAuthenticatedUser({ id, username, email, name, role }: SessionUser): AuthenticatedUser {
  return { id, username, email, name, role };
}

export function createAuthService(
  repository: AuthRepository,
  tokenIssuer: TokenIssuer,
  { now = () => new Date(), onReuseDetected }: AuthServiceOptions = {},
): AuthService {
  /** Creates the tokens of a new session and stores the refresh token. */
  async function issueSession(user: AuthenticatedUser): Promise<AuthSession> {
    const tokens = tokenIssuer.createSession(user);

    await repository.createRefreshToken({
      userId: user.id,
      tokenHash: hashRefreshToken(tokens.refreshToken),
      expiresAt: tokens.refreshExpiresAt,
    });

    return {
      accessToken: tokens.accessToken,
      expiresIn: ACCESS_TOKEN_TTL_SECONDS,
      refreshToken: tokens.refreshToken,
      refreshExpiresAt: tokens.refreshExpiresAt,
      user,
    };
  }

  /**
   * Grace only applies to ROTATED tokens whose replacement is still alive. A token revoked by
   * logout or by a previous reuse detection has no replacement and must never be accepted.
   */
  async function isWithinGraceWindow({ revokedAt, replacedById }: StoredRefreshToken) {
    if (revokedAt === null || replacedById === null) return false;
    if (now().getTime() - revokedAt.getTime() > REFRESH_GRACE_WINDOW_MS) return false;

    return repository.isRefreshTokenActive(replacedById);
  }

  function reportReuse(token: StoredRefreshToken): void {
    try {
      onReuseDetected?.({
        userId: token.userId,
        refreshTokenId: token.id,
        reason: token.replacedById === null ? 'revoked_token_presented' : 'rotated_token_reused',
      });
    } catch {
      // Observability must never change the outcome of the request.
    }
  }

  /** A revoked token is either a recent rotation (grace) or reuse (revoke the whole family). */
  async function resolveRevokedToken(token: StoredRefreshToken): Promise<AuthSession> {
    if (await isWithinGraceWindow(token)) return issueSession(toAuthenticatedUser(token.user));

    reportReuse(token);
    // Reuse of a rotated token: assume it leaked and close every session of the user.
    await repository.revokeUserRefreshTokens(token.userId);

    throw authErrors.invalidRefreshToken();
  }

  return {
    async login({ username, password }) {
      const user = await repository.findUserByUsername(username);
      // Always verify, even without a user, so unknown and inactive accounts take similar time.
      const passwordMatches = await verify(user?.passwordHash ?? DUMMY_PASSWORD_HASH, password);

      if (!user || !user.isActive || !passwordMatches) throw authErrors.invalidCredentials();

      const session = await issueSession(toAuthenticatedUser(user));
      await repository.updateLastLoginAt(user.id);

      return session;
    },

    async refresh(refreshToken) {
      if (!refreshToken) throw authErrors.invalidRefreshToken();

      const tokenHash = hashRefreshToken(refreshToken);
      const stored = await repository.findRefreshTokenByHash(tokenHash);

      if (!stored || !stored.user.isActive || stored.expiresAt.getTime() <= now().getTime()) {
        throw authErrors.invalidRefreshToken();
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

      if (rotated) {
        return {
          accessToken: tokens.accessToken,
          expiresIn: ACCESS_TOKEN_TTL_SECONDS,
          refreshToken: tokens.refreshToken,
          refreshExpiresAt: tokens.refreshExpiresAt,
          user,
        };
      }

      // Lost a race against a concurrent refresh: re-read to decide between grace and reuse.
      const current = await repository.findRefreshTokenByHash(tokenHash);
      if (current?.revokedAt == null) throw authErrors.invalidRefreshToken();

      return resolveRevokedToken(current);
    },

    async logout(refreshToken) {
      if (!refreshToken) return;

      await repository.revokeRefreshTokenByHash(hashRefreshToken(refreshToken));
    },
  };
}
