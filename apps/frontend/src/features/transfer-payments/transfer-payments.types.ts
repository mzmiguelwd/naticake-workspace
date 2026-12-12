import type { DeliveryMethod, OrderPaymentStatus } from '../orders/orders.types';

/** Mirrors TransferOrderDto in apps/backend/src/modules/transfer-payments. */
export interface TransferOrder {
  orderId: string;
  orderNumber: number;
  isTest: boolean;
  paymentStatus: OrderPaymentStatus;
  total: number;
  balance: number;
  scheduledFor: string;
  deliveryMethod: DeliveryMethod;
  /** Deadline to send the proof; null when the bot did not start a transfer for this order. */
  paymentDueAt: string | null;
  /** Proofs waiting for review, newest first. */
  proofs: { paymentId: string; amount: number; createdAt: string }[];
}

export interface ConfirmTransferInput {
  amount: number;
  reference?: string;
}
