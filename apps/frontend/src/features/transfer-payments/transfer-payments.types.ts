import type { DeliveryMethod, OrderPaymentStatus, OrderStatus } from '../orders/orders.types';

/** Mirrors PendingProofDto in apps/backend/src/modules/transfer-payments. */
export interface PendingProof {
  id: string;
  /** What the customer owed when they sent it; staff may confirm less. */
  amount: number;
  createdAt: string;
  order: {
    id: string;
    orderNumber: number;
    isTest: boolean;
    status: OrderStatus;
    paymentStatus: OrderPaymentStatus;
    total: number;
    balance: number;
    scheduledFor: string;
    deliveryMethod: DeliveryMethod;
    customerName: string | null;
    /** Null for staff who may not see customers. */
    customerPhone: string | null;
  };
}

export interface ConfirmProofInput {
  amount: number;
  reference?: string;
}
