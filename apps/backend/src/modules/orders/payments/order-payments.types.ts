import type {
  OrderPaymentStatus,
  OrderStatus,
  PaymentMethod,
} from '../../../generated/prisma/client.js';
import type { DataScope } from '../../../shared/context/index.js';

export type PaymentEntryInput = {
  method: PaymentMethod;
  amount: number;
  reference?: string;
};

export type RecordOrderPaymentsInput = {
  orderId: string;
  payments: PaymentEntryInput[];
  /** Staff member who confirmed it, or null when the payment gateway confirmed it. */
  confirmedById: string | null;
  scope: DataScope;
};

export type RecordedOrderPaymentsDto = {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  isTest: boolean;
  total: number;
  paidAmount: number;
  balance: number;
  paidAt: Date | null;
};

export type RecordPaymentsResult =
  | { status: 'recorded'; data: RecordedOrderPaymentsDto }
  | { status: 'not_found' }
  | { status: 'cancelled' }
  | { status: 'already_paid' }
  | { status: 'exceeds_balance' }
  | { status: 'state_conflict' };

export type SubmitTransferProofInput = {
  orderId: string;
  /** WhatsApp media id of the proof (image or PDF); the file stays in WhatsApp. */
  proofMediaId: string;
  scope: DataScope;
};

export type SubmitTransferProofResult =
  | { status: 'submitted'; paymentId: string; orderNumber: number; amount: number }
  | { status: 'not_found' }
  | { status: 'cancelled' }
  | { status: 'already_paid' }
  | { status: 'state_conflict' };

export type ConfirmTransferInput = {
  orderId: string;
  /** What staff saw in the bank: the balance, or less (partial payment). */
  amount: number;
  reference?: string;
  reviewedById: string;
  /** Stored on the other waiting proofs of the order when this payment completes it. */
  duplicateReason: string;
  scope: DataScope;
};

export type ConfirmTransferResult =
  | {
      status: 'confirmed';
      orderId: string;
      orderNumber: number;
      isFullyPaid: boolean;
      balance: number;
    }
  | { status: 'not_found' }
  | { status: 'cancelled' }
  | { status: 'already_paid' }
  | { status: 'exceeds_balance' }
  | { status: 'state_conflict' };

export type RejectTransferInput = {
  paymentId: string;
  reason: string;
  /** The customer's fresh window to send another proof. */
  newDueAt: Date;
  scope: DataScope;
};

export type RejectTransferResult =
  | { status: 'rejected'; orderId: string; orderNumber: number }
  | { status: 'not_found' }
  | { status: 'already_reviewed' }
  | { status: 'state_conflict' };
