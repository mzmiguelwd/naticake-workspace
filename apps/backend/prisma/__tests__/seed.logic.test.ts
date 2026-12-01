import { describe, expect, it, vi } from 'vitest';

import {
  SEED_PERMISSIONS,
  SEED_ROLES,
  type SeedClient,
  seedDatabase,
  syncRbac,
} from '../seed.logic.js';

function createSeedHarness(initialAdminCount = 0) {
  let adminCount = initialAdminCount;
  const userCreate = vi.fn(async () => {
    adminCount += 1;
  });

  const prisma = {
    permission: {
      upsert: vi.fn(async () => undefined),
      count: vi.fn(async () => Object.keys(SEED_PERMISSIONS).length),
    },
    role: {
      upsert: vi.fn(async (_args: unknown) => undefined),
      findUniqueOrThrow: vi.fn(async () => ({ id: 'admin-role-id' })),
      count: vi.fn(async () => SEED_ROLES.length),
    },
    user: {
      count: vi.fn(async () => adminCount),
      create: userCreate,
    },
  } satisfies SeedClient;

  return { prisma, userCreate, getAdminCount: () => adminCount };
}

const seedConfig = {
  initialAdminUsername: 'admin',
  initialAdminEmail: 'admin@naticake.test',
  initialAdminPassword: 'UnaClaveSegura2026!',
};

describe('syncRbac', () => {
  it('syncs system roles on update without overwriting editable roles', async () => {
    const { prisma } = createSeedHarness();

    const result = await syncRbac(prisma);

    expect(result).toEqual({
      permissions: Object.keys(SEED_PERMISSIONS).length,
      roles: SEED_ROLES.length,
    });
    expect(prisma.permission.upsert).toHaveBeenCalledTimes(Object.keys(SEED_PERMISSIONS).length);
    expect(prisma.role.upsert).toHaveBeenCalledTimes(SEED_ROLES.length);

    const roleUpsertCalls = prisma.role.upsert.mock.calls.map(
      ([args]) => args as { where: { name: string }; update: Record<string, unknown> },
    );

    for (const role of SEED_ROLES) {
      const call = roleUpsertCalls.find((c) => c.where.name === role.name);
      expect(call).toBeDefined();

      if (role.systemRole) {
        expect(call?.update).toHaveProperty('permissions.deleteMany', {});
      } else {
        expect(call?.update).toEqual({});
      }
    }
  });
});

describe('seedDatabase', () => {
  it('is idempotent and creates the initial Admin with expected data once', async () => {
    const { prisma, userCreate, getAdminCount } = createSeedHarness();
    const hashPassword = vi.fn(async () => '$argon2id$hashed-password');

    await seedDatabase(prisma, seedConfig, { hashPassword });
    await seedDatabase(prisma, seedConfig, { hashPassword });

    expect(getAdminCount()).toBe(1);
    expect(userCreate).toHaveBeenCalledTimes(1);
    expect(userCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: seedConfig.initialAdminEmail,
        name: 'Administrador inicial',
        passwordHash: '$argon2id$hashed-password',
        isActive: true,
        roleId: 'admin-role-id',
      }),
    });
    expect(hashPassword).toHaveBeenCalledTimes(1);
    expect(hashPassword).toHaveBeenCalledWith(seedConfig.initialAdminPassword);
  });

  it('does not overwrite or create another Admin when one already exists', async () => {
    const { prisma, userCreate, getAdminCount } = createSeedHarness(1);
    const hashPassword = vi.fn(async () => '$argon2id$hashed-password');

    const result = await seedDatabase(prisma, seedConfig, { hashPassword });

    expect(getAdminCount()).toBe(1);
    expect(result.admins).toBe(1);
    expect(userCreate).not.toHaveBeenCalled();
    expect(hashPassword).not.toHaveBeenCalled();
  });
});
