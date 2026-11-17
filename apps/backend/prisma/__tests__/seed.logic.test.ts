import { describe, expect, it, vi } from 'vitest';

import { seedDatabase, SEED_PERMISSIONS, SEED_ROLES, type SeedClient } from '../seed.logic.js';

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
      upsert: vi.fn(async () => undefined),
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
  initialAdminEmail: 'admin@naticake.test',
  initialAdminPassword: 'UnaClaveSegura2026!',
};

describe('seedDatabase', () => {
  it('is idempotent and creates exactly one Admin across repeated runs', async () => {
    const { prisma, userCreate, getAdminCount } = createSeedHarness();
    const hashPassword = vi.fn(async () => '$argon2id$hashed-password');

    await seedDatabase(prisma, seedConfig, { hashPassword });
    await seedDatabase(prisma, seedConfig, { hashPassword });

    expect(getAdminCount()).toBe(1);
    expect(userCreate).toHaveBeenCalledTimes(1);
    expect(hashPassword).toHaveBeenCalledTimes(1);
    expect(hashPassword).toHaveBeenCalledWith(seedConfig.initialAdminPassword);
    expect(prisma.permission.upsert).toHaveBeenCalledTimes(
      Object.keys(SEED_PERMISSIONS).length * 2,
    );
    expect(prisma.role.upsert).toHaveBeenCalledTimes(SEED_ROLES.length * 2);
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

  it('creates the initial Admin only when no Admin-role user exists', async () => {
    const { prisma, userCreate } = createSeedHarness();

    await seedDatabase(prisma, seedConfig, {
      hashPassword: vi.fn(async () => '$argon2id$test-hash'),
    });

    expect(userCreate).toHaveBeenCalledTimes(1);
    expect(userCreate).toHaveBeenCalledWith({
      data: expect.objectContaining({
        email: seedConfig.initialAdminEmail,
        name: 'Administrador inicial',
        passwordHash: '$argon2id$test-hash',
        isActive: true,
        roleId: 'admin-role-id',
      }),
    });
  });
});
