import { beforeEach, describe, expect, it, vi } from 'vitest';

const db = vi.hoisted(() => {
  const tx = {
    user: { findUnique: vi.fn(), count: vi.fn(), update: vi.fn() },
    refreshToken: { updateMany: vi.fn() },
  };

  const prisma = {
    user: { findMany: vi.fn(), count: vi.fn(), findUnique: vi.fn(), create: vi.fn() },
    role: { findFirst: vi.fn(), findMany: vi.fn() },
    $transaction: vi.fn(),
  };

  return { tx, prisma, lockAdminRole: vi.fn() };
});

vi.mock('../../../shared/db/prisma.js', () => ({ prisma: db.prisma }));
vi.mock('../../../shared/db/raw/queries.js', () => ({
  lockAdminRoleForUpdateRaw: db.lockAdminRole,
}));
vi.mock('../../../shared/db/prisma-errors.js', () => ({
  isUniqueViolation: (error: unknown) =>
    error instanceof Error && error.message === 'simulated unique violation',
}));

import { USERS_PAGE_SIZE } from '../users.constants.js';
import {
  createUser,
  findAssignableRole,
  findAssignableRoles,
  findUserByEmail,
  findUsers,
  updateUser,
  updateUserStatus,
} from '../users.repository.js';

const USER_ID = 'user-1';

const ASSIGNABLE_ROLE_FILTER = { OR: [{ systemRole: null }, { systemRole: 'ADMIN' }] };

const cashierTarget = { roleId: 'role-cashier', isActive: true, role: { systemRole: null } };
const activeAdminTarget = { roleId: 'role-admin', isActive: true, role: { systemRole: 'ADMIN' } };

beforeEach(() => {
  vi.clearAllMocks();
  db.prisma.$transaction.mockImplementation((callback: (tx: typeof db.tx) => unknown) =>
    callback(db.tx),
  );
  db.tx.user.update.mockResolvedValue({ id: USER_ID });
});

describe('findUsers', () => {
  it('builds the filters and the pagination from the requested page', async () => {
    const listedUser = { id: USER_ID, name: 'Cajero' };
    db.prisma.user.findMany.mockResolvedValue([listedUser]);
    db.prisma.user.count.mockResolvedValue(USERS_PAGE_SIZE + 1);

    await expect(findUsers({ page: 2, roleId: 'role-1', status: 'active' })).resolves.toEqual({
      data: [listedUser],
      pagination: { page: 2, pageSize: USERS_PAGE_SIZE, total: USERS_PAGE_SIZE + 1, totalPages: 2 },
    });

    expect(db.prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { roleId: 'role-1', isActive: true },
        skip: USERS_PAGE_SIZE,
        take: USERS_PAGE_SIZE,
      }),
    );
    expect(db.prisma.user.count).toHaveBeenCalledWith({
      where: { roleId: 'role-1', isActive: true },
    });
  });

  it('maps the inactive status to isActive false and omits absent filters', async () => {
    db.prisma.user.findMany.mockResolvedValue([]);
    db.prisma.user.count.mockResolvedValue(0);

    await findUsers({ page: 1, status: 'inactive' });

    expect(db.prisma.user.count).toHaveBeenCalledWith({ where: { isActive: false } });

    await findUsers({ page: 1 });

    expect(db.prisma.user.count).toHaveBeenLastCalledWith({ where: {} });
  });
});

describe('findUserByEmail', () => {
  it('looks the email up as given: normalization belongs to the schema', async () => {
    db.prisma.user.findUnique.mockResolvedValue(null);

    await findUserByEmail('staff@naticake.test');

    expect(db.prisma.user.findUnique).toHaveBeenCalledWith({
      where: { email: 'staff@naticake.test' },
      select: { id: true },
    });
  });
});

describe('assignable roles', () => {
  it('finds a role only among the assignable ones', async () => {
    db.prisma.role.findFirst.mockResolvedValue({ id: 'role-1' });

    await findAssignableRole('role-1');

    expect(db.prisma.role.findFirst).toHaveBeenCalledWith({
      where: { id: 'role-1', ...ASSIGNABLE_ROLE_FILTER },
      select: { id: true },
    });
  });

  it('lists the assignable roles ordered by name', async () => {
    db.prisma.role.findMany.mockResolvedValue([]);

    await findAssignableRoles();

    expect(db.prisma.role.findMany).toHaveBeenCalledWith({
      where: ASSIGNABLE_ROLE_FILTER,
      select: { id: true, name: true },
      orderBy: { name: 'asc' },
    });
  });
});

describe('createUser', () => {
  it('persists exactly the given data plus the password hash', async () => {
    db.prisma.user.create.mockResolvedValue({ id: USER_ID });

    await createUser(
      { username: 'cajero', name: 'Cajero', email: 'cajero@naticake.test', roleId: 'role-1' },
      'hashed-password',
    );

    expect(db.prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          username: 'cajero',
          name: 'Cajero',
          email: 'cajero@naticake.test',
          roleId: 'role-1',
          passwordHash: 'hashed-password',
        },
      }),
    );
  });

  it('returns email_taken when the database reports a unique violation', async () => {
    db.prisma.user.create.mockRejectedValue(
      Object.assign(new Error('simulated unique violation'), { meta: { target: ['email'] } }),
    );

    const result = await createUser(
      {
        username: 'cajero',
        name: 'Cajero',
        email: 'cajero@naticake.test',
        roleId: 'role-1',
      },
      'hashed-password',
    );

    expect(result).toEqual({ status: 'email_taken' });
  });
});

describe('updateUser', () => {
  it('locks the Admin role before reading the user', async () => {
    db.tx.user.findUnique.mockResolvedValue(cashierTarget);

    await updateUser(USER_ID, { name: 'Nuevo' });

    expect(db.lockAdminRole).toHaveBeenCalledWith(db.tx);
    expect(db.lockAdminRole.mock.invocationCallOrder[0]).toBeLessThan(
      db.tx.user.findUnique.mock.invocationCallOrder[0] ?? 0,
    );
  });

  it('reports a missing user without updating anything', async () => {
    db.tx.user.findUnique.mockResolvedValue(null);

    await expect(updateUser(USER_ID, { name: 'Nuevo' })).resolves.toEqual({ status: 'not_found' });

    expect(db.tx.user.update).not.toHaveBeenCalled();
  });

  it('refuses to move the last active admin to another role', async () => {
    db.tx.user.findUnique.mockResolvedValue(activeAdminTarget);
    db.tx.user.count.mockResolvedValue(1);

    await expect(updateUser(USER_ID, { roleId: 'role-cashier' })).resolves.toEqual({
      status: 'last_admin',
    });

    expect(db.tx.user.update).not.toHaveBeenCalled();
    expect(db.tx.refreshToken.updateMany).not.toHaveBeenCalled();
  });

  it('allows moving an admin when another active admin remains', async () => {
    db.tx.user.findUnique.mockResolvedValue(activeAdminTarget);
    db.tx.user.count.mockResolvedValue(2);

    await expect(updateUser(USER_ID, { roleId: 'role-cashier' })).resolves.toMatchObject({
      status: 'updated',
    });
  });

  it('revokes the active sessions when the role changes', async () => {
    db.tx.user.findUnique.mockResolvedValue(cashierTarget);

    await updateUser(USER_ID, { roleId: 'role-kitchen' });

    expect(db.tx.refreshToken.updateMany).toHaveBeenCalledWith({
      where: { userId: USER_ID, revokedAt: null },
      data: { revokedAt: expect.any(Date) },
    });
  });

  it('keeps the sessions when only the name changes or the role is the same', async () => {
    db.tx.user.findUnique.mockResolvedValue(cashierTarget);

    await updateUser(USER_ID, { name: 'Nuevo' });
    await updateUser(USER_ID, { roleId: cashierTarget.roleId });

    expect(db.tx.refreshToken.updateMany).not.toHaveBeenCalled();
  });
});

describe('updateUserStatus', () => {
  it('reports a missing user', async () => {
    db.tx.user.findUnique.mockResolvedValue(null);

    await expect(updateUserStatus(USER_ID, false)).resolves.toEqual({ status: 'not_found' });
  });

  it('refuses to deactivate the last active admin', async () => {
    db.tx.user.findUnique.mockResolvedValue(activeAdminTarget);
    db.tx.user.count.mockResolvedValue(1);

    await expect(updateUserStatus(USER_ID, false)).resolves.toEqual({ status: 'last_admin' });

    expect(db.tx.user.update).not.toHaveBeenCalled();
  });

  it('deactivates a user and revokes the sessions in the same transaction', async () => {
    db.tx.user.findUnique.mockResolvedValue(cashierTarget);

    await expect(updateUserStatus(USER_ID, false)).resolves.toMatchObject({ status: 'updated' });

    expect(db.tx.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: USER_ID }, data: { isActive: false } }),
    );
    expect(db.tx.refreshToken.updateMany).toHaveBeenCalledOnce();
  });

  it('activates a user without touching the sessions', async () => {
    db.tx.user.findUnique.mockResolvedValue({ ...cashierTarget, isActive: false });

    await updateUserStatus(USER_ID, true);

    expect(db.tx.user.update).toHaveBeenCalledWith(
      expect.objectContaining({ data: { isActive: true } }),
    );
    expect(db.tx.refreshToken.updateMany).not.toHaveBeenCalled();
  });
});
