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

export interface AuthRepository {
  findByEmail(email: string): Promise<LoginUser | null>;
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
