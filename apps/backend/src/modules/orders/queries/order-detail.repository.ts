import type { OrderStatus, Prisma } from '../../../generated/prisma/client.js';
import type { DataScope } from '../../../shared/context/index.js';
import { prisma } from '../../../shared/db/prisma.js';
import { listSelect } from './order-list.repository.js';
import type { OrderDetailDto } from '../orders.types.js';

const detailSelect = {
  ...listSelect,
  items: {
    select: {
      id: true,
      productId: true,
      quantity: true,
      unitPrice: true,
      lineTotal: true,
      product: { select: { name: true } },
    },
    orderBy: { product: { name: 'asc' } },
  },
  statusHistory: {
    select: {
      id: true,
      fromStatus: true,
      toStatus: true,
      reason: true,
      createdAt: true,
      changedBy: { select: { id: true, name: true } },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
  payments: {
    select: {
      id: true,
      method: true,
      status: true,
      amount: true,
      reference: true,
      createdAt: true,
      confirmedAt: true,
      confirmedBy: { select: { id: true, name: true } },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.OrderSelect;

type OrderDetailRecord = Prisma.OrderGetPayload<{ select: typeof detailSelect }>;

/** Amounts and payments are read but only exposed with financial access (RF-HU11-3). */
function toDetail(record: OrderDetailRecord, includeFinancials: boolean): OrderDetailDto {
  const { customer, items, subtotal, total, deliveryFee, payments, ...order } = record;
  const visible = {
    ...order,
    customerName: customer?.name ?? null,
    items: items.map(({ product, unitPrice, lineTotal, ...item }) => ({
      ...item,
      name: product.name,
      ...(includeFinancials ? { unitPrice: Number(unitPrice), lineTotal: Number(lineTotal) } : {}),
    })),
  };

  if (!includeFinancials) return visible;

  return {
    ...visible,
    subtotal: Number(subtotal),
    total: Number(total),
    deliveryFee: Number(deliveryFee),
    payments: payments.map(({ amount, ...payment }) => ({ ...payment, amount: Number(amount) })),
  };
}

/**
 * `null` when the order does not exist, belongs to the other mode (RN-06)
 * or has a status the caller may not see (RF-HU11-3).
 */
export async function findOrderDetail(
  id: string,
  scope: DataScope,
  includeFinancials: boolean,
  statuses: OrderStatus[] | undefined,
): Promise<OrderDetailDto | null> {
  const order = await prisma.order.findFirst({
    where: { id, isTest: scope.isTest, ...(statuses ? { status: { in: statuses } } : {}) },
    select: detailSelect,
  });

  return order ? toDetail(order, includeFinancials) : null;
}
