export const ORDER_STATUSES = [
  'PENDING_PAYMENT',
  'PAID',
  'IN_PREPARATION',
  'READY',
  'DELIVERED',
  'CANCELLED',
] as const;

export type OrderStatus = (typeof ORDER_STATUSES)[number];

export const DELIVERY_METHODS = ['PICKUP', 'DELIVERY'] as const;

export type DeliveryMethod = (typeof DELIVERY_METHODS)[number];
