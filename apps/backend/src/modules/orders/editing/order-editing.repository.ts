import type { Prisma } from '../../../generated/prisma/client.js';
import type { DataScope } from '../../../shared/context/index.js';
import { prisma } from '../../../shared/db/prisma.js';
import { isForeignKeyViolation, isTransactionConflict } from '../../../shared/db/prisma-errors.js';
import { findOrCreateCustomerInTransaction } from '../../customers/index.js';
import { ordersErrors } from '../orders.errors.js';
import { ORDER_EDIT_MESSAGES } from './order-editing.rules.js';
import type {
  EditableOrder,
  OrderEditAudit,
  OrderEditData,
  PartialRefundPlan,
} from './order-editing.types.js';

const editableOrderInclude = {
  items: { include: { product: { select: { name: true } } } },
  payments: {
    where: { status: 'CONFIRMED' },
    select: { id: true, amount: true, method: true },
    orderBy: { createdAt: 'desc' },
  },
} satisfies Prisma.OrderInclude;

const updatedOrderInclude = {
  items: { include: { product: { select: { name: true } } } },
} satisfies Prisma.OrderInclude;

export type UpdatedOrder = Prisma.OrderGetPayload<{ include: typeof updatedOrderInclude }>;

/** The writes of one edit, all bound to the same transaction. */
export interface OrderEditUnitOfWork {
  findEditableOrder(orderId: string, scope: DataScope): Promise<EditableOrder | null>;
  /** Current prices of the given products, only the active ones. */
  findActiveProductPrices(productIds: string[]): Promise<Map<string, number>>;
  ensureCustomer(phone: string, name: string | undefined, scope: DataScope): Promise<void>;
  applyRefund(orderId: string, plan: PartialRefundPlan, refundedById: string): Promise<void>;
  saveOrder(orderId: string, data: OrderEditData): Promise<UpdatedOrder>;
  writeAudit(orderId: string, audit: OrderEditAudit): Promise<void>;
}

function unitOfWork(tx: Prisma.TransactionClient): OrderEditUnitOfWork {
  return {
    findEditableOrder: (orderId, scope) =>
      tx.order.findFirst({
        where: { id: orderId, isTest: scope.isTest },
        include: editableOrderInclude,
      }),

    async findActiveProductPrices(productIds) {
      const products = await tx.product.findMany({
        where: { id: { in: [...new Set(productIds)] }, isActive: true },
        select: { id: true, price: true },
      });
      return new Map(products.map((p) => [p.id, Number(p.price)]));
    },

    async ensureCustomer(phone, name, scope) {
      await findOrCreateCustomerInTransaction(tx, phone, name, scope);
    },

    async applyRefund(orderId, plan, refundedById) {
      if (plan.deletePaymentIds.length > 0) {
        await tx.payment.deleteMany({ where: { id: { in: plan.deletePaymentIds } } });
      }
      if (plan.shrinkPayment) {
        await tx.payment.update({
          where: { id: plan.shrinkPayment.id },
          data: { amount: plan.shrinkPayment.nextAmount },
        });
      }
      await tx.payment.create({
        data: {
          orderId,
          method: plan.refundMethod,
          amount: plan.refundAmount,
          status: 'REFUNDED',
          reference: ORDER_EDIT_MESSAGES.refundReference,
          confirmedAt: new Date(),
          confirmedById: refundedById,
        },
      });
    },

    // Never writes Order.status: that belongs to the transitions repository.
    saveOrder: (orderId, { items, ...data }) =>
      tx.order.update({
        where: { id: orderId },
        data: {
          ...data,
          ...(items ? { items: { deleteMany: {}, create: items } } : {}),
        },
        include: updatedOrderInclude,
      }),

    async writeAudit(orderId, audit) {
      await tx.orderAuditLog.create({
        data: {
          orderId,
          action: audit.action,
          reason: audit.reason,
          changes: audit.changes as Prisma.InputJsonValue,
          changedById: audit.changedById,
        },
      });
    },
  };
}

/**
 * Runs one edit in a serializable transaction. A concurrent write becomes a state conflict
 * and a missing event becomes a validation error.
 */
export async function withEditTransaction<T>(
  work: (uow: OrderEditUnitOfWork) => Promise<T>,
): Promise<T> {
  try {
    return await prisma.$transaction((tx) => work(unitOfWork(tx)), {
      isolationLevel: 'Serializable',
    });
  } catch (error) {
    if (isTransactionConflict(error)) throw ordersErrors.stateConflict();
    if (isForeignKeyViolation(error)) {
      throw ordersErrors.invalidOrderEdit(ORDER_EDIT_MESSAGES.eventMissing);
    }
    throw error;
  }
}
