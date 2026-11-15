import { hash } from 'argon2';

import {
  PERMISSION_DESCRIPTIONS,
  PERMISSIONS,
  type PermissionKey,
} from '../src/shared/permissions/permissions.js';
import type { SystemRole } from '../src/generated/prisma/client.js';

export const SEED_PERMISSIONS: Record<string, string> = PERMISSION_DESCRIPTIONS;

export interface SeedRole {
  name: string;
  description: string;
  systemRole?: SystemRole;
  permissions: PermissionKey[];
}

export const SEED_ROLES: SeedRole[] = [
  {
    name: 'Admin',
    description: 'Acceso total. No editable.',
    systemRole: 'ADMIN',
    permissions: [],
  },
  {
    name: 'Dev',
    description: 'Soporte técnico. Solo opera en modo de pruebas.',
    systemRole: 'DEV',
    permissions: [PERMISSIONS.sandboxAccess],
  },
  {
    name: 'Cashier',
    description: 'Atiende el mostrador y confirma pagos.',
    permissions: [
      PERMISSIONS.ordersView,
      PERMISSIONS.ordersCreate,
      PERMISSIONS.ordersCancel,
      PERMISSIONS.ordersDeliver,
      PERMISSIONS.paymentsConfirm,
      PERMISSIONS.customersView,
      PERMISSIONS.chatsView,
      PERMISSIONS.chatsHandoff,
    ],
  },
  {
    name: 'Kitchen',
    description: 'Prepara los pedidos.',
    permissions: [PERMISSIONS.ordersView, PERMISSIONS.ordersAdvanceKitchen],
  },
];

export interface SeedClient {
  permission: {
    upsert(args: unknown): Promise<unknown>;
    count(): Promise<number>;
  };
  role: {
    upsert(args: unknown): Promise<unknown>;
    findUniqueOrThrow(args: unknown): Promise<{ id: string }>;
    count(): Promise<number>;
  };
  user: {
    count(args: unknown): Promise<number>;
    create(args: unknown): Promise<unknown>;
  };
}

export interface SeedConfig {
  initialAdminEmail: string;
  initialAdminPassword: string;
}

export interface SeedDependencies {
  hashPassword?: (password: string) => Promise<string>;
}

export async function seedDatabase(
  prisma: SeedClient,
  config: SeedConfig,
  dependencies: SeedDependencies = {},
): Promise<{ permissions: number; roles: number; admins: number }> {
  const hashPassword = dependencies.hashPassword ?? hash;

  for (const [key, description] of Object.entries(SEED_PERMISSIONS)) {
    await prisma.permission.upsert({
      where: { key },
      create: { key, description },
      update: { description },
    });
  }

  for (const role of SEED_ROLES) {
    const unknown = role.permissions.filter((key) => !(key in SEED_PERMISSIONS));
    if (unknown.length > 0) {
      throw new Error(`Role "${role.name}" uses unknown permissions: ${unknown.join(', ')}`);
    }

    await prisma.role.upsert({
      where: { name: role.name },
      create: {
        name: role.name,
        description: role.description,
        systemRole: role.systemRole,
        permissions: { create: role.permissions.map((permissionKey) => ({ permissionKey })) },
      },
      update: {},
    });
  }

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'Admin' } });
  const existingAdminCount = await prisma.user.count({ where: { roleId: adminRole.id } });

  if (existingAdminCount === 0) {
    await prisma.user.create({
      data: {
        email: config.initialAdminEmail,
        name: 'Administrador inicial',
        passwordHash: await hashPassword(config.initialAdminPassword),
        isActive: true,
        roleId: adminRole.id,
      },
    });
  }

  const [permissions, roles, admins] = await Promise.all([
    prisma.permission.count(),
    prisma.role.count(),
    prisma.user.count({ where: { roleId: adminRole.id } }),
  ]);

  return { permissions, roles, admins };
}
