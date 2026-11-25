import { ordersErrors } from '../orders.errors.js';
import * as orderPaymentsRepository from './order-payments.repository.js';
import type { RecordedOrderPaymentsDto, RecordOrderPaymentsInput } from './order-payments.types.js';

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
