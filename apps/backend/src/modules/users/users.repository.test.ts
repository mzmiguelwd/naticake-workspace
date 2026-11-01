import { beforeEach, describe, expect, it, vi } from 'vitest';

const prisma = vi.hoisted(() => ({
  user: {
    findMany: vi.fn(),
    count: vi.fn(),
    findUnique: vi.fn(),
    create: vi.fn(),
  },
  role: {
    findFirst: vi.fn(),
  },
}));

vi.mock('../../shared/db/prisma.js', () => ({ prisma }));

import {
  createUser,
  findAssignableRole,
  findUserByEmail,
  findUsers,
} from './users.repository.js';

beforeEach(() => {
  vi.clearAllMocks();
});

describe('users repository', () => {
  it('builds list filters and pagination from the requested page', async () => {
    const listedUser = {
      id: 'user-1',
      name: 'Cajero',
      email: 'cajero@naticake.test',
      isActive: true,
      lastLoginAt: null,
      createdAt: new Date('2030-01-01T00:00:00.000Z'),
      role: { id: 'role-1', name: 'Cashier', systemRole: null },
    };
    prisma.user.findMany.mockResolvedValue([listedUser]);
    prisma.user.count.mockResolvedValue(21);

    await expect(
      findUsers({ page: 2, roleId: 'role-1', status: 'active' }),
    ).resolves.toEqual({
      data: [listedUser],
      pagination: { page: 2, pageSize: 20, total: 21, totalPages: 2 },
    });

    expect(prisma.user.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { roleId: 'role-1', isActive: true },
        skip: 20,
        take: 20,
      }),
    );
    expect(prisma.user.count).toHaveBeenCalledWith({
      where: { roleId: 'role-1', isActive: true },
    });
  });

  it('normalizes email lookups', async () => {
    prisma.user.findUnique.mockResolvedValue(null);

    await findUserByEmail('  STAFF@NATICake.TEST ');

    expect(prisma.user.findUnique).toHaveBeenCalledWith(
      expect.objectContaining({ where: { email: 'staff@naticake.test' } }),
    );
  });

  it('only returns assignable roles', async () => {
    prisma.role.findFirst.mockResolvedValue({ id: 'role-1', name: 'Cashier', systemRole: null });

    await findAssignableRole('role-1');

    expect(prisma.role.findFirst).toHaveBeenCalledWith({
      where: {
        id: 'role-1',
        OR: [{ systemRole: null }, { systemRole: 'ADMIN' }],
      },
      select: { id: true, name: true, systemRole: true },
    });
  });

  it('normalizes the data passed to user creation', async () => {
    prisma.user.create.mockResolvedValue({ id: 'user-1' });

    await createUser(
      {
        name: '  Cajero ',
        email: ' CAJERO@NATICake.TEST ',
        password: 'ignored-by-repository',
        roleId: 'role-1',
      },
      'hashed-password',
    );

    expect(prisma.user.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: {
          name: 'Cajero',
          email: 'cajero@naticake.test',
          passwordHash: 'hashed-password',
          roleId: 'role-1',
        },
      }),
    );
  });
});