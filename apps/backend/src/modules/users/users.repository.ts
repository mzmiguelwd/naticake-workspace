import type { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import { isForeignKeyViolation, isUniqueViolation } from '../../shared/db/prisma-errors.js';
import { lockAdminRoleForUpdateRaw } from '../../shared/db/raw/queries.js';
import { buildPagination } from '../../shared/http/pagination.js';
import { USERS_PAGE_SIZE } from './users.constants.js';
import type {
  AssignableRoleDto,
  CreateUserInput,
  PaginatedUsersDto,
  UpdateUserInput,
  UserListFilters,
} from './users.types.js';

const userSelect = {
  id: true,
  username: true,
  name: true,
  email: true,
  isActive: true,
  lastLoginAt: true,
  createdAt: true,
  role: { select: { id: true, name: true, systemRole: true } },
} satisfies Prisma.UserSelect;

/** What is needed to decide whether a change would remove the last active admin. */
const mutationTargetSelect = {
  roleId: true,
  isActive: true,
  role: { select: { systemRole: true } },
} satisfies Prisma.UserSelect;

/** Business activity counters that prevent permanent deletion of a user. */
const deleteTargetSelect = {
  ...mutationTargetSelect,
  _count: {
    select: {
      ordersCreated: true,
      statusChanges: true,
      paymentsReviewed: true,
      voidedPayments: true,
      orderAuditLogs: true,
    },
  },
} satisfies Prisma.UserSelect;

/** Dev is reserved for technical support, so it can never be assigned from the UI. */
const ASSIGNABLE_ROLE_FILTER = {
  OR: [{ systemRole: null }, { systemRole: 'ADMIN' }],
} satisfies Prisma.RoleWhereInput;

const ACTIVE_ADMIN_FILTER = {
  isActive: true,
  role: { systemRole: 'ADMIN' },
} satisfies Prisma.UserWhereInput;

export type UserRecord = Prisma.UserGetPayload<{ select: typeof userSelect }>;

export type UserMutationResult =
  { status: 'updated'; user: UserRecord } | { status: 'not_found' } | { status: 'last_admin' };

export type UpdateUserResult = UserMutationResult | { status: 'email_taken' };

export type DeleteUserResult =
  | { status: 'deleted' }
  | { status: 'not_found' }
  | { status: 'last_admin' }
  | { status: 'dev_protected' }
  | { status: 'has_activity' };

/** Data needed to update a user. The plain password never reaches this layer. */
export type UpdateUserData = Pick<UpdateUserInput, 'name' | 'email' | 'roleId'> & {
  passwordHash?: string;
};

export type CreateUserResult =
  | { status: 'created'; user: UserRecord }
  | { status: 'username_taken' }
  | { status: 'email_taken' };

/** Data needed to persist a user. The plain password never reaches this layer. */
export type CreateUserData = Pick<CreateUserInput, 'name' | 'username' | 'email' | 'roleId'>;

type MutationTarget = Prisma.UserGetPayload<{ select: typeof mutationTargetSelect }>;

const isActiveAdmin = (user: MutationTarget): boolean =>
  user.isActive && user.role.systemRole === 'ADMIN';

async function isLastActiveAdmin(tx: Prisma.TransactionClient): Promise<boolean> {
  const activeAdmins = await tx.user.count({ where: ACTIVE_ADMIN_FILTER });

  return activeAdmins <= 1;
}

async function revokeRefreshTokens(tx: Prisma.TransactionClient, userId: string): Promise<void> {
  await tx.refreshToken.updateMany({
    where: { userId, revokedAt: null },
    data: { revokedAt: new Date() },
  });
}

export async function findUsers(filters: UserListFilters): Promise<PaginatedUsersDto> {
  const where: Prisma.UserWhereInput = {
    ...(filters.roleId ? { roleId: filters.roleId } : {}),
    ...(filters.status ? { isActive: filters.status === 'active' } : {}),
  };

  const [users, total] = await Promise.all([
    prisma.user.findMany({
      where,
      select: userSelect,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      skip: (filters.page - 1) * USERS_PAGE_SIZE,
      take: USERS_PAGE_SIZE,
    }),
    prisma.user.count({ where }),
  ]);

  return {
    data: users,
    pagination: buildPagination(filters.page, USERS_PAGE_SIZE, total),
  };
}

export function findUserById(id: string): Promise<UserRecord | null> {
  return prisma.user.findUnique({
    where: { id },
    select: userSelect,
  });
}

/** `username` must already be normalized (trimmed, lowercase) by the schema. */
export function findUserByUsername(username: string) {
  return prisma.user.findUnique({ where: { username }, select: { id: true } });
}

/** `email` must already be normalized (trimmed, lowercase) by the schema. */
export function findUserByEmail(email: string) {
  return prisma.user.findUnique({ where: { email }, select: { id: true } });
}

export function findAssignableRole(roleId: string) {
  return prisma.role.findFirst({
    where: { id: roleId, ...ASSIGNABLE_ROLE_FILTER },
    select: { id: true },
  });
}

export function findAssignableRoles(): Promise<AssignableRoleDto[]> {
  return prisma.role.findMany({
    where: ASSIGNABLE_ROLE_FILTER,
    select: { id: true, name: true },
    orderBy: { name: 'asc' },
  });
}

/**
 * Persists a user. A duplicate email is a business outcome, not an exception: two concurrent
 * requests can both pass the service's pre-check, so the unique index is the final guard.
 */
export async function createUser(
  data: CreateUserData,
  passwordHash: string,
): Promise<CreateUserResult> {
  try {
    const user = await prisma.user.create({
      data: {
        username: data.username,
        name: data.name,
        email: data.email ?? null,
        roleId: data.roleId,
        passwordHash,
      },
      select: userSelect,
    });

    return { status: 'created', user };
  } catch (error) {
    if (isUniqueViolation(error)) {
      const target = (error as { meta?: { target?: string[] } }).meta?.target;
      if (target?.includes('email')) return { status: 'email_taken' };
      return { status: 'username_taken' };
    }

    throw error;
  }
}

/**
- Changes profile fields, role, and/or password hash. Runs under a lock on the Admin role
- so two concurrent changes cannot leave the system without an active admin.
- Changing the role or password revokes active sessions.
 */
export async function updateUser(id: string, data: UpdateUserData): Promise<UpdateUserResult> {
  try {
    return await prisma.$transaction<UpdateUserResult>(async (tx) => {
      await lockAdminRoleForUpdateRaw(tx);

      const current = await tx.user.findUnique({ where: { id }, select: mutationTargetSelect });
      if (!current) return { status: 'not_found' };

      const changesRole = data.roleId !== undefined && data.roleId !== current.roleId;
      if (changesRole && isActiveAdmin(current) && (await isLastActiveAdmin(tx))) {
        return { status: 'last_admin' };
      }

      const user = await tx.user.update({
        where: { id },
        data: {
          name: data.name,
          email: data.email,
          roleId: data.roleId,
          ...(data.passwordHash ? { passwordHash: data.passwordHash } : {}),
        },
        select: userSelect,
      });

      if (changesRole || data.passwordHash) await revokeRefreshTokens(tx, id);

      return { status: 'updated', user };
    });
  } catch (error) {
    if (isUniqueViolation(error)) return { status: 'email_taken' };

    throw error;
  }
}

/**
 * Activates or deactivates a user under the same Admin lock.
 * Deactivating also revokes the refresh tokens, inside the same transaction.
 */
export function updateUserStatus(id: string, isActive: boolean): Promise<UserMutationResult> {
  return prisma.$transaction<UserMutationResult>(async (tx) => {
    await lockAdminRoleForUpdateRaw(tx);

    const current = await tx.user.findUnique({ where: { id }, select: mutationTargetSelect });
    if (!current) return { status: 'not_found' };

    if (!isActive && isActiveAdmin(current) && (await isLastActiveAdmin(tx))) {
      return { status: 'last_admin' };
    }

    const user = await tx.user.update({ where: { id }, data: { isActive }, select: userSelect });

    if (!isActive) await revokeRefreshTokens(tx, id);

    return { status: 'updated', user };
  });
}

/**
- Deletes a user only if they have no associated records in the database.
- Runs under the Admin lock so concurrent deletes cannot remove the last active admin.
 */
export async function deleteUser(id: string): Promise<DeleteUserResult> {
  try {
    return await prisma.$transaction<DeleteUserResult>(async (tx) => {
      await lockAdminRoleForUpdateRaw(tx);

      const current = await tx.user.findUnique({ where: { id }, select: deleteTargetSelect });
      if (!current) return { status: 'not_found' };
      if (current.role.systemRole === 'DEV') return { status: 'dev_protected' };

      if (isActiveAdmin(current) && (await isLastActiveAdmin(tx))) {
        return { status: 'last_admin' };
      }

      const hasActivity = Object.values(current._count).some((count) => count > 0);
      if (hasActivity) return { status: 'has_activity' };

      await tx.refreshToken.deleteMany({ where: { userId: id } });
      await tx.user.delete({ where: { id } });

      return { status: 'deleted' };
    });
  } catch (error) {
    if (isForeignKeyViolation(error)) return { status: 'has_activity' };

    throw error;
  }
}
