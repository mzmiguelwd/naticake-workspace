import type {
  DeliveryMethod,
  OrderPaymentStatus,
  OrderStatus,
  PaymentMethod,
} from '../../generated/prisma/client.js';

export const ORDER_STATUSES = [
  'PENDING',
  'IN_PREPARATION',
  'READY',
  'DELIVERED',
  'CANCELLED',
] as const satisfies readonly OrderStatus[];

export const ORDER_PAYMENT_STATUSES = [
  'UNPAID',
  'PARTIALLY_PAID',
  'PAID',
] as const satisfies readonly OrderPaymentStatus[];

export const DELIVERY_METHODS = ['PICKUP', 'DELIVERY'] as const satisfies readonly DeliveryMethod[];

export const POS_PAYMENT_METHODS = [
  'UNSPECIFIED',
  'BANK_TRANSFER',
  'CARD',
  'CASH',
] as const satisfies readonly PaymentMethod[];

export const CANCEL_REASON_MIN_LENGTH = 5;
export const CANCEL_REASON_MAX_LENGTH = 200;
export const PAYMENT_REFERENCE_MAX_LENGTH = 100;
/** Order numbers are Int32 in the database. */
export const MAX_ORDER_NUMBER = 2_147_483_647;
/** A positive integer without leading zeros. */
export const POSITIVE_INTEGER_PATTERN = /^[1-9]\d*$/;

/** Raw length of the search box; a phone with spaces and a prefix fits easily. */
export const SEARCH_MAX_LENGTH = 32;

export const ORDERS_PAGE_SIZE = 20;

/** Without orders:view_financials only these orders are listed. */
export const STATUSES_WITHOUT_FINANCIALS: readonly OrderStatus[] = [
  'PENDING',
  'IN_PREPARATION',
  'READY',
];

export const ORDERS_PATHS = {
  list: '/',
  create: '/',
  cancellationContext: '/cancellation-context',
  detail: '/:id',
  cancel: '/:id/cancel',
  transition: '/:id/transition',
  payments: '/:id/payments',
} as const;

export const ORDER_EVENTS = {
  created: 'order.created',
  statusChanged: 'order.status_changed',
  removed: 'order.removed',
} as const;

/** Logged only; never sent to the client. */
export const ORDERS_LOG_MESSAGES = {
  eventListenerFailed: 'An order event listener failed after the transition was committed',
} as const;

export const MAX_QUANTITY_PER_PRODUCT = 50;
export const MIN_DELIVERY_ADDRESS_LENGTH = 10;
/** How far ahead an order can be scheduled. */
export const MAX_SCHEDULE_DAYS = 30;
export const MAX_TOTAL_QUANTITY = 99;

/** Reason stored on the other waiting proofs of an order once one proof pays it in full. */
export const DUPLICATE_PROOF_REASON = 'El pedido ya quedó pagado con otro comprobante.';
