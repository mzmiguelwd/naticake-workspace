import { hash } from 'argon2';

import type { SystemRole } from '../src/generated/prisma/client.js';
import {
  PERMISSION_DESCRIPTIONS,
  type PermissionKey,
  PERMISSIONS,
} from '../src/shared/permissions/permissions.js';

export const SEED_PERMISSIONS: Record<string, string> = PERMISSION_DESCRIPTIONS;

export interface SeedRole {
  name: string;
  description: string;
  systemRole?: SystemRole;
  permissions: PermissionKey[];
}

const CASHIER_PERMISSIONS: PermissionKey[] = [
  PERMISSIONS.ordersView,
  PERMISSIONS.ordersCreate,
  PERMISSIONS.ordersCancel,
  PERMISSIONS.ordersEdit,
  PERMISSIONS.ordersDeliver,
  // Caja runs the whole cycle from its own view (start, ready, notify, deliver), without Cocina.
  PERMISSIONS.ordersAdvanceKitchen,
  PERMISSIONS.ordersViewFinancials,
  PERMISSIONS.paymentsConfirm,
  PERMISSIONS.paymentsVoid,
  PERMISSIONS.customersView,
  PERMISSIONS.eventsView,
  PERMISSIONS.combosView,
  PERMISSIONS.chatsView,
  PERMISSIONS.chatsHandoff,
  PERMISSIONS.transfersVerify,
];

// Cocina also hands orders over and tells the customer: in a small shop roles overlap.
// No orders:view: the kitchen screen has its own API (kds:view) and the order list is admin only.
const KITCHEN_PERMISSIONS: PermissionKey[] = [
  PERMISSIONS.kdsView,
  PERMISSIONS.ordersAdvanceKitchen,
  PERMISSIONS.ordersDeliver,
  // Either view can answer a customer waiting for a person, and verify a transfer there.
  PERMISSIONS.chatsView,
  PERMISSIONS.chatsHandoff,
  PERMISSIONS.transfersVerify,
];

/**
 * Dev operates everything the counter and the kitchen do, plus financials and reports,
 * but never administers users, roles or the catalog. Its data is isolated by isTest.
 */
const DEV_PERMISSIONS: PermissionKey[] = [
  ...new Set<PermissionKey>([
    ...CASHIER_PERMISSIONS,
    ...KITCHEN_PERMISSIONS,
    PERMISSIONS.customersManage,
    PERMISSIONS.reportsView,
    PERMISSIONS.devAccess,
  ]),
];

export const SEED_ROLES: SeedRole[] = [
  {
    name: 'Admin',
    description: 'Acceso total. No editable.',
    systemRole: 'ADMIN',
    permissions: [],
  },
  {
    name: 'Dev',
    description:
      'Soporte técnico. Opera con todos los permisos operativos, solo con datos de prueba.',
    systemRole: 'DEV',
    permissions: DEV_PERMISSIONS,
  },
  {
    name: 'Cashier',
    description: 'Atiende el mostrador y confirma pagos.',
    permissions: CASHIER_PERMISSIONS,
  },
  {
    name: 'Kitchen',
    description: 'Prepara los pedidos.',
    permissions: KITCHEN_PERMISSIONS,
  },
];

export interface RbacSyncClient {
  permission: {
    upsert(args: unknown): Promise<unknown>;
    count(): Promise<number>;
  };
  role: {
    upsert(args: unknown): Promise<unknown>;
    count(): Promise<number>;
  };
}

export interface SeedClient extends RbacSyncClient {
  role: RbacSyncClient['role'] & {
    findUniqueOrThrow(args: unknown): Promise<{ id: string }>;
  };
  user: {
    count(args: unknown): Promise<number>;
    create(args: unknown): Promise<unknown>;
  };
}

export interface SeedConfig {
  initialAdminUsername: string;
  initialAdminEmail?: string | null;
  initialAdminPassword: string;
}

export interface SeedDependencies {
  hashPassword?: (password: string) => Promise<string>;
}

/**
 * Idempotent RBAC sync: safe to run on every deploy.
 * Upserts permissions and default roles without overwriting editable roles.
 */
export async function syncRbac(
  prisma: RbacSyncClient,
): Promise<{ permissions: number; roles: number }> {
  for (const role of SEED_ROLES) {
    const unknown = role.permissions.filter((key) => !(key in SEED_PERMISSIONS));
    if (unknown.length > 0) {
      throw new Error(`Role "${role.name}" uses unknown permissions: ${unknown.join(', ')}`);
    }
  }

  await Promise.all(
    Object.entries(SEED_PERMISSIONS).map(([key, description]) =>
      prisma.permission.upsert({
        where: { key },
        create: { key, description },
        update: { description },
      }),
    ),
  );

  await Promise.all(
    SEED_ROLES.map((role) => {
      const permissionRows = role.permissions.map((permissionKey) => ({ permissionKey }));

      return prisma.role.upsert({
        where: { name: role.name },
        create: {
          name: role.name,
          description: role.description,
          systemRole: role.systemRole,
          permissions: { create: permissionRows },
        },
        // System roles are not editable from the UI, so the sync keeps them in sync.
        // Editable roles (Cashier, Kitchen) are never overwritten: the Admin owns them.
        update: role.systemRole ? { permissions: { deleteMany: {}, create: permissionRows } } : {},
      });
    }),
  );

  const [permissions, roles] = await Promise.all([prisma.permission.count(), prisma.role.count()]);

  return { permissions, roles };
}

/**
 * Creates the initial Admin user if no Admin exists yet.
 * Intended for explicit one-time bootstrap, never run during CI/CD deploys.
 */
export async function bootstrapAdmin(
  prisma: SeedClient,
  config: SeedConfig,
  dependencies: SeedDependencies = {},
): Promise<{ admins: number }> {
  const hashPassword = dependencies.hashPassword ?? hash;

  const adminRole = await prisma.role.findUniqueOrThrow({ where: { name: 'Admin' } });
  const existingAdminCount = await prisma.user.count({ where: { roleId: adminRole.id } });

  if (existingAdminCount === 0) {
    await prisma.user.create({
      data: {
        username: config.initialAdminUsername,
        email: config.initialAdminEmail ?? null,
        name: 'Administrador inicial',
        passwordHash: await hashPassword(config.initialAdminPassword),
        isActive: true,
        roleId: adminRole.id,
      },
    });
  }

  const admins = await prisma.user.count({ where: { roleId: adminRole.id } });
  return { admins };
}

export async function seedDatabase(
  prisma: SeedClient,
  config: SeedConfig,
  dependencies: SeedDependencies = {},
): Promise<{ permissions: number; roles: number; admins: number }> {
  const { permissions, roles } = await syncRbac(prisma);
  const { admins } = await bootstrapAdmin(prisma, config, dependencies);

  return { permissions, roles, admins };
}
