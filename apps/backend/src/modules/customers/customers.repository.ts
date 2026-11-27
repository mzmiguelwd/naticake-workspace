import type { Prisma } from '../../generated/prisma/client.js';
import type { DataScope } from '../../shared/context/index.js';
import { prisma } from '../../shared/db/prisma.js';
import { isTransactionConflict, isUniqueViolation } from '../../shared/db/prisma-errors.js';
import { lockPhoneIdentityRaw } from '../../shared/db/raw/queries.js';
import { buildPagination } from '../../shared/http/pagination.js';
import {
  CUSTOMERS_PAGE_SIZE,
  IDENTITY_MAX_RETRIES,
  NON_DIGITS,
  PHONE_SEARCH_PATTERN,
  RECENT_ORDERS_LIMIT,
} from './customers.constants.js';
import { customersErrors } from './customers.errors.js';
import type {
  CustomerDetailDto,
  CustomerIdentitySession,
  CustomerOrderDto,
  PaginatedCustomersDto,
  SearchCustomersQuery,
} from './customers.types.js';

const customerSelect = {
  phone: true,
  name: true,
  isTest: true,
  createdAt: true,
  updatedAt: true,
  firstOrderAt: true,
  lastOrderAt: true,
  totalOrders: true,
} satisfies Prisma.CustomerSelect;

const listItemSelect = {
  phone: true,
  name: true,
  firstOrderAt: true,
  lastOrderAt: true,
  totalOrders: true,
  createdAt: true,
} satisfies Prisma.CustomerSelect;

/** Recent orders of every status: a cancelled order is still part of the history. */
const detailSelect = {
  ...listItemSelect,
  orders: {
    select: {
      id: true,
      orderNumber: true,
      status: true,
      isTest: true,
      createdAt: true,
      total: true,
    },
    orderBy: [{ createdAt: 'desc' }, { orderNumber: 'desc' }],
    take: RECENT_ORDERS_LIMIT,
  },
} satisfies Prisma.CustomerSelect;

const CUSTOMER_ORDER = [
  { createdAt: 'desc' },
  { phone: 'asc' },
] satisfies Prisma.CustomerOrderByWithRelationInput[];

type OrderRecord = Prisma.CustomerGetPayload<{ select: typeof detailSelect }>['orders'][number];

/** A phone-like search is a prefix of the phone; anything else is a name fragment. */
function buildSearchFilter(search: string | undefined): Prisma.CustomerWhereInput {
  if (!search) return {};

  if (PHONE_SEARCH_PATTERN.test(search)) {
    const digits = search.replace(NON_DIGITS, '');
    if (digits.length > 0) return { phone: { startsWith: digits } };
  }

  return { name: { contains: search, mode: 'insensitive' } };
}

/** Totals are read but only exposed when the caller may see them. */
function toOrderDto(order: OrderRecord, includeTotals: boolean): CustomerOrderDto {
  const { total, ...visible } = order;

  return includeTotals ? { ...visible, total: Number(total) } : visible;
}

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

export async function findCustomers(
  { search, page }: SearchCustomersQuery,
  scope: DataScope,
): Promise<PaginatedCustomersDto> {
  const where: Prisma.CustomerWhereInput = { isTest: scope.isTest, ...buildSearchFilter(search) };

  const [data, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      select: listItemSelect,
      orderBy: CUSTOMER_ORDER,
      skip: (page - 1) * CUSTOMERS_PAGE_SIZE,
      take: CUSTOMERS_PAGE_SIZE,
    }),
    prisma.customer.count({ where }),
  ]);

  return { data, pagination: buildPagination(page, CUSTOMERS_PAGE_SIZE, total) };
}

/** A customer of the other mode is reported as missing. */
export async function findCustomerDetail(
  phone: string,
  scope: DataScope,
  includeTotals: boolean,
): Promise<CustomerDetailDto | null> {
  const customer = await prisma.customer.findFirst({
    where: { phone, isTest: scope.isTest },
    select: {
      ...detailSelect,
      orders: {
        ...detailSelect.orders,
        where: { isTest: scope.isTest },
      },
    },
  });
  if (!customer) return null;

  return { ...customer, orders: customer.orders.map((order) => toOrderDto(order, includeTotals)) };
}
