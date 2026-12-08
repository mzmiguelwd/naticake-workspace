import { describe, expect, it, vi } from 'vitest';

import { createLogger } from '../../../shared/logger/create-logger.js';
import type { OrderStatusChangedEvent } from '../../orders/index.js';
import { orderEvents } from '../../orders/index.js';
import { ORDER_EVENTS } from '../../orders/orders.constants.js';
import {
  bindOrderStatusNotifications,
  messageForStatusChange,
  notifyStatusChange,
  ORDER_STATUS_MESSAGES,
  type OrderNotice,
} from '../bot.notifications.js';

const logger = createLogger({ level: 'silent' });

const event = (to: OrderStatusChangedEvent['to']): OrderStatusChangedEvent => ({
  orderId: 'order-1',
  orderNumber: 42,
  from: 'IN_PREPARATION',
  to,
  isTest: true,
  actor: { type: 'user', userId: 'cook-1' },
  reason: null,
  occurredAt: new Date(),
});

const whatsappOrder = (overrides: Partial<OrderNotice> = {}): OrderNotice => ({
  orderNumber: 42,
  source: 'WHATSAPP',
  deliveryMethod: 'PICKUP',
  ...overrides,
});

function deps(order: OrderNotice | null) {
  return {
    notify: vi.fn((_orderId: string, _text: string) => Promise.resolve()),
    findOrder: vi.fn((_orderId: string) => Promise.resolve(order)),
    logger,
  };
}

describe('messageForStatusChange', () => {
  it('tells pickup customers to come for their order', () => {
    expect(messageForStatusChange(event('READY'), whatsappOrder())).toBe(
      ORDER_STATUS_MESSAGES.readyForPickup(42),
    );
  });

  it('tells delivery customers the driver is being requested', () => {
    expect(
      messageForStatusChange(event('READY'), whatsappOrder({ deliveryMethod: 'DELIVERY' })),
    ).toBe(ORDER_STATUS_MESSAGES.readyForDelivery(42));
  });

  it('says nothing for POS orders or other statuses', () => {
    expect(messageForStatusChange(event('READY'), whatsappOrder({ source: 'POS' }))).toBeNull();
    expect(messageForStatusChange(event('DELIVERED'), whatsappOrder())).toBeNull();
  });
});

describe('notifyStatusChange', () => {
  it('notifies the customer when a WhatsApp order becomes READY', async () => {
    const d = deps(whatsappOrder());
    await notifyStatusChange(event('READY'), d);
    expect(d.notify).toHaveBeenCalledWith('order-1', ORDER_STATUS_MESSAGES.readyForPickup(42));
  });

  it('does not even load the order for other transitions', async () => {
    const d = deps(whatsappOrder());
    await notifyStatusChange(event('IN_PREPARATION'), d);
    expect(d.findOrder).not.toHaveBeenCalled();
    expect(d.notify).not.toHaveBeenCalled();
  });

  it('skips missing orders and never throws when sending fails', async () => {
    const missing = deps(null);
    await notifyStatusChange(event('READY'), missing);
    expect(missing.notify).not.toHaveBeenCalled();

    const failing = deps(whatsappOrder());
    failing.notify.mockRejectedValueOnce(new Error('Meta down'));
    await expect(notifyStatusChange(event('READY'), failing)).resolves.toBeUndefined();
  });
});

describe('bindOrderStatusNotifications', () => {
  it('listens to post-commit status events until unbound', async () => {
    const d = deps(whatsappOrder());
    const unbind = bindOrderStatusNotifications(d);

    orderEvents.emit(ORDER_EVENTS.statusChanged, event('READY'));
    await vi.waitFor(() => expect(d.notify).toHaveBeenCalledTimes(1));

    unbind();
    orderEvents.emit(ORDER_EVENTS.statusChanged, event('READY'));
    await new Promise((resolve) => setTimeout(resolve, 10));
    expect(d.notify).toHaveBeenCalledTimes(1);
  });
});
