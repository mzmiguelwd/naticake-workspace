import { ordersErrors } from '../orders.errors.js';
import { withEditTransaction } from './order-editing.repository.js';
import {
  auditActionFor,
  buildAuditDiff,
  planPartialRefund,
  priceItems,
  resolveLogistics,
  resolvePaymentStatus,
  resolvePricing,
} from './order-editing.rules.js';
import type { NewOrderItemData, UpdateOrderCommand } from './order-editing.types.js';

/** Updates logistics, customer, items and pricing atomically. Never changes Order.status. */
export async function updateOrder({ orderId, input, editedById, scope }: UpdateOrderCommand) {
  return withEditTransaction(async (uow) => {
    const current = await uow.findEditableOrder(orderId, scope);
    if (!current) throw ordersErrors.orderNotFound();
    if (current.status === 'CANCELLED') throw ordersErrors.orderNotEditable();

    const logistics = resolveLogistics(current, input);

    if (
      logistics.customerPhone &&
      (input.customerPhone !== undefined || input.customerName !== undefined)
    ) {
      await uow.ensureCustomer(logistics.customerPhone, input.customerName ?? undefined, scope);
    }

    let items: NewOrderItemData[] | null = null;
    let subtotal = Number(current.subtotal);
    if (input.items) {
      const prices = await uow.findActiveProductPrices(input.items.map((i) => i.productId));
      ({ items, subtotal } = priceItems(input.items, prices));
    }

    const pricing = resolvePricing(current, input, subtotal, logistics.deliveryFee);

    const refund = planPartialRefund(current.payments, pricing.nextTotal, input);
    if (refund) await uow.applyRefund(current.id, refund, editedById);

    const paidAmount = refund
      ? pricing.nextTotal
      : current.payments.reduce((sum, p) => sum + Number(p.amount), 0);
    const paymentStatus = resolvePaymentStatus(pricing.nextTotal, paidAmount);

    const changes = buildAuditDiff(current, logistics, items, pricing, refund);

    const updated = await uow.saveOrder(current.id, {
      ...logistics,
      subtotal,
      discount: pricing.nextDiscount,
      discountReason: pricing.nextDiscountReason,
      total: pricing.nextTotal,
      paymentStatus,
      paidAt: paymentStatus === 'PAID' ? (current.paidAt ?? new Date()) : null,
      items,
    });

    if (Object.keys(changes).length > 0) {
      await uow.writeAudit(current.id, {
        action: auditActionFor(changes),
        reason: input.reason ?? null,
        changes,
        changedById: editedById,
      });
    }

    return updated;
  });
}
