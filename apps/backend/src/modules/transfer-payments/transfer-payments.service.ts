import type { Logger } from 'pino';

import type { DataScope } from '../../shared/context/index.js';
import { MINUTE_MS } from '../../shared/time/time.constants.js';
import type {
  ReviewTransferResult,
  SubmitTransferProofResult,
  TransferDecision,
} from '../orders/index.js';
import {
  EXPIRED_CANCEL_REASON,
  PROOF_LIMITS,
  PROOF_MIME_TYPES,
  type ProofMimeType,
  TRANSFER_MESSAGES,
} from './transfer-payments.constants.js';
import { transferErrors } from './transfer-payments.errors.js';
import type { TransferPaymentsRepository } from './transfer-payments.repository.js';
import type { ProofStorage } from './transfer-payments.storage.js';
import type {
  DownloadedFile,
  PendingProofDto,
  ProofFile,
  ReceiveProofResult,
  TransferCustomerNotifier,
  TransferStart,
} from './transfer-payments.types.js';

type Reviewed = Extract<ReviewTransferResult, { status: 'confirmed' | 'rejected' }>;

const NEEDS_PERSON: ReceiveProofResult = {
  status: 'needs_person',
  reply: TRANSFER_MESSAGES.proofNeedsPerson,
};

/** What the service needs from the orders module (injected, so it is testable without a DB). */
export interface TransferOrdersPort {
  submitTransferProof(input: {
    orderId: string;
    proofKey: string;
    scope: DataScope;
  }): Promise<SubmitTransferProofResult>;
  reviewTransferPayment(input: {
    paymentId: string;
    decision: TransferDecision;
    reviewedById: string;
    scope: DataScope;
  }): Promise<Reviewed>;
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
  storage: ProofStorage;
  notify: TransferCustomerNotifier;
  getSettings(): Promise<{ paymentWindowMinutes: number; transferInstructions: string | null }>;
  logger: Logger;
  now?: () => Date;
}

/** WhatsApp sends `image/jpeg` but some clients add parameters (`; charset=...`). */
const proofMimeType = (mimeType: string): ProofMimeType | null => {
  const base = mimeType.split(';')[0]?.trim().toLowerCase() ?? '';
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
     * A file the customer sent. It becomes a proof only when exactly one order of theirs is
     * waiting for payment; anything else goes to a person, who sees it in Chats.
     */
    async receiveProof(input: {
      phone: string;
      isTest: boolean;
      download: () => Promise<DownloadedFile>;
    }): Promise<ReceiveProofResult> {
      const orders = await deps.repository.findOpenOrders(input.phone, input.isTest);
      const [order] = orders;
      if (!order || orders.length > 1) return NEEDS_PERSON;

      try {
        const file = await input.download();
        const mimeType = proofMimeType(file.mimeType);
        if (!mimeType || file.data.length === 0 || file.data.length > PROOF_LIMITS.maxBytes) {
          return { status: 'invalid_file', reply: TRANSFER_MESSAGES.invalidFile };
        }

        const proofKey = await deps.storage.save(file.data, mimeType);
        const result = await deps.orders.submitTransferProof({
          orderId: order.id,
          proofKey,
          scope: { isTest: input.isTest },
        });
        if (result.status === 'submitted') {
          return {
            status: 'received',
            orderNumber: result.orderNumber,
            reply: TRANSFER_MESSAGES.proofReceived(result.orderNumber),
          };
        }
        deps.logger.warn({ orderId: order.id, status: result.status }, 'Proof not attached');
        return NEEDS_PERSON;
      } catch (error) {
        deps.logger.error({ err: error, orderId: order.id }, 'Could not store a transfer proof');
        return NEEDS_PERSON;
      }
    },

    listPending(scope: DataScope, canSeePhone: boolean): Promise<PendingProofDto[]> {
      return deps.repository.listPendingProofs(scope.isTest, canSeePhone);
    },

    async getProofFile(paymentId: string, scope: DataScope): Promise<ProofFile> {
      const key = await deps.repository.findProofKey(paymentId, scope.isTest);
      if (!key) throw transferErrors.proofNotFound();
      let file: ProofFile | null;
      try {
        file = await deps.storage.read(key);
      } catch (error) {
        throw transferErrors.proofUnavailable(error);
      }
      if (!file) throw transferErrors.proofNotFound();
      return file;
    },

    /** Staff saw the money in the bank. A full payment releases the order to the kitchen. */
    async confirm(input: {
      paymentId: string;
      amount: number;
      reference?: string;
      reviewedById: string;
      scope: DataScope;
    }): Promise<Reviewed> {
      const result = await deps.orders.reviewTransferPayment({
        paymentId: input.paymentId,
        decision: { kind: 'confirm', amount: input.amount, reference: input.reference },
        reviewedById: input.reviewedById,
        scope: input.scope,
      });
      if (result.status === 'confirmed') {
        if (result.isFullyPaid) await deps.orders.releaseToKitchen(result.orderId);
        await notify(
          result.orderId,
          result.isFullyPaid
            ? TRANSFER_MESSAGES.confirmed(result.orderNumber)
            : TRANSFER_MESSAGES.partiallyConfirmed(result.orderNumber, result.balance),
        );
      }
      return result;
    },

    /** The money is not there (or the proof is wrong): the customer gets a fresh window. */
    async reject(input: {
      paymentId: string;
      reason: string;
      reviewedById: string;
      scope: DataScope;
    }): Promise<Reviewed> {
      const newDueAt = new Date(now().getTime() + (await windowMs()));
      const result = await deps.orders.reviewTransferPayment({
        paymentId: input.paymentId,
        decision: { kind: 'reject', reason: input.reason, newDueAt },
        reviewedById: input.reviewedById,
        scope: input.scope,
      });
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
