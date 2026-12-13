import type { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import { isTransactionConflict, isUniqueViolation } from '../../shared/db/prisma-errors.js';
import { lockPhoneIdentityRaw } from '../../shared/db/raw/queries.js';
import { IDENTITY_MAX_RETRIES } from './customers.constants.js';
import { customersErrors } from './customers.errors.js';
import type { CustomerIdentitySession } from './customers.types.js';

/**
 * Phone identity: every write that creates a customer or changes a phone holds a PostgreSQL
 * advisory lock on the phone (shared with test-phones), so concurrent requests never create
 * duplicates or mix live and test customers.
 */

export const customerSelect = {
  phone: true,
  name: true,
  isTest: true,
  createdAt: true,
  updatedAt: true,
  firstOrderAt: true,
  lastOrderAt: true,
  totalOrders: true,
} satisfies Prisma.CustomerSelect;

function createIdentitySession(
  tx: Prisma.TransactionClient,
  phone: string,
): CustomerIdentitySession {
  return {
    find: () =>
      tx.customer.findUnique({
        where: { phone },
        select: customerSelect,
      }),

    isTestPhone: async () =>
      (await tx.testPhone.findUnique({
        where: { phone },
        select: { phone: true },
      })) !== null,

    create: (name, isTest) =>
      tx.customer.create({
        data: { phone, name, isTest },
        select: customerSelect,
      }),

    assignName: async (name) => {
      await tx.customer.updateMany({
        where: { phone, name: null },
        data: { name },
      });

      return tx.customer.findUniqueOrThrow({
        where: { phone },
        select: customerSelect,
      });
    },
  };
}

/**
 * Reuses an existing transaction while holding the phone identity lock.
 * The caller owns the transaction and is responsible for retries.
 */
export async function withPhoneIdentityInTransaction<T>(
  tx: Prisma.TransactionClient,
  phone: string,
  operation: (session: CustomerIdentitySession) => Promise<T>,
): Promise<T> {
  await lockPhoneIdentityRaw(tx, phone);

  return operation(createIdentitySession(tx, phone));
}

/**
 * Runs `operation` in a transaction holding an advisory lock on the phone, so two concurrent
 * requests for the same new phone create a single customer. A writer outside the
 * lock can still win the race, so unique violations and transaction conflicts are retried.
 */
export function withPhoneIdentity<T>(
  phone: string,
  operation: (session: CustomerIdentitySession) => Promise<T>,
): Promise<T> {
  const run = async (attempt: number): Promise<T> => {
    try {
      return await prisma.$transaction(
        (tx) => withPhoneIdentityInTransaction(tx, phone, operation),
        { isolationLevel: 'ReadCommitted' },
      );
    } catch (error) {
      if (!isUniqueViolation(error) && !isTransactionConflict(error)) throw error;
      if (attempt >= IDENTITY_MAX_RETRIES) throw customersErrors.customerConflict();

      return run(attempt + 1);
    }
  };

  return run(0);
}

/** Locks one phone, or both in a stable order (no deadlock) when the phone changes. */
export async function lockCustomerPhones(
  tx: Prisma.TransactionClient,
  currentPhone: string,
  nextPhone?: string,
): Promise<void> {
  if (!nextPhone || nextPhone === currentPhone) {
    await lockPhoneIdentityRaw(tx, currentPhone);
    return;
  }

  const [firstPhone, secondPhone] =
    currentPhone.localeCompare(nextPhone) <= 0
      ? [currentPhone, nextPhone]
      : [nextPhone, currentPhone];

  await lockPhoneIdentityRaw(tx, firstPhone);
  await lockPhoneIdentityRaw(tx, secondPhone);
}
