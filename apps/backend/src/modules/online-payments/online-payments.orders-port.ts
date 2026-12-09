import { AppError } from '../../shared/errors/app-error.js';
import {
  ORDER_EVENTS,
  orderEvents,
  ORDERS_ERROR_CODES,
  recordOrderPayments,
  transitionOrder,
} from '../orders/index.js';
import { onlinePaymentsRepository } from './online-payments.repository.js';
import type { OrdersPort } from './online-payments.types.js';

/** Real implementation of the orders port. */
export const ordersPort: OrdersPort = {
  async recordGatewayPayment({ orderId, amount, transactionId, isTest }) {
    try {
      await recordOrderPayments({
        orderId,
        payments: [{ method: 'PAYMENT_GATEWAY', amount, reference: transactionId }],
        confirmedById: null,
        scope: { isTest },
      });
      return 'recorded';
    } catch (error) {
      if (error instanceof AppError && error.code === ORDERS_ERROR_CODES.orderAlreadyPaid)
        return 'already_paid';
      if (error instanceof AppError && error.code === ORDERS_ERROR_CODES.orderCancelledNoPayment)
        return 'cancelled';
      if (error instanceof AppError) return 'rejected';
      throw error;
    }
  },

  async releaseToKitchen(orderId) {
    const order = await onlinePaymentsRepository.findOrderForPayment(orderId);
    if (!order) return;
    // The KDS listens to order.created; now that the order is paid it passes the kitchen filter.
    orderEvents.emit(ORDER_EVENTS.created, {
      orderId: order.id,
      orderNumber: order.orderNumber,
      status: order.status,
      isTest: order.isTest,
      occurredAt: new Date(),
    });
  },

  async cancelUnpaid(orderId, isTest, reason) {
    try {
      await transitionOrder({
        orderId,
        to: 'CANCELLED',
        reason,
        scope: { isTest },
        actor: { type: 'system', allowedTransitions: [{ from: 'PENDING', to: 'CANCELLED' }] },
      });
      return true;
    } catch (error) {
      if (error instanceof AppError) return false;
      throw error;
    }
  },
};
