import { verify } from 'argon2';

import { httpErrors } from '../../shared/errors/app-error.js';
import type { AuthRepository } from './auth.repository.js';
import type { LoginInput } from './auth.schemas.js';
import { hashRefreshToken, type TokenIssuer } from './auth.tokens.js';

const INVALID_CREDENTIALS = 'Credenciales inválidas';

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

export interface AuthService {
  login(input: LoginInput): Promise<LoginSession>;
  refresh(refreshToken: string): Promise<RefreshSessionResult>;
}

export function createAuthService(
  repository: AuthRepository,
  tokenIssuer: TokenIssuer,
): AuthService {
  return {
    async login({ email, password }) {
      const user = await repository.findByEmail(email);
      const passwordMatches = await verify(user?.passwordHash ?? DUMMY_PASSWORD_HASH, password);

      if (!user || !user.isActive || !passwordMatches) {
        throw httpErrors.unauthorized(INVALID_CREDENTIALS, 'INVALID_CREDENTIALS');
      }

      const authenticatedUser: AuthenticatedUser = {
        id: user.id,
        email: user.email,
        name: user.name,
        role: user.role,
      };
      const tokens = tokenIssuer.createSession(authenticatedUser);

      await repository.markLogin(authenticatedUser.id);
      await repository.createRefreshToken({
        userId: authenticatedUser.id,
        tokenHash: hashRefreshToken(tokens.refreshToken),
        expiresAt: tokens.refreshExpiresAt,
      });

      return {
        accessToken: tokens.accessToken,
        expiresIn: 15 * 60,
        refreshToken: tokens.refreshToken,
        refreshExpiresAt: tokens.refreshExpiresAt,
        user: authenticatedUser,
      };
    },

    async refresh(refreshToken) {
      if (!refreshToken) {
        throw httpErrors.unauthorized('Sesión inválida', 'INVALID_REFRESH_TOKEN');
      }

      const storedSession = await repository.findRefreshSession(hashRefreshToken(refreshToken));
      if (!storedSession) {
        throw httpErrors.unauthorized('Sesión inválida', 'INVALID_REFRESH_TOKEN');
      }

      const authenticatedUser: AuthenticatedUser = {
        id: storedSession.user.id,
        email: storedSession.user.email,
        name: storedSession.user.name,
        role: storedSession.user.role,
      };
      const tokens = tokenIssuer.createSession(authenticatedUser);

      await repository.rotateRefreshToken({
        refreshTokenId: storedSession.id,
        tokenHash: hashRefreshToken(tokens.refreshToken),
        expiresAt: tokens.refreshExpiresAt,
      });

      return {
        accessToken: tokens.accessToken,
        expiresIn: 15 * 60,
        refreshToken: tokens.refreshToken,
        refreshExpiresAt: tokens.refreshExpiresAt,
        user: authenticatedUser,
      };
    },
  };
}
