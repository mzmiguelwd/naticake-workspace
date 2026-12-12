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
  /** Storage key of the proof (image or PDF). */
  proofKey: string;
  scope: DataScope;
};

export type SubmitTransferProofResult =
  | { status: 'submitted'; paymentId: string; orderNumber: number; amount: number }
  | { status: 'not_found' }
  | { status: 'cancelled' }
  | { status: 'already_paid' }
  | { status: 'state_conflict' };

export type TransferDecision =
  | { kind: 'confirm'; amount: number; reference?: string }
  /** `newDueAt`: the customer's fresh window to send another proof. */
  | { kind: 'reject'; reason: string; newDueAt: Date };

export type ReviewTransferInput = {
  paymentId: string;
  decision: TransferDecision;
  reviewedById: string;
  /** Stored on the other proofs of the order when this one pays it in full. */
  duplicateReason: string;
  scope: DataScope;
};

export type ReviewTransferResult =
  | {
      status: 'confirmed';
      orderId: string;
      orderNumber: number;
      isFullyPaid: boolean;
      balance: number;
    }
  | { status: 'rejected'; orderId: string; orderNumber: number }
  | { status: 'not_found' }
  | { status: 'already_reviewed' }
  | { status: 'cancelled' }
  | { status: 'already_paid' }
  | { status: 'exceeds_balance' }
  | { status: 'state_conflict' };
