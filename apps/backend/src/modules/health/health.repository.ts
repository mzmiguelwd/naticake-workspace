import { prisma } from '../../shared/db/prisma.js';
import { pingDatabaseRaw } from '../../shared/db/raw/queries.js';

// Data access for the health module.
// Raw SQL is centralized in shared/db/raw.

/** Runs a trivial query to confirm the database answers. */
export async function pingDatabase(): Promise<void> {
  await pingDatabaseRaw(prisma);
}
