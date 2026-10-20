import { prisma } from '../../shared/db/prisma.js';

// Data access for the health module.
// Rule: only *.repository.ts files may import Prisma or run raw SQL.

/** Runs a trivial query to confirm the database answers. */
export async function pingDatabase(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
}
