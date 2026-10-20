import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../src/generated/prisma/client.js';

// Idempotent seed: safe to run any number of times, including in production.
// - Permission catalog: always synced with this file.
// - Roles: created once with default permissions; later edits made from the
//   app are never overwritten.
// Run with: npm run db:seed -w @naticake/backend

// Role names and permission descriptions are shown in the UI, so they stay in Spanish.
const PERMISSIONS: Record<string, string> = {
  'orders:view': 'Ver pedidos',
  'orders:create': 'Crear pedidos',
  'orders:cancel': 'Cancelar pedidos',
  'orders:advance_kitchen': 'Avanzar pedidos en cocina',
  'orders:deliver': 'Marcar pedidos como entregados',
  'orders:view_financials': 'Ver totales y pagos de los pedidos',
  'payments:confirm': 'Confirmar pagos',
  'products:manage': 'Gestionar productos',
  'customers:view': 'Ver clientes',
  'chats:view': 'Ver conversaciones',
  'chats:handoff': 'Tomar el control de una conversación',
  'reports:view': 'Ver reportes',
  'users:manage': 'Gestionar usuarios',
  'roles:manage': 'Gestionar cargos',
  'sandbox:access': 'Acceder al modo de pruebas',
};

interface RoleSeed {
  name: string;
  description: string;
  systemRole?: 'ADMIN' | 'DEV';
  permissions: string[];
}

const ROLES: RoleSeed[] = [
  {
    name: 'Admin',
    description: 'Acceso total. No editable.',
    systemRole: 'ADMIN',
    permissions: [], // ADMIN bypasses permission checks
  },
  {
    name: 'Dev',
    description: 'Soporte técnico. Solo opera en modo de pruebas.',
    systemRole: 'DEV',
    permissions: ['sandbox:access'],
  },
  {
    name: 'Cajero',
    description: 'Atiende el mostrador y confirma pagos.',
    permissions: [
      'orders:view',
      'orders:create',
      'orders:cancel',
      'orders:deliver',
      'payments:confirm',
      'customers:view',
      'chats:view',
      'chats:handoff',
    ],
  },
  {
    name: 'Cocina',
    description: 'Prepara los pedidos.',
    permissions: ['orders:view', 'orders:advance_kitchen'],
  },
];

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL }),
});

async function main(): Promise<void> {
  for (const [key, description] of Object.entries(PERMISSIONS)) {
    await prisma.permission.upsert({
      where: { key },
      create: { key, description },
      update: { description },
    });
  }

  for (const role of ROLES) {
    const unknown = role.permissions.filter((key) => !(key in PERMISSIONS));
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
      update: {}, // never overwrite what an admin edited from the app
    });
  }

  const [permissions, roles] = await Promise.all([prisma.permission.count(), prisma.role.count()]);
  console.log(`Seed complete: ${permissions} permissions, ${roles} roles.`);
}

main()
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  })
  .finally(() => prisma.$disconnect());
