import { DUPLICATE_PROOF_REASON } from '../orders.constants.js';
import { ordersErrors } from '../orders.errors.js';
import * as orderPaymentsRepository from './order-payments.repository.js';
import type {
  ConfirmTransferInput,
  ConfirmTransferResult,
  RecordedOrderPaymentsDto,
  RecordOrderPaymentsInput,
  RejectTransferInput,
  RejectTransferResult,
} from './order-payments.types.js';

export async function recordOrderPayments(
  input: RecordOrderPaymentsInput,
): Promise<RecordedOrderPaymentsDto> {
  const result = await orderPaymentsRepository.recordOrderPayments(input);

  switch (result.status) {
    case 'not_found':
      throw ordersErrors.orderNotFound();
    case 'cancelled':
      throw ordersErrors.orderCancelledNoPayment();
    case 'already_paid':
      throw ordersErrors.orderAlreadyPaid();
    case 'exceeds_balance':
      throw ordersErrors.paymentExceedsBalance();
    case 'state_conflict':
      throw ordersErrors.stateConflict();
    case 'recorded':
      return result.data;
  }
}

/** The proof never fails the conversation: the caller decides what to tell the customer. */
export const submitTransferProof = orderPaymentsRepository.submitTransferProof;
export const setPaymentDue = orderPaymentsRepository.setPaymentDue;
export const claimPaymentReminder = orderPaymentsRepository.claimPaymentReminder;

export type ConfirmedTransfer = Extract<ConfirmTransferResult, { status: 'confirmed' }>;
export type RejectedTransfer = Extract<RejectTransferResult, { status: 'rejected' }>;

/** Staff confirm a WhatsApp transfer of an order; errors become HTTP errors. */
export async function confirmOrderTransfer(
  input: Omit<ConfirmTransferInput, 'duplicateReason'>,
): Promise<ConfirmedTransfer> {
  const result = await orderPaymentsRepository.confirmOrderTransfer({
    ...input,
    duplicateReason: DUPLICATE_PROOF_REASON,
  });

  switch (result.status) {
    case 'not_found':
      throw ordersErrors.orderNotFound();
    case 'cancelled':
      throw ordersErrors.orderCancelledNoPayment();
    case 'already_paid':
      throw ordersErrors.orderAlreadyPaid();
    case 'exceeds_balance':
      throw ordersErrors.paymentExceedsBalance();
    case 'state_conflict':
      throw ordersErrors.stateConflict();
    case 'confirmed':
      return result;
  }
}

/** Staff reject a transfer proof; errors become HTTP errors. */
export async function rejectTransferProof(input: RejectTransferInput): Promise<RejectedTransfer> {
  const result = await orderPaymentsRepository.rejectTransferProof(input);

  switch (result.status) {
    case 'not_found':
      throw ordersErrors.paymentNotFound();
    case 'already_reviewed':
      throw ordersErrors.paymentAlreadyReviewed();
    case 'state_conflict':
      throw ordersErrors.stateConflict();
    case 'rejected':
      return result;
  }
}
