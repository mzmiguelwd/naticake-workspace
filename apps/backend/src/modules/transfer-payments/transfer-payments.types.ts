import type { DeliveryMethod, OrderPaymentStatus } from '../../generated/prisma/client.js';
import type { ProofMimeType } from './transfer-payments.constants.js';

/** An open WhatsApp order of the chat's customer that still owes money, with its proofs. */
export interface TransferOrderDto {
  orderId: string;
  orderNumber: number;
  isTest: boolean;
  paymentStatus: OrderPaymentStatus;
  total: number;
  balance: number;
  scheduledFor: Date;
  deliveryMethod: DeliveryMethod;
  /** Deadline to send the proof; null when the bot did not start a transfer for this order. */
  paymentDueAt: Date | null;
  /** Proofs waiting for review, newest first. */
  proofs: { paymentId: string; amount: number; createdAt: Date }[];
}

/** A file the customer sent, as WhatsApp describes it (it stays in WhatsApp). */
export interface WhatsAppFile {
  mediaId: string;
  mimeType: string | null;
}

/** `reply` is what the bot tells the customer. Either way the chat goes to a person. */
export type ReceiveProofResult =
  | { status: 'received'; orderNumber: number; reply: string }
  /** Not a proof, no open order, or several: a person picks the order in the chat. */
  | { status: 'needs_person'; reply: string };

export interface ProofFile {
  data: Buffer;
  mimeType: ProofMimeType;
}

/** Downloads a file from WhatsApp; null when WhatsApp is not configured. */
export type WhatsAppMediaDownloader =
  ((mediaId: string) => Promise<{ data: Buffer; mimeType: string }>) | null;

/** What the bot needs to tell the customer how to pay, or null if the team sends it. */
export interface TransferStart {
  instructions: string;
  dueAt: Date;
}

/** Sends a WhatsApp message about an order to its customer (injected by the bot). */
export type TransferCustomerNotifier = (orderId: string, text: string) => Promise<void>;
