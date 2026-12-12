import type { Logger } from 'pino';

import type { DataScope } from '../../shared/context/index.js';
import { MINUTE_MS } from '../../shared/time/time.constants.js';
import type {
  ConfirmedTransfer,
  RejectedTransfer,
  SubmitTransferProofResult,
} from '../orders/index.js';
import {
  EXPIRED_CANCEL_REASON,
  PROOF_MIME_TYPES,
  type ProofMimeType,
  TRANSFER_MESSAGES,
} from './transfer-payments.constants.js';
import { transferErrors } from './transfer-payments.errors.js';
import type { TransferPaymentsRepository } from './transfer-payments.repository.js';
import type {
  ProofFile,
  ReceiveProofResult,
  TransferCustomerNotifier,
  TransferOrderDto,
  TransferStart,
  WhatsAppFile,
  WhatsAppMediaDownloader,
} from './transfer-payments.types.js';

/** What the service needs from the orders module (injected, so it is testable without a DB). */
export interface TransferOrdersPort {
  submitTransferProof(input: {
    orderId: string;
    proofMediaId: string;
    scope: DataScope;
  }): Promise<SubmitTransferProofResult>;
  confirmOrderTransfer(input: {
    orderId: string;
    amount: number;
    reference?: string;
    reviewedById: string;
    scope: DataScope;
  }): Promise<ConfirmedTransfer>;
  rejectTransferProof(input: {
    paymentId: string;
    reason: string;
    newDueAt: Date;
    scope: DataScope;
  }): Promise<RejectedTransfer>;
  setPaymentDue(orderId: string, dueAt: Date, isTest: boolean): Promise<void>;
  claimPaymentReminder(orderId: string, isTest: boolean, now: Date): Promise<boolean>;
  /** Cancels an unpaid order whose window ended. Returns false if it could not be cancelled. */
  cancelUnpaid(orderId: string, isTest: boolean, reason: string): Promise<boolean>;
  /** Puts a paid order on the kitchen screen right away. */
  releaseToKitchen(orderId: string): Promise<void>;
}

export interface TransferPaymentsDependencies {
  repository: TransferPaymentsRepository;
  orders: TransferOrdersPort;
  downloadMedia: WhatsAppMediaDownloader;
  notify: TransferCustomerNotifier;
  /** Runs after an order is fully paid from the chat (the bot takes the conversation back). */
  onFullyPaid?: (orderId: string) => Promise<void>;
  getSettings(): Promise<{ paymentWindowMinutes: number; transferInstructions: string | null }>;
  logger: Logger;
  now?: () => Date;
}

const NEEDS_PERSON: ReceiveProofResult = {
  status: 'needs_person',
  reply: TRANSFER_MESSAGES.proofNeedsPerson,
};

/** WhatsApp may add parameters (`image/jpeg; codecs=...`); only images and PDFs are proofs. */
const proofMimeType = (mimeType: string | null): ProofMimeType | null => {
  const base = mimeType?.split(';')[0]?.trim().toLowerCase() ?? '';
  return base in PROOF_MIME_TYPES ? (base as ProofMimeType) : null;
};

export function createTransferPaymentsService(deps: TransferPaymentsDependencies) {
  const now = deps.now ?? (() => new Date());
  const windowMs = async () => (await deps.getSettings()).paymentWindowMinutes * MINUTE_MS;

  /** Notifications never fail the action that caused them: the change is already saved. */
  const notify = async (orderId: string, text: string) => {
    try {
      await deps.notify(orderId, text);
    } catch (error) {
      deps.logger.error({ err: error, orderId }, 'Could not notify the customer about a transfer');
    }
  };

  return {
    /**
     * Opens the window to send the proof. Null when the Admin wrote no instructions: the bot
     * then says the team will send how to pay, and nothing expires on its own.
     */
    async startForOrder(order: { id: string; isTest: boolean }): Promise<TransferStart | null> {
      const { transferInstructions, paymentWindowMinutes } = await deps.getSettings();
      if (!transferInstructions) return null;
      const dueAt = new Date(now().getTime() + paymentWindowMinutes * MINUTE_MS);
      await deps.orders.setPaymentDue(order.id, dueAt, order.isTest);
      return { instructions: transferInstructions, dueAt };
    },

    /**
     * An image or PDF the customer sent. With exactly one open order it is recorded as that
     * order's proof (the file stays in WhatsApp); otherwise a person picks the order in Chats.
     */
    async receiveProof(input: {
      phone: string;
      isTest: boolean;
      file: WhatsAppFile;
    }): Promise<ReceiveProofResult> {
      if (!proofMimeType(input.file.mimeType)) return NEEDS_PERSON;
      const orders = await deps.repository.findOpenOrders(input.phone, input.isTest);
      const [order] = orders;
      if (!order || orders.length > 1) return NEEDS_PERSON;

      let result: SubmitTransferProofResult;
      try {
        result = await deps.orders.submitTransferProof({
          orderId: order.id,
          proofMediaId: input.file.mediaId,
          scope: { isTest: input.isTest },
        });
      } catch (error) {
        // The customer still gets an answer and a person sees the file in Chats.
        deps.logger.error({ err: error, orderId: order.id }, 'Could not record a transfer proof');
        return NEEDS_PERSON;
      }
      if (result.status !== 'submitted') {
        deps.logger.warn({ orderId: order.id, status: result.status }, 'Proof not attached');
        return NEEDS_PERSON;
      }
      return {
        status: 'received',
        orderNumber: result.orderNumber,
        reply: TRANSFER_MESSAGES.proofReceived(result.orderNumber),
      };
    },

    /** The customer's open orders that still owe money, for the chat. */
    async listForSession(sessionId: string, scope: DataScope): Promise<TransferOrderDto[]> {
      const orders = await deps.repository.listForSession(sessionId, scope.isTest);
      if (!orders) throw transferErrors.proofNotFound();
      return orders;
    },

    /** Fetches the proof from WhatsApp for this request only: nothing is kept. */
    async getProofFile(paymentId: string, scope: DataScope): Promise<ProofFile> {
      const mediaId = await deps.repository.findProofMediaId(paymentId, scope.isTest);
      if (!mediaId || !deps.downloadMedia) throw transferErrors.proofNotFound();
      let file: { data: Buffer; mimeType: string };
      try {
        file = await deps.downloadMedia(mediaId);
      } catch (error) {
        throw transferErrors.proofUnavailable(error);
      }
      const mimeType = proofMimeType(file.mimeType);
      if (!mimeType) throw transferErrors.proofNotFound();
      return { data: file.data, mimeType };
    },

    /** Staff saw the money in the bank. A full payment releases the order to the kitchen. */
    async confirm(input: {
      orderId: string;
      amount: number;
      reference?: string;
      reviewedById: string;
      scope: DataScope;
    }): Promise<ConfirmedTransfer> {
      const result = await deps.orders.confirmOrderTransfer(input);
      if (result.isFullyPaid) await deps.orders.releaseToKitchen(result.orderId);
      await notify(
        result.orderId,
        result.isFullyPaid
          ? TRANSFER_MESSAGES.confirmed(result.orderNumber)
          : TRANSFER_MESSAGES.partiallyConfirmed(result.orderNumber, result.balance),
      );
      if (result.isFullyPaid && deps.onFullyPaid) {
        // The payment is saved: handing the chat back is a convenience and never fails it.
        await deps.onFullyPaid(result.orderId).catch((error: unknown) => {
          deps.logger.error({ err: error, orderId: result.orderId }, 'Could not return the chat');
        });
      }
      return result;
    },

    /** The money is not there (or the proof is wrong): the customer gets a fresh window. */
    async reject(input: {
      paymentId: string;
      reason: string;
      scope: DataScope;
    }): Promise<RejectedTransfer> {
      const newDueAt = new Date(now().getTime() + (await windowMs()));
      const result = await deps.orders.rejectTransferProof({ ...input, newDueAt });
      await notify(
        result.orderId,
        TRANSFER_MESSAGES.rejected(result.orderNumber, input.reason, newDueAt),
      );
      return result;
    },

    /** Every minute: one reminder at half the window, then cancel what never got a proof. */
    async runDueJob(): Promise<{ reminded: number; expired: number }> {
      const current = now();
      const remindBefore = new Date(current.getTime() + (await windowMs()) / 2);
      const { toRemind, toExpire } = await deps.repository.findDue(current, remindBefore);
      let reminded = 0;
      let expired = 0;

      for (const order of toRemind) {
        if (await deps.orders.claimPaymentReminder(order.id, order.isTest, current)) {
          await notify(order.id, TRANSFER_MESSAGES.reminder(order.orderNumber, order.paymentDueAt));
          reminded += 1;
        }
      }
      for (const order of toExpire) {
        try {
          if (await deps.orders.cancelUnpaid(order.id, order.isTest, EXPIRED_CANCEL_REASON)) {
            await notify(order.id, TRANSFER_MESSAGES.expired(order.orderNumber));
            expired += 1;
          }
        } catch (error) {
          deps.logger.error({ err: error, orderId: order.id }, 'Could not expire a transfer order');
        }
      }
      return { reminded, expired };
    },
  };
}

export type TransferPaymentsService = ReturnType<typeof createTransferPaymentsService>;
