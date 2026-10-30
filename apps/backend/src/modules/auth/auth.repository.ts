import { prisma } from '../../shared/db/prisma.js';

export interface LoginUser {
  id: string;
  email: string;
  name: string;
  passwordHash: string;
  isActive: boolean;
  role: {
    id: string;
    name: string;
    systemRole: 'ADMIN' | 'DEV' | null;
  };
}

/** The user as the session flow needs it: never includes the password hash. */
export type SessionUser = Omit<LoginUser, 'passwordHash'>;

export interface StoredRefreshToken {
  id: string;
  userId: string;
  expiresAt: Date;
  revokedAt: Date | null;
  /** Set only when the token was rotated; revoked-by-logout tokens keep it null. */
  replacedById: string | null;
  user: SessionUser;
}

export interface UserWithPermissions {
  id: string;
  email: string;
  name: string;
  isActive: boolean;
  role: {
    id: string;
    name: string;
    systemRole: 'ADMIN' | 'DEV' | null;
  };
  permissions: string[];
}

export interface AuthRepository {
  findByEmail(email: string): Promise<LoginUser | null>;
  findByIdWithPermissions(userId: string): Promise<UserWithPermissions | null>;
  markLogin(id: string): Promise<void>;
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
  revokeAllForUser(userId: string): Promise<void>;
  revokeByHash(tokenHash: string): Promise<void>;
}

const SESSION_USER_SELECT = {
  id: true,
  email: true,
  name: true,
  isActive: true,
  role: { select: { id: true, name: true, systemRole: true } },
} as const;

export const authRepository: AuthRepository = {
  async findByEmail(email) {
    return prisma.user.findUnique({
      where: { email },
      select: { ...SESSION_USER_SELECT, passwordHash: true },
    });
  },

  async findByIdWithPermissions(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: {
        id: true,
        email: true,
        name: true,
        isActive: true,
        role: {
          select: {
            id: true,
            name: true,
            systemRole: true,
            permissions: {
              select: {
                permissionKey: true,
              },
            },
          },
        },
      },
    });

    if (!user) {
      return null;
    }

    return {
      id: user.id,
      email: user.email,
      name: user.name,
      isActive: user.isActive,
      role: {
        id: user.role.id,
        name: user.role.name,
        systemRole: user.role.systemRole,
      },
      permissions: user.role.permissions.map((p) => p.permissionKey),
    };
  },

  async markLogin(id) {
    await prisma.user.update({
      where: { id },
      data: { lastLoginAt: new Date() },
    });
  },

  async createRefreshToken(input) {
    await prisma.refreshToken.create({
      data: {
        userId: input.userId,
        tokenHash: input.tokenHash,
        expiresAt: input.expiresAt,
      },
    });
  },

  async findRefreshTokenByHash(tokenHash) {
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

  async rotateRefreshToken({ refreshTokenId, userId, tokenHash, expiresAt }) {
    return prisma.$transaction(async (tx) => {
      const now = new Date();
      // The conditional update is the lock: only one concurrent caller can claim the token.
      const claimed = await tx.refreshToken.updateMany({
        where: { id: refreshTokenId, revokedAt: null, expiresAt: { gt: now } },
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
      where: { id, revokedAt: null, expiresAt: { gt: new Date() } },
      select: { id: true },
    });
    return token !== null;
  },

  async revokeAllForUser(userId) {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },

  async revokeByHash(tokenHash) {
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  },
};
