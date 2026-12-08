import type { Logger } from 'pino';

import type { DeliveryMethod, OrderSource } from '../../generated/prisma/client.js';
import type { OrderCustomerNotifier } from '../online-payments/index.js';
import { orderEvents, type OrderStatusChangedEvent } from '../orders/index.js';
import { ORDER_EVENTS } from '../orders/orders.constants.js';

/** Sent when the kitchen marks a WhatsApp order as READY. */
export const ORDER_STATUS_MESSAGES = {
  readyForPickup: (orderNumber: number) =>
    `🍪 ¡Tu pedido *#${orderNumber}* está listo! Ya puedes pasar a recogerlo. ¡Te esperamos!`,
  readyForDelivery: (orderNumber: number) =>
    `🍪 ¡Tu pedido *#${orderNumber}* está listo! Ya estamos pidiendo el domicilio 🛵. Recuerda que el valor del domicilio se le paga al conductor al recibir.`,
} as const;

export interface OrderNotice {
  orderNumber: number;
  source: OrderSource;
  deliveryMethod: DeliveryMethod;
}

export interface OrderStatusNotificationDeps {
  notify: OrderCustomerNotifier;
  findOrder(orderId: string): Promise<OrderNotice | null>;
  logger: Logger;
}

/** The customer message for a status change, or null when there is nothing to say. */
export function messageForStatusChange(
  event: Pick<OrderStatusChangedEvent, 'to'>,
  order: OrderNotice,
): string | null {
  if (event.to !== 'READY' || order.source !== 'WHATSAPP') return null;
  return order.deliveryMethod === 'DELIVERY'
    ? ORDER_STATUS_MESSAGES.readyForDelivery(order.orderNumber)
    : ORDER_STATUS_MESSAGES.readyForPickup(order.orderNumber);
}

/** Handles one post-commit event. Never throws: a failed notice must not affect the kitchen. */
export async function notifyStatusChange(
  event: OrderStatusChangedEvent,
  deps: OrderStatusNotificationDeps,
): Promise<void> {
  if (event.to !== 'READY') return;
  try {
    const order = await deps.findOrder(event.orderId);
    const text = order ? messageForStatusChange(event, order) : null;
    if (!text) return;
    await deps.notify(event.orderId, text);
  } catch (error) {
    deps.logger.error(
      { err: error, orderId: event.orderId },
      'Could not send the order-ready notice',
    );
  }
}

/** Subscribes to order status changes and returns the unsubscribe function. */
export function bindOrderStatusNotifications(deps: OrderStatusNotificationDeps): () => void {
  const listener = (event: OrderStatusChangedEvent) => {
    void notifyStatusChange(event, deps);
  };
  orderEvents.on(ORDER_EVENTS.statusChanged, listener);
  return () => {
    orderEvents.off(ORDER_EVENTS.statusChanged, listener);
  };
}
