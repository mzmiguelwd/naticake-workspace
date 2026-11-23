import { PERMISSIONS } from '../../../shared/permissions/permissions.js';
import { ordersErrors } from '../orders.errors.js';
import * as ordersService from '../orders.service.js';
import * as orderPaymentsRepository from './order-payments.repository.js';
import type { RecordedOrderPaymentsDto, RecordOrderPaymentsInput } from './order-payments.types.js';
import * as ordersRepository from '../orders.repository.js';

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
      break;
  }

  const { data } = result;

  if (data.status !== data.previousStatus) {
    const transitioned = await ordersService.transitionOrder({
      orderId: data.id,
      to: data.status,
      scope: input.scope,
      actor: {
        type: 'user',
        userId: input.confirmedById,
        can: (permission) => permission === PERMISSIONS.paymentsConfirm,
      },
    });

    return {
      ...data,
      status: transitioned.status,
      paidAt: transitioned.paidAt,
    };
  }

  if (data.balance === 0 && !data.paidAt) {
    const paidAt = await ordersRepository.markOrderPaidAt(data.id, input.scope, new Date());

    return { ...data, paidAt };
  }

  return data;
}
