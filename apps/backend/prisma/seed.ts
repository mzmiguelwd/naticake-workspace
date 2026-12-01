import { pathToFileURL } from 'node:url';

import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../src/generated/prisma/client.js';
import { seedDatabase } from './seed.logic.js';

// Idempotent seed: safe to run any number of times, including in production.
// - Permission catalog: every permission in src/shared/permissions/permissions.ts
//   is created or updated. Removed permissions are NOT deleted from the database.
// - Roles: matched by name and created once with their default permissions.
//   Later edits made from the app are never overwritten. Caveat: if a default
//   role is renamed or deleted in the app, the next run creates it again.
// Run with: npm run db:seed --workspace=@naticake/backend

const databaseUrlValue = process.env.DATABASE_URL;
const initialAdminUsernameValue =
  process.env.INITIAL_ADMIN_USERNAME?.trim().toLowerCase() || 'admin';
const initialAdminEmailValue = process.env.INITIAL_ADMIN_EMAIL?.trim().toLowerCase() || null;
const initialAdminPasswordValue = process.env.INITIAL_ADMIN_PASSWORD;

if (!databaseUrlValue) {
  throw new Error('DATABASE_URL is not set. Run: npm run db:seed --workspace=@naticake/backend');
}

if (!initialAdminPasswordValue || initialAdminPasswordValue.length < 12) {
  throw new Error('INITIAL_ADMIN_PASSWORD (at least 12 characters) is required.');
}

const databaseUrl = databaseUrlValue;
const initialAdminUsername = initialAdminUsernameValue;
const initialAdminEmail = initialAdminEmailValue;
const initialAdminPassword = initialAdminPasswordValue;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

export async function runSeed(): Promise<void> {
  console.log(`Seeding database at ${new URL(databaseUrl).host}`);

  const result = await seedDatabase(prisma, {
    initialAdminUsername,
    initialAdminEmail,
    initialAdminPassword,
  });

  console.log(
    `Seed complete: ${result.permissions} permissions, ${result.roles} roles, ${result.admins} admin(s).`,
  );
}

const entryPoint = process.argv[1] ? pathToFileURL(process.argv[1]).href : '';

if (entryPoint === import.meta.url) {
  try {
    await runSeed();
  } catch (error: unknown) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
