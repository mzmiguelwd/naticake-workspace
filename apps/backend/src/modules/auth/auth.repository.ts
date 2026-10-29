import { httpErrors } from '../../shared/errors/app-error.js';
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

export interface RefreshSession {
  id: string;
  user: LoginUser;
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
  findRefreshSession(tokenHash: string): Promise<RefreshSession | null>;
  markLogin(id: string): Promise<void>;
  createRefreshToken(input: { userId: string; tokenHash: string; expiresAt: Date }): Promise<void>;
  rotateRefreshToken(input: {
    refreshTokenId: string;
    tokenHash: string;
    expiresAt: Date;
  }): Promise<void>;
}

export const authRepository: AuthRepository = {
  async findByEmail(email) {
    return prisma.user.findUnique({
      where: { email },
      select: {
        id: true,
        email: true,
        name: true,
        passwordHash: true,
        isActive: true,
        role: {
          select: {
            id: true,
            name: true,
            systemRole: true,
          },
        },
      },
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

  async findRefreshSession(tokenHash) {
    const refreshToken = await prisma.refreshToken.findFirst({
      where: {
        tokenHash,
        revokedAt: null,
        expiresAt: { gt: new Date() },
        user: { isActive: true },
      },
      select: {
        id: true,
        user: {
          select: {
            id: true,
            email: true,
            name: true,
            passwordHash: true,
            isActive: true,
            role: {
              select: { id: true, name: true, systemRole: true },
            },
          },
        },
      },
    });

    return refreshToken;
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

  async rotateRefreshToken(input) {
    await prisma.$transaction(async (tx) => {
      const updated = await tx.refreshToken.updateMany({
        where: {
          id: input.refreshTokenId,
          revokedAt: null,
          expiresAt: { gt: new Date() },
        },
        data: { revokedAt: new Date() },
      });

      if (updated.count !== 1) {
        throw httpErrors.unauthorized('Sesión inválida', 'INVALID_REFRESH_TOKEN');
      }

      const replacement = await tx.refreshToken.create({
        data: {
          userId: (
            await tx.refreshToken.findUniqueOrThrow({
              where: { id: input.refreshTokenId },
              select: { userId: true },
            })
          ).userId,
          tokenHash: input.tokenHash,
          expiresAt: input.expiresAt,
        },
      });

      await tx.refreshToken.update({
        where: { id: input.refreshTokenId },
        data: { replacedById: replacement.id },
      });
    });
  },
};
