import { AppError } from '../../shared/errors/app-error.js';
import {
  claimPaymentReminder,
  confirmOrderTransfer,
  ORDER_EVENTS,
  orderEvents,
  rejectTransferProof,
  setPaymentDue,
  submitTransferProof,
  transitionOrder,
} from '../orders/index.js';
import { transferPaymentsRepository } from './transfer-payments.repository.js';
import type { TransferOrdersPort } from './transfer-payments.service.js';

/** Real implementation of the orders port, on the orders module's public API. */
export const transferOrdersPort: TransferOrdersPort = {
  submitTransferProof,
  confirmOrderTransfer,
  rejectTransferProof,
  setPaymentDue,
  claimPaymentReminder,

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
      // Someone changed the order meanwhile (paid, edited, cancelled): leave it alone.
      if (error instanceof AppError) return false;
      throw error;
    }
  },

  async releaseToKitchen(orderId) {
    const order = await transferPaymentsRepository.findOrderForKitchen(orderId);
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
};
