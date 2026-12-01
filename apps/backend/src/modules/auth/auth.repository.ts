import { prisma } from '../../shared/db/prisma.js';
import type { LoginUser, StoredRefreshToken, UserWithPermissions } from './auth.types.js';

/**
 * Object with an interface, unlike the function modules of `users`, on purpose:
 * the service and the middleware receive it as a parameter so tests can replace it.
 */
export interface AuthRepository {
  /** `username` must already be normalized (trimmed, lowercase) by the schema. */
  findUserByUsername(username: string): Promise<LoginUser | null>;
  findUserWithPermissions(userId: string): Promise<UserWithPermissions | null>;
  updateLastLoginAt(userId: string): Promise<void>;
  createRefreshToken(input: { userId: string; tokenHash: string; expiresAt: Date }): Promise<void>;
  /** Finds a token by hash whatever its state, so the service can tell reuse from absence. */
  findRefreshTokenByHash(tokenHash: string): Promise<StoredRefreshToken | null>;
  /**
   * Atomically revokes the token and stores its replacement.
   * Returns false when the token was no longer active (lost a race): nothing is written.
   */
  rotateRefreshToken(input: {
    refreshTokenId: string;
    userId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<boolean>;
  isRefreshTokenActive(id: string): Promise<boolean>;
  revokeUserRefreshTokens(userId: string): Promise<void>;
  revokeRefreshTokenByHash(tokenHash: string): Promise<void>;
}

const ROLE_SELECT = { id: true, name: true, systemRole: true } as const;

const SESSION_USER_SELECT = {
  id: true,
  username: true,
  email: true,
  name: true,
  isActive: true,
  role: { select: ROLE_SELECT },
} as const;

/** A token is active while it is not revoked and has not expired. */
const activeTokenFilter = (now: Date) => ({ revokedAt: null, expiresAt: { gt: now } });

export const authRepository: AuthRepository = {
  findUserByUsername(username) {
    return prisma.user.findUnique({
      where: { username },
      select: { ...SESSION_USER_SELECT, passwordHash: true },
    });
  },

  async findUserWithPermissions(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        ...SESSION_USER_SELECT,
        role: {
          select: { ...ROLE_SELECT, permissions: { select: { permissionKey: true } } },
        },
      },
    });

    if (!user) return null;

    const { permissions, ...role } = user.role;

    return { ...user, role, permissions: permissions.map(({ permissionKey }) => permissionKey) };
  },

  async updateLastLoginAt(userId) {
    await prisma.user.update({ where: { id: userId }, data: { lastLoginAt: new Date() } });
  },

  async createRefreshToken({ userId, tokenHash, expiresAt }) {
    await prisma.refreshToken.create({ data: { userId, tokenHash, expiresAt } });
  },

  findRefreshTokenByHash(tokenHash) {
    return prisma.refreshToken.findUnique({
      where: { tokenHash },
      select: {
        id: true,
        userId: true,
        expiresAt: true,
        revokedAt: true,
        replacedById: true,
        user: { select: SESSION_USER_SELECT },
      },
    });
  },

  rotateRefreshToken({ refreshTokenId, userId, tokenHash, expiresAt }) {
    return prisma.$transaction(async (tx) => {
      const now = new Date();

      // The conditional update is the lock: only one concurrent caller can claim the token.
      const claimed = await tx.refreshToken.updateMany({
        where: { id: refreshTokenId, ...activeTokenFilter(now) },
        data: { revokedAt: now },
      });
      if (claimed.count !== 1) return false;

      const replacement = await tx.refreshToken.create({
        data: { userId, tokenHash, expiresAt },
        select: { id: true },
      });
      await tx.refreshToken.update({
        where: { id: refreshTokenId },
        data: { replacedById: replacement.id },
      });

      return true;
    });
  },

  async isRefreshTokenActive(id) {
    const token = await prisma.refreshToken.findFirst({
      where: { id, ...activeTokenFilter(new Date()) },
      select: { id: true },
    });

    return token !== null;
  },

  async revokeUserRefreshTokens(userId) {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async revokeRefreshTokenByHash(tokenHash) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },
};
