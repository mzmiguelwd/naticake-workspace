import { EventEmitter } from 'node:events';

import type { OrderStatus } from '../../generated/prisma/client.js';
import { ORDER_EVENTS } from './orders.constants.js';

export type OrderStatusChangedEvent = {
  orderId: string;
  orderNumber: number;
  from: OrderStatus;
  to: OrderStatus;
  isTest: boolean;
  actor: { type: 'user' | 'system'; userId: string | null };
  reason: string | null;
  occurredAt: Date;
};

/** Sent to the KDS when an order leaves the queue (RF-HU12-4). */
export type OrderRemovedEvent = {
  orderId: string;
  orderNumber: number;
  status: 'CANCELLED';
  isTest: boolean;
};

type OrderEventMap = {
  [ORDER_EVENTS.statusChanged]: [OrderStatusChangedEvent];
  [ORDER_EVENTS.removed]: [OrderRemovedEvent];
};

/** In-process bus. Events are published only after the transition is committed (RF-HT11-6). */
export const orderEvents = new EventEmitter<OrderEventMap>();
