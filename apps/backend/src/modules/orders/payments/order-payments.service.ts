import { DUPLICATE_PROOF_REASON } from '../orders.constants.js';
import { ordersErrors } from '../orders.errors.js';
import * as orderPaymentsRepository from './order-payments.repository.js';
import type {
  RecordedOrderPaymentsDto,
  RecordOrderPaymentsInput,
  ReviewTransferInput,
  ReviewTransferResult,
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

type ReviewedTransfer = Extract<ReviewTransferResult, { status: 'confirmed' | 'rejected' }>;

/** Staff confirm or reject a transfer proof; errors become HTTP errors. */
export async function reviewTransferPayment(
  input: Omit<ReviewTransferInput, 'duplicateReason'>,
): Promise<ReviewedTransfer> {
  const result = await orderPaymentsRepository.reviewTransferPayment({
    ...input,
    duplicateReason: DUPLICATE_PROOF_REASON,
  });

  switch (result.status) {
    case 'not_found':
      throw ordersErrors.paymentNotFound();
    case 'already_reviewed':
      throw ordersErrors.paymentAlreadyReviewed();
    case 'cancelled':
      throw ordersErrors.orderCancelledNoPayment();
    case 'already_paid':
      throw ordersErrors.orderAlreadyPaid();
    case 'exceeds_balance':
      throw ordersErrors.paymentExceedsBalance();
    case 'state_conflict':
      throw ordersErrors.stateConflict();
    case 'confirmed':
    case 'rejected':
      return result;
  }
}
