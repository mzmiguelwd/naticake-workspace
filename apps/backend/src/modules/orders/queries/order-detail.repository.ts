import type { OrderStatus, Prisma } from '../../../generated/prisma/client.js';
import type { DataScope } from '../../../shared/context/index.js';
import { prisma } from '../../../shared/db/prisma.js';
import { listSelect } from './order-list.repository.js';
import type { OrderDetailDto } from './order-queries.types.js';

const detailSelect = {
  ...listSelect,
  discount: true,
  discountReason: true,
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
  combos: {
    select: {
      id: true,
      comboId: true,
      comboName: true,
      quantity: true,
      unitDiscount: true,
      totalDiscount: true,
    },
    orderBy: { comboName: 'asc' },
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
  auditLogs: {
    select: {
      id: true,
      action: true,
      reason: true,
      changes: true,
      createdAt: true,
      changedBy: { select: { id: true, name: true } },
    },
    orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
  },
} satisfies Prisma.OrderSelect;

type OrderDetailRecord = Prisma.OrderGetPayload<{ select: typeof detailSelect }>;

const FINANCIAL_AUDIT_KEYS = new Set([
  'total',
  'deliveryFee',
  'discount',
  'discountReason',
  'refund',
]);

function toAuditLogDto(log: OrderDetailRecord['auditLogs'][number], includeFinancials: boolean) {
  const rawChanges = (log.changes ?? {}) as Record<string, { from: unknown; to: unknown }>;
  const changes = includeFinancials
    ? rawChanges
    : Object.fromEntries(
        Object.entries(rawChanges).filter(([key]) => !FINANCIAL_AUDIT_KEYS.has(key)),
      );

  return {
    id: log.id,
    action: log.action,
    reason: log.reason,
    changes,
    createdAt: log.createdAt,
    changedBy: log.changedBy,
  };
}

/** Amounts and payments are read but only exposed with financial access. */
function toDetail(record: OrderDetailRecord, includeFinancials: boolean): OrderDetailDto {
  const {
    customer,
    items,
    combos,
    subtotal,
    discount,
    discountReason,
    total,
    deliveryFee,
    payments,
    auditLogs,
    ...order
  } = record;
  const visible = {
    ...order,
    customerName: customer?.name ?? null,
    items: items.map(({ product, unitPrice, lineTotal, ...item }) => ({
      ...item,
      name: product.name,
      ...(includeFinancials ? { unitPrice: Number(unitPrice), lineTotal: Number(lineTotal) } : {}),
    })),
    combos: combos.map(({ unitDiscount, totalDiscount, ...combo }) => ({
      ...combo,
      ...(includeFinancials
        ? { unitDiscount: Number(unitDiscount), totalDiscount: Number(totalDiscount) }
        : {}),
    })),
    auditLogs: auditLogs
      .filter((log) => includeFinancials || log.action !== 'PAYMENT_VOIDED')
      .map((log) => toAuditLogDto(log, includeFinancials)),
  };

  if (!includeFinancials) return visible;

  return {
    ...visible,
    subtotal: Number(subtotal),
    discount: Number(discount),
    discountReason,
    total: Number(total),
    deliveryFee: Number(deliveryFee),
    payments: payments.map(({ amount, ...payment }) => ({ ...payment, amount: Number(amount) })),
  };
}

/**
 * `null` when the order does not exist, belongs to the other mode
 * or has a status the caller may not see.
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
