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
