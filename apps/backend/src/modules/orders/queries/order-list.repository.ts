import type { OrderStatus, Prisma } from '../../../generated/prisma/client.js';
import type { DataScope } from '../../../shared/context/index.js';
import { prisma } from '../../../shared/db/prisma.js';
import { buildPagination } from '../../../shared/http/pagination.js';
import {
  MAX_ORDER_NUMBER,
  ORDERS_PAGE_SIZE,
  POSITIVE_INTEGER_PATTERN,
} from '../orders.constants.js';
import type { ListOrdersQuery, OrderListItemDto, PaginatedOrdersDto } from '../orders.types.js';

/** Shared with the detail query, which extends it. */
export const listSelect = {
  id: true,
  orderNumber: true,
  eventId: true,
  customerPhone: true,
  status: true,
  paymentStatus: true,
  isTest: true,
  isBulkEntry: true,
  deliveryMethod: true,
  deliveryAddress: true,
  deliveryNotes: true,
  scheduledFor: true,
  createdAt: true,
  readyAt: true,
  deliveredAt: true,
  readyNotifiedAt: true,
  subtotal: true,
  discount: true,
  discountReason: true,
  total: true,
  deliveryFee: true,
  customer: { select: { name: true } },
  items: {
    select: { id: true, productId: true, quantity: true, product: { select: { name: true } } },
    orderBy: { product: { name: 'asc' } },
  },
  combos: {
    select: { id: true, comboId: true, comboName: true, quantity: true },
    orderBy: { comboName: 'asc' },
  },
  payments: {
    where: { status: 'CONFIRMED' },
    select: { amount: true },
  },
} satisfies Prisma.OrderSelect;

const LIST_ORDER = [
  { createdAt: 'desc' },
  { orderNumber: 'desc' },
] satisfies Prisma.OrderOrderByWithRelationInput[];

type OrderRecord = Prisma.OrderGetPayload<{ select: typeof listSelect }>;

/** The query already validated by the schema, with the statuses the caller may see. */
export type FindOrdersParams = Omit<ListOrdersQuery, 'status'> & {
  /** `undefined` means every status. */
  statuses: OrderStatus[] | undefined;
};

/** Amounts are read but only exposed when the caller may see them. */
function toListItem(record: OrderRecord, includeFinancials: boolean): OrderListItemDto {
  const { customer, items, payments, subtotal, total, deliveryFee, ...order } = record;
  const visible = {
    ...order,
    customerName: customer?.name ?? null,
    items: items.map(({ product, ...item }) => ({ ...item, name: product.name })),
  };

  if (!includeFinancials) return visible;

  const paidCents = payments.reduce((sum, p) => sum + Math.round(Number(p.amount) * 100), 0);

  return {
    ...visible,
    subtotal: Number(subtotal),
    total: Number(total),
    deliveryFee: Number(deliveryFee),
    paidAmount: paidCents / 100,
  };
}

/** `digits` may be part of a phone number or a whole order number. */
function searchFilter(digits: string): Prisma.OrderWhereInput {
  const conditions: Prisma.OrderWhereInput[] = [{ customerPhone: { contains: digits } }];

  // A longer number would overflow the Int32 column and make the query fail.
  if (POSITIVE_INTEGER_PATTERN.test(digits) && Number(digits) <= MAX_ORDER_NUMBER) {
    conditions.push({ orderNumber: Number(digits) });
  }

  return { OR: conditions };
}

function buildWhere(
  {
    statuses,
    paymentStatus,
    eventId,
    customerPhone,
    deliveryMethod,
    scheduledFrom,
    scheduledTo,
    search,
  }: Omit<FindOrdersParams, 'page'>,
  scope: DataScope,
): Prisma.OrderWhereInput {
  return {
    isTest: scope.isTest,
    ...(statuses ? { status: { in: statuses } } : {}),
    ...(paymentStatus ? { paymentStatus: { in: paymentStatus } } : {}),
    ...(eventId ? { eventId } : {}),
    ...(customerPhone ? { customerPhone } : {}),
    ...(deliveryMethod ? { deliveryMethod } : {}),
    ...(scheduledFrom || scheduledTo
      ? {
          scheduledFor: {
            ...(scheduledFrom ? { gte: scheduledFrom } : {}),
            ...(scheduledTo ? { lte: scheduledTo } : {}),
          },
        }
      : {}),
    ...(search ? searchFilter(search) : {}),
  };
}

/** Orders of the other mode are never listed. */
export async function findOrders(
  { page, ...filters }: FindOrdersParams,
  scope: DataScope,
  includeFinancials: boolean,
): Promise<PaginatedOrdersDto> {
  const where = buildWhere(filters, scope);

  const [orders, total] = await Promise.all([
    prisma.order.findMany({
      where,
      select: listSelect,
      orderBy: LIST_ORDER,
      skip: (page - 1) * ORDERS_PAGE_SIZE,
      take: ORDERS_PAGE_SIZE,
    }),
    prisma.order.count({ where }),
  ]);

  return {
    data: orders.map((order) => toListItem(order, includeFinancials)),
    pagination: buildPagination(page, ORDERS_PAGE_SIZE, total),
  };
}
