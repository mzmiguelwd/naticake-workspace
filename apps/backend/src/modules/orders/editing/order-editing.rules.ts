/**
 * Pure rules of an order edit: no database, no I/O. The service applies them inside one
 * serializable transaction (order-editing.service.ts).
 */
import type { OrderAuditAction, OrderPaymentStatus } from '../../../generated/prisma/client.js';
import { fromCents, roundMoney, toCents } from '../../../shared/money/index.js';
import { MIN_DELIVERY_ADDRESS_LENGTH } from '../orders.constants.js';
import { ordersErrors } from '../orders.errors.js';
import type { UpdateOrderInput } from './order-editing.schemas.js';
import type {
  AuditDiff,
  ConfirmedPayment,
  EditableOrder,
  NewOrderItemData,
  PartialRefundPlan,
  ResolvedLogistics,
  ResolvedPricing,
} from './order-editing.types.js';

/** Messages shown to the end user (Spanish). */
export const ORDER_EDIT_MESSAGES = {
  phoneRequired: 'El teléfono del cliente es obligatorio para envíos a domicilio.',
  addressTooShort: `La dirección debe tener al menos ${MIN_DELIVERY_ADDRESS_LENGTH} caracteres.`,
  productUnavailable: 'Uno o más productos no existen o están inactivos.',
  discountAboveSubtotal: 'El descuento no puede superar el subtotal del pedido.',
  totalNotPositive: 'El total del pedido debe ser mayor a cero.',
  eventMissing: 'El evento seleccionado no existe.',
  refundReference: 'Devolución por ajuste de pedido',
} as const;

export function resolvePaymentStatus(total: number, paidAmount: number): OrderPaymentStatus {
  const paidCents = toCents(paidAmount);
  if (paidCents <= 0) return 'UNPAID';
  if (paidCents >= toCents(total)) return 'PAID';
  return 'PARTIALLY_PAID';
}

/** Pickup orders carry no address or notes; otherwise a missing field keeps its value. */
function resolveDeliveryText(
  method: 'PICKUP' | 'DELIVERY',
  incoming: string | null | undefined,
  current: string | null,
): string | null {
  if (method === 'PICKUP') return null;
  return incoming !== undefined ? incoming : current;
}

/** Applies the edit to the logistics fields; a field not sent keeps its current value. */
export function resolveLogistics(
  current: EditableOrder,
  input: UpdateOrderInput,
): ResolvedLogistics {
  const deliveryMethod = input.deliveryMethod ?? current.deliveryMethod;
  const customerPhone =
    input.customerPhone !== undefined ? input.customerPhone : current.customerPhone;
  const deliveryAddress = resolveDeliveryText(
    deliveryMethod,
    input.deliveryAddress,
    current.deliveryAddress,
  );
  const deliveryNotes = resolveDeliveryText(
    deliveryMethod,
    input.deliveryNotes,
    current.deliveryNotes,
  );
  const deliveryFee =
    deliveryMethod === 'PICKUP' ? 0 : (input.deliveryFee ?? Number(current.deliveryFee));
  const scheduledFor = input.scheduledFor ?? current.scheduledFor;
  const eventId = input.eventId !== undefined ? input.eventId : current.eventId;

  if (deliveryMethod === 'DELIVERY') {
    if (!customerPhone) throw ordersErrors.invalidOrderEdit(ORDER_EDIT_MESSAGES.phoneRequired);
    if (!deliveryAddress || deliveryAddress.length < MIN_DELIVERY_ADDRESS_LENGTH) {
      throw ordersErrors.invalidOrderEdit(ORDER_EDIT_MESSAGES.addressTooShort);
    }
  }

  return {
    deliveryMethod,
    customerPhone,
    deliveryAddress,
    deliveryNotes,
    deliveryFee,
    scheduledFor,
    eventId,
  };
}

/** Prices the new items with current product prices. Every product must be active. */
export function priceItems(
  items: NonNullable<UpdateOrderInput['items']>,
  activePrices: ReadonlyMap<string, number>,
): { items: NewOrderItemData[]; subtotal: number } {
  const priced = items.map((item) => {
    const unitPrice = activePrices.get(item.productId);
    if (unitPrice === undefined) {
      throw ordersErrors.invalidOrderEdit(ORDER_EDIT_MESSAGES.productUnavailable);
    }
    return {
      productId: item.productId,
      quantity: item.quantity,
      unitPrice,
      lineTotal: roundMoney(unitPrice * item.quantity),
    };
  });

  return { items: priced, subtotal: roundMoney(priced.reduce((sum, i) => sum + i.lineTotal, 0)) };
}

/** Discount (never above the subtotal) and the new total (always above zero). */
export function resolvePricing(
  current: { discount: unknown; discountReason: string | null },
  input: { discount?: number; discountReason?: string | null },
  subtotal: number,
  deliveryFee: number,
): ResolvedPricing {
  const currentDiscount = Number(current.discount);
  const nextDiscount = input.discount ?? currentDiscount;

  if (toCents(nextDiscount) > toCents(subtotal)) {
    throw ordersErrors.invalidOrderEdit(ORDER_EDIT_MESSAGES.discountAboveSubtotal);
  }

  const nextDiscountReason =
    nextDiscount > 0
      ? input.discountReason !== undefined
        ? input.discountReason
        : current.discountReason
      : null;

  const nextTotal = roundMoney(subtotal - nextDiscount + deliveryFee);
  if (toCents(nextTotal) <= 0) {
    throw ordersErrors.invalidOrderEdit(ORDER_EDIT_MESSAGES.totalNotPositive);
  }

  return { currentDiscount, nextDiscount, nextDiscountReason, nextTotal };
}

/**
 * When the new total is below what was already paid, the difference is refunded: newest
 * payments are consumed first. The edit needs `refundConfirmed` and a `refundMethod`.
 * Returns null when nothing has to be refunded.
 */
export function planPartialRefund(
  confirmedPayments: readonly ConfirmedPayment[],
  nextTotal: number,
  input: Pick<UpdateOrderInput, 'refundConfirmed' | 'refundMethod'>,
): PartialRefundPlan | null {
  const paidCents = confirmedPayments.reduce((sum, p) => sum + toCents(Number(p.amount)), 0);
  const refundCents = paidCents - toCents(nextTotal);
  if (refundCents <= 0) return null;

  if (!input.refundConfirmed || !input.refundMethod) throw ordersErrors.totalBelowPaidAmount();

  let remainingCents = refundCents;
  const deletePaymentIds: string[] = [];
  let shrinkPayment: PartialRefundPlan['shrinkPayment'] = null;

  for (const payment of confirmedPayments) {
    if (remainingCents <= 0) break;
    const paymentCents = toCents(Number(payment.amount));

    if (paymentCents <= remainingCents) {
      deletePaymentIds.push(payment.id);
      remainingCents -= paymentCents;
    } else {
      shrinkPayment = {
        id: payment.id,
        nextAmount: roundMoney(fromCents(paymentCents - remainingCents)),
      };
      remainingCents = 0;
    }
  }

  return {
    deletePaymentIds,
    shrinkPayment,
    refundAmount: roundMoney(fromCents(refundCents)),
    refundMethod: input.refundMethod,
  };
}

/** Only the fields that really changed, with their previous and new values. */
export function buildAuditDiff(
  current: EditableOrder,
  logistics: ResolvedLogistics,
  items: NewOrderItemData[] | null,
  pricing: ResolvedPricing,
  refund: PartialRefundPlan | null,
): AuditDiff {
  const changes: AuditDiff = {};

  if (logistics.customerPhone !== current.customerPhone) {
    changes.customerPhone = { from: current.customerPhone, to: logistics.customerPhone };
  }
  if (logistics.deliveryMethod !== current.deliveryMethod) {
    changes.deliveryMethod = { from: current.deliveryMethod, to: logistics.deliveryMethod };
  }
  if (logistics.deliveryAddress !== current.deliveryAddress) {
    changes.deliveryAddress = { from: current.deliveryAddress, to: logistics.deliveryAddress };
  }
  if (logistics.deliveryNotes !== current.deliveryNotes) {
    changes.deliveryNotes = { from: current.deliveryNotes, to: logistics.deliveryNotes };
  }
  if (toCents(logistics.deliveryFee) !== toCents(Number(current.deliveryFee))) {
    changes.deliveryFee = { from: Number(current.deliveryFee), to: logistics.deliveryFee };
  }
  if (logistics.scheduledFor.getTime() !== current.scheduledFor.getTime()) {
    changes.scheduledFor = {
      from: current.scheduledFor.toISOString(),
      to: logistics.scheduledFor.toISOString(),
    };
  }
  if (logistics.eventId !== current.eventId) {
    changes.eventId = { from: current.eventId, to: logistics.eventId };
  }
  if (items) {
    changes.items = {
      from: current.items.map((i) => ({
        productId: i.productId,
        name: i.product.name,
        quantity: i.quantity,
      })),
      to: items.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    };
  }
  if (toCents(pricing.nextTotal) !== toCents(Number(current.total))) {
    changes.total = { from: Number(current.total), to: pricing.nextTotal };
  }
  if (toCents(pricing.nextDiscount) !== toCents(pricing.currentDiscount)) {
    changes.discount = { from: pricing.currentDiscount, to: pricing.nextDiscount };
  }
  if (pricing.nextDiscountReason !== current.discountReason) {
    changes.discountReason = { from: current.discountReason, to: pricing.nextDiscountReason };
  }
  if (refund) {
    changes.refund = {
      from: null,
      to: { amount: refund.refundAmount, method: refund.refundMethod },
    };
  }

  return changes;
}

/** Changes to items, delivery fee or discount move money; the rest are details. */
export function auditActionFor(changes: AuditDiff): OrderAuditAction {
  return changes.items || changes.deliveryFee || changes.discount
    ? 'ITEMS_UPDATED'
    : 'DETAILS_UPDATED';
}
