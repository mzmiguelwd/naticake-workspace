import type { OrderStatus } from '../../generated/prisma/client.js';

export const ORDER_STATUSES = [
  'PENDING_PAYMENT',
  'PAID',
  'IN_PREPARATION',
  'READY',
  'DELIVERED',
  'CANCELLED',
] as const satisfies readonly OrderStatus[];

export const CANCEL_REASON_MIN_LENGTH = 5;
export const CANCEL_REASON_MAX_LENGTH = 200;
/** Order numbers are Int32 in the database. */
export const MAX_ORDER_NUMBER = 2_147_483_647;

export const ORDERS_PAGE_SIZE = 20;

/** Without orders:view_financials only these orders are listed (adjustment A-7). */
export const STATUSES_WITHOUT_FINANCIALS: readonly OrderStatus[] = [
  'PAID',
  'IN_PREPARATION',
  'READY',
];

export const ORDERS_PATHS = {
  list: '/',
  create: '/',
  cancellationContext: '/cancellation-context',
  cancel: '/:id/cancel',
  transition: '/:id/transition',
} as const;

export const ORDER_EVENTS = {
  statusChanged: 'order.status_changed',
  removed: 'order.removed',
} as const;

/** Logged only; never sent to the client. */
export const ORDERS_LOG_MESSAGES = {
  eventListenerFailed: 'An order event listener failed after the transition was committed',
} as const;
