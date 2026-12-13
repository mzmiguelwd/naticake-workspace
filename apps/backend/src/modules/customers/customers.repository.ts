import type { Prisma } from '../../generated/prisma/client.js';
import type { DataScope } from '../../shared/context/index.js';
import { prisma } from '../../shared/db/prisma.js';
import { buildPagination } from '../../shared/http/pagination.js';
import {
  CUSTOMERS_PAGE_SIZE,
  NON_DIGITS,
  PHONE_SEARCH_PATTERN,
  RECENT_ORDERS_LIMIT,
} from './customers.constants.js';
import { customersErrors } from './customers.errors.js';
import { customerSelect, lockCustomerPhones } from './customers.identity.repository.js';
import type {
  CustomerDetailDto,
  CustomerDto,
  CustomerOrderDto,
  PaginatedCustomersDto,
  SearchCustomersQuery,
} from './customers.types.js';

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
      paymentStatus: true,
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

export async function findCustomers(
  { search, page }: SearchCustomersQuery,
  scope: DataScope,
): Promise<PaginatedCustomersDto> {
  const where: Prisma.CustomerWhereInput = { isTest: scope.isTest, ...buildSearchFilter(search) };

  const [customers, total] = await Promise.all([
    prisma.customer.findMany({
      where,
      select: listItemSelect,
      orderBy: CUSTOMER_ORDER,
      skip: (page - 1) * CUSTOMERS_PAGE_SIZE,
      take: CUSTOMERS_PAGE_SIZE,
    }),
    prisma.customer.count({ where }),
  ]);

  if (customers.length === 0) {
    return { data: [], pagination: buildPagination(page, CUSTOMERS_PAGE_SIZE, total) };
  }

  const phones = customers.map((customer) => customer.phone);
  const activeOrdersWhere: Prisma.OrderWhereInput = {
    customerPhone: { in: phones },
    isTest: scope.isTest,
    status: { not: 'CANCELLED' },
  };

  const [activeStats, paidStats, deliveredStats] = await Promise.all([
    prisma.order.groupBy({
      by: ['customerPhone'],
      where: activeOrdersWhere,
      _min: { createdAt: true },
      _max: { createdAt: true },
    }),
    prisma.order.groupBy({
      by: ['customerPhone'],
      where: { ...activeOrdersWhere, paymentStatus: 'PAID' },
      _count: { _all: true },
    }),
    prisma.order.groupBy({
      by: ['customerPhone'],
      where: {
        customerPhone: { in: phones },
        isTest: scope.isTest,
        status: 'DELIVERED',
      },
      _count: { _all: true },
    }),
  ]);

  const activeByPhone = new Map(
    activeStats
      .filter((row): row is typeof row & { customerPhone: string } => row.customerPhone !== null)
      .map((row) => [row.customerPhone, row]),
  );

  const paidByPhone = new Map(
    paidStats
      .filter((row): row is typeof row & { customerPhone: string } => row.customerPhone !== null)
      .map((row) => [row.customerPhone, row._count._all]),
  );

  const deliveredByPhone = new Map(
    deliveredStats
      .filter((row): row is typeof row & { customerPhone: string } => row.customerPhone !== null)
      .map((row) => [row.customerPhone, row._count._all]),
  );

  const data = customers.map((customer) => {
    const active = activeByPhone.get(customer.phone);

    return {
      ...customer,
      totalOrders: paidByPhone.get(customer.phone) ?? 0,
      deliveredOrders: deliveredByPhone.get(customer.phone) ?? 0,
      firstOrderAt: active?._min.createdAt ?? null,
      lastOrderAt: active?._max.createdAt ?? null,
    };
  });

  return { data, pagination: buildPagination(page, CUSTOMERS_PAGE_SIZE, total) };
}

/** A customer of the other mode is reported as missing. */
export async function findCustomerDetail(
  phone: string,
  scope: DataScope,
  includeTotals: boolean,
): Promise<CustomerDetailDto | null> {
  const activeOrdersWhere: Prisma.OrderWhereInput = {
    customerPhone: phone,
    isTest: scope.isTest,
    status: { not: 'CANCELLED' },
  };

  const [customer, activeStats, paidOrdersCount, deliveredOrdersCount, confirmedPayments] =
    await Promise.all([
      prisma.customer.findFirst({
        where: { phone, isTest: scope.isTest },
        select: {
          ...detailSelect,
          orders: {
            ...detailSelect.orders,
            where: { isTest: scope.isTest },
          },
        },
      }),
      prisma.order.aggregate({
        where: activeOrdersWhere,
        _min: { createdAt: true },
        _max: { createdAt: true },
        ...(includeTotals ? { _sum: { total: true } } : {}),
      }),
      prisma.order.count({
        where: { ...activeOrdersWhere, paymentStatus: 'PAID' },
      }),
      prisma.order.count({
        where: { customerPhone: phone, isTest: scope.isTest, status: 'DELIVERED' },
      }),
      includeTotals
        ? prisma.payment.aggregate({
            where: {
              status: 'CONFIRMED',
              order: activeOrdersWhere,
            },
            _sum: { amount: true },
          })
        : Promise.resolve(null),
    ]);

  if (!customer) return null;

  const totalBilled = Number(activeStats._sum?.total ?? 0);
  const totalSpent = Number(confirmedPayments?._sum.amount ?? 0);
  const pendingBalance = Math.max(0, Math.round((totalBilled - totalSpent) * 100) / 100);

  return {
    ...customer,
    totalOrders: paidOrdersCount,
    deliveredOrders: deliveredOrdersCount,
    firstOrderAt: activeStats._min.createdAt,
    lastOrderAt: activeStats._max.createdAt,
    ...(includeTotals ? { totalSpent, pendingBalance } : {}),
    orders: customer.orders.map((order) => toOrderDto(order, includeTotals)),
  };
}

type UpdateCustomerRepoParams = {
  currentPhone: string;
  nextPhone?: string;
  nextName?: string | null;
  reason?: string | null;
  scope: DataScope;
  changedById: string | null;
};

async function assertPhoneAvailable(
  tx: Prisma.TransactionClient,
  nextPhone: string,
  scope: DataScope,
): Promise<void> {
  const collision = await tx.customer.findUnique({
    where: { phone: nextPhone },
    select: { phone: true },
  });
  if (collision) {
    throw customersErrors.phoneAlreadyExists();
  }

  if (scope.isTest) return;

  const isTestPhone = await tx.testPhone.findUnique({
    where: { phone: nextPhone },
    select: { phone: true },
  });
  if (isTestPhone) {
    throw customersErrors.testPhoneConflict();
  }
}

export async function updateCustomerProfile({
  currentPhone,
  nextPhone,
  nextName,
  reason,
  scope,
  changedById,
}: UpdateCustomerRepoParams): Promise<CustomerDto> {
  const isPhoneChanging = nextPhone !== undefined && nextPhone !== currentPhone;

  return prisma.$transaction(async (tx) => {
    await lockCustomerPhones(tx, currentPhone, nextPhone);

    const existing = await tx.customer.findFirst({
      where: { phone: currentPhone, isTest: scope.isTest },
      select: customerSelect,
    });
    if (!existing) {
      throw customersErrors.customerNotFound();
    }

    if (isPhoneChanging) {
      await assertPhoneAvailable(tx, nextPhone, scope);
    }

    const changes: Record<string, { from: string | null; to: string | null }> = {};
    if (isPhoneChanging) {
      changes.phone = { from: existing.phone, to: nextPhone };
    }
    if (nextName !== undefined && nextName !== existing.name) {
      changes.name = { from: existing.name, to: nextName };
    }

    if (Object.keys(changes).length === 0) {
      return existing;
    }

    const updated = await tx.customer.update({
      where: { phone: currentPhone },
      data: {
        ...(isPhoneChanging ? { phone: nextPhone } : {}),
        ...(nextName !== undefined ? { name: nextName } : {}),
      },
      select: customerSelect,
    });

    await tx.customerAuditLog.create({
      data: {
        customerPhone: updated.phone,
        action: isPhoneChanging ? 'PHONE_CHANGED' : 'PROFILE_UPDATED',
        reason: reason ?? null,
        changes,
        changedById,
      },
    });

    return updated;
  });
}
