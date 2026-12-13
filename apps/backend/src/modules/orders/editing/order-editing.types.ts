import type {
  OrderAuditAction,
  OrderPaymentStatus,
  PaymentMethod,
  Prisma,
} from '../../../generated/prisma/client.js';
import type { DataScope } from '../../../shared/context/index.js';
import type { UpdateOrderInput } from './order-editing.schemas.js';

export interface UpdateOrderCommand {
  orderId: string;
  input: UpdateOrderInput;
  editedById: string;
  scope: DataScope;
}

/** The order as the edit reads it: items with names, confirmed payments newest first. */
export type EditableOrder = Prisma.OrderGetPayload<{
  include: {
    items: { include: { product: { select: { name: true } } } };
    payments: {
      where: { status: 'CONFIRMED' };
      select: { id: true; amount: true; method: true };
      orderBy: { createdAt: 'desc' };
    };
  };
}>;

export type ConfirmedPayment = EditableOrder['payments'][number];

export type ResolvedLogistics = {
  deliveryMethod: 'PICKUP' | 'DELIVERY';
  customerPhone: string | null;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  deliveryFee: number;
  scheduledFor: Date;
  eventId: string | null;
};

export type NewOrderItemData = {
  productId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

export type ResolvedPricing = {
  currentDiscount: number;
  nextDiscount: number;
  nextDiscountReason: string | null;
  nextTotal: number;
};

/** What to do with the confirmed payments when the new total is below what was paid. */
export type PartialRefundPlan = {
  /** Payments fully consumed by the refund (newest first). */
  deletePaymentIds: string[];
  /** The payment that is only partly consumed, with the amount that remains on it. */
  shrinkPayment: { id: string; nextAmount: number } | null;
  refundAmount: number;
  refundMethod: PaymentMethod;
};

export type AuditDiff = Record<string, { from: unknown; to: unknown }>;

/** Everything written to the order row in one edit (never `status`). */
export type OrderEditData = ResolvedLogistics & {
  subtotal: number;
  discount: number;
  discountReason: string | null;
  total: number;
  paymentStatus: OrderPaymentStatus;
  paidAt: Date | null;
  /** `null` keeps the current items. */
  items: NewOrderItemData[] | null;
};

export type OrderEditAudit = {
  action: OrderAuditAction;
  reason: string | null;
  changes: AuditDiff;
  changedById: string;
};
