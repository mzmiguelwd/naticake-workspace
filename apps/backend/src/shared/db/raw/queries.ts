import type { Prisma } from '../../../generated/prisma/client.js';

type RawQueryExecutor = Pick<Prisma.TransactionClient, '$queryRaw'>;

export async function pingDatabaseRaw(executor: RawQueryExecutor): Promise<void> {
  await executor.$queryRaw`SELECT 1`;
}

export async function lockAdminRoleForUpdateRaw(executor: RawQueryExecutor): Promise<void> {
  await executor.$queryRaw`
    SELECT "id"
    FROM "roles"
    WHERE "systemRole"::text = 'ADMIN'
    FOR UPDATE
  `;
}

/** Shared by customer creation and TestPhone registration. Hash collisions only serialize work. */
export async function lockPhoneIdentityRaw(
  executor: RawQueryExecutor,
  phone: string,
): Promise<void> {
  await executor.$queryRaw`SELECT pg_advisory_xact_lock(hashtextextended(${phone}, 80408))::text`;
}
