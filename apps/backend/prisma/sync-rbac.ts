import { pathToFileURL } from 'node:url';

import { PrismaPg } from '@prisma/adapter-pg';

import { PrismaClient } from '../src/generated/prisma/client.js';
import { syncRbac } from './seed.logic.js';

// Idempotent RBAC sync: safe to run on every deploy (does not touch users).
// Run with: npm run db:sync-rbac --workspace=@naticake/backend

const databaseUrlValue = process.env.DATABASE_URL ?? process.env.DIRECT_URL;

if (!databaseUrlValue) {
  throw new Error(
    'DATABASE_URL or DIRECT_URL is required. Run: npm run db:sync-rbac --workspace=@naticake/backend',
  );
}

const databaseUrl = databaseUrlValue;

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: databaseUrl }),
});

export async function runSyncRbac(): Promise<void> {
  console.log(`Syncing RBAC at ${new URL(databaseUrl).host}`);

  const result = await syncRbac(prisma);

  console.log(`RBAC sync complete: ${result.permissions} permissions, ${result.roles} roles.`);
}

const entryPoint = process.argv[1] ? pathToFileURL(process.argv[1]).href : '';

if (entryPoint === import.meta.url) {
  try {
    await runSyncRbac();
  } catch (error: unknown) {
    console.error(error);
    process.exitCode = 1;
  } finally {
    await prisma.$disconnect();
  }
}
