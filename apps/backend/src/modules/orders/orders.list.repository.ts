import type { OrderStatus, Prisma } from '../../generated/prisma/client.js';
import type { DataScope } from '../../shared/context/index.js';
import { prisma } from '../../shared/db/prisma.js';
import { buildPagination } from '../../shared/http/pagination.js';
import { ORDERS_PAGE_SIZE } from './orders.constants.js';
import type { OrderListItemDto, PaginatedOrdersDto } from './orders.types.js';

const listSelect = {
  id: true,
  orderNumber: true,
  customerPhone: true,
  status: true,
  isTest: true,
  deliveryMethod: true,
  deliveryAddress: true,
  deliveryNotes: true,
  scheduledFor: true,
  createdAt: true,
  readyAt: true,
  deliveredAt: true,
  readyNotifiedAt: true,
  subtotal: true,
  total: true,
  deliveryFee: true,
  customer: { select: { name: true } },
  items: {
    select: { id: true, productId: true, quantity: true, product: { select: { name: true } } },
  },
} satisfies Prisma.OrderSelect;

const LIST_ORDER = [
  { scheduledFor: 'asc' },
  { createdAt: 'asc' },
  { orderNumber: 'asc' },
] satisfies Prisma.OrderOrderByWithRelationInput[];

type OrderRecord = Prisma.OrderGetPayload<{ select: typeof listSelect }>;

export type FindOrdersParams = {
  /** `undefined` means every status. */
  statuses: OrderStatus[] | undefined;
  page: number;
};

/** Amounts are read but only exposed when the caller may see them (RF-HU11-3). */
function toListItem(record: OrderRecord, includeFinancials: boolean): OrderListItemDto {
  const { customer, items, subtotal, total, deliveryFee, ...order } = record;
  const visible = {
    ...order,
    customerName: customer.name,
    items: items.map(({ product, ...item }) => ({ ...item, name: product.name })),
  };

  return includeFinancials
    ? {
        ...visible,
        subtotal: Number(subtotal),
        total: Number(total),
        deliveryFee: Number(deliveryFee),
      }
    : visible;
}

/** Orders of the other mode are never listed (RN-06). */
export async function findOrders(
  { statuses, page }: FindOrdersParams,
  scope: DataScope,
  includeFinancials: boolean,
): Promise<PaginatedOrdersDto> {
  const where: Prisma.OrderWhereInput = {
    isTest: scope.isTest,
    ...(statuses ? { status: { in: statuses } } : {}),
  };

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
