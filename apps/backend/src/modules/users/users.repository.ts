import { prisma } from '../../shared/db/prisma.js';
import { lockAdminRoleForUpdateRaw } from '../../shared/db/raw/queries.js';

import type {
  CreateUserInput,
  PaginatedUsers,
  UserListFilters,
  UpdateUserInput,
} from './users.types.js';

const PAGE_SIZE = 20;

const userSelect = {
  id: true,
  name: true,
  email: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  role: {
    select: {
      id: true,
      name: true,
      systemRole: true,
    },
  },
} as const;

export async function findUsers(filters: UserListFilters): Promise<PaginatedUsers> {
  const where = {
    ...(filters.roleId ? { roleId: filters.roleId } : {}),
    ...(filters.status ? { isActive: filters.status === 'active' } : {}),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: userSelect,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (filters.page - 1) * PAGE_SIZE,
      take: PAGE_SIZE,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    data: users,
    pagination: {
      page: filters.page,
      pageSize: PAGE_SIZE,
      total,
      totalPages: Math.ceil(total / PAGE_SIZE),
    },
  };
}

export async function findUserByEmail(email: string) {
  return prisma.user.findUnique({
    where: { email: email.trim().toLowerCase() },
    select: userSelect,
  });
}

export async function findAssignableRole(roleId: string) {
  return prisma.role.findFirst({
    where: {
      id: roleId,
      OR: [{ systemRole: null }, { systemRole: 'ADMIN' }],
    },
    select: { id: true, name: true, systemRole: true },
  });
}

export async function listAssignableRoles() {
  return prisma.role.findMany({
    where: { OR: [{ systemRole: null }, { systemRole: 'ADMIN' }] },
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
}

export async function createUser(input: CreateUserInput, passwordHash: string) {
  return prisma.user.create({
    data: {
      name: input.name.trim(),
      email: input.email.trim().toLowerCase(),
      passwordHash,
      roleId: input.roleId,
    },
    select: userSelect,
  });
}

export async function findUserById(id: string) {
  return prisma.user.findUnique({
    where: { id },
    select: userSelect,
  });
}

export type UserMutationResult =
  | { status: 'updated'; user: NonNullable<Awaited<ReturnType<typeof findUserById>>> }
  | { status: 'not_found' }
  | { status: 'last_admin' };

/**
 * Serializa las modificaciones que podrían dejar el sistema sin Admin activo.
 * También revoca sesiones cuando cambia el cargo.
 */
export async function updateUserSafely(
  id: string,
  input: UpdateUserInput,
): Promise<UserMutationResult> {
  return prisma.$transaction(async (tx) => {
    await lockAdminRoleForUpdateRaw(tx);

    const current = await tx.user.findUnique({
      where: { id },
      select: { id: true, roleId: true, isActive: true },
    });

    if (!current) return { status: 'not_found' };

    const changesRole = input.roleId !== undefined && input.roleId !== current.roleId;
    const removesActiveAdmin =
      current.isActive &&
      (
        await tx.role.findUnique({
          where: { id: current.roleId },
          select: { systemRole: true },
        })
      )?.systemRole === 'ADMIN' &&
      changesRole;

    if (removesActiveAdmin) {
      const activeAdmins = await tx.user.count({
        where: {
          isActive: true,
          role: { systemRole: 'ADMIN' },
        },
      });

      if (activeAdmins <= 1) return { status: 'last_admin' };
    }

    const updated = await tx.user.update({
      where: { id },
      data: {
        ...(input.name !== undefined ? { name: input.name.trim() } : {}),
        ...(input.roleId !== undefined ? { roleId: input.roleId } : {}),
      },
      select: userSelect,
    });

    if (changesRole) {
      await tx.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return { status: 'updated', user: updated };
  });
}

/**
 * Activa o desactiva un usuario.
 * La revocación de refresh tokens ocurre dentro de la misma transacción.
 */
export async function updateUserStatusSafely(
  id: string,
  isActive: boolean,
): Promise<UserMutationResult> {
  return prisma.$transaction(async (tx) => {
    await lockAdminRoleForUpdateRaw(tx);

    const current = await tx.user.findUnique({
      where: { id },
      select: {
        id: true,
        roleId: true,
        isActive: true,
        role: { select: { systemRole: true } },
      },
    });

    if (!current) return { status: 'not_found' };

    if (!isActive && current.isActive && current.role.systemRole === 'ADMIN') {
      const activeAdmins = await tx.user.count({
        where: {
          isActive: true,
          role: { systemRole: 'ADMIN' },
        },
      });

      if (activeAdmins <= 1) return { status: 'last_admin' };
    }

    const updated = await tx.user.update({
      where: { id },
      data: { isActive },
      select: userSelect,
    });

    if (!isActive) {
      await tx.refreshToken.updateMany({
        where: { userId: id, revokedAt: null },
        data: { revokedAt: new Date() },
      });
    }

    return { status: 'updated', user: updated };
  });
}
