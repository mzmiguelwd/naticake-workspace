import type {
  DeliveryMethod,
  OrderPaymentStatus,
  OrderStatus,
} from '../../generated/prisma/client.js';
import type { ProofMimeType } from './transfer-payments.constants.js';

/** A proof waiting for staff, as the Caja screen lists it. */
export interface PendingProofDto {
  id: string;
  /** What the customer owed when they sent it; staff may confirm less. */
  amount: number;
  createdAt: Date;
  order: {
    id: string;
    orderNumber: number;
    isTest: boolean;
    status: OrderStatus;
    paymentStatus: OrderPaymentStatus;
    total: number;
    balance: number;
    scheduledFor: Date;
    deliveryMethod: DeliveryMethod;
    customerName: string | null;
    /** Only for staff who may see customers (`customers:view`). */
    customerPhone: string | null;
  };
}

/** The file a customer sent, downloaded from WhatsApp. */
export interface DownloadedFile {
  data: Buffer;
  mimeType: string;
}

/** `reply` is what the bot tells the customer. */
export type ReceiveProofResult =
  | { status: 'received'; orderNumber: number; reply: string }
  /** No open order, several, or a failure: a person must look at the chat. */
  | { status: 'needs_person'; reply: string }
  | { status: 'invalid_file'; reply: string };

export interface ProofFile {
  data: Buffer;
  mimeType: ProofMimeType;
}

/** What the bot needs to tell the customer how to pay, or null if the team sends it. */
export interface TransferStart {
  instructions: string;
  dueAt: Date;
}

/** Sends a WhatsApp message about an order to its customer (injected by the bot). */
export type TransferCustomerNotifier = (orderId: string, text: string) => Promise<void>;
