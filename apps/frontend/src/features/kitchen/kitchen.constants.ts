export const KDS_PATH = '/kds';
export const KDS_STREAM_PATH = '/api/kds/stream';
export const ORDERS_PATH = '/orders';
export const ORDER_NOTICES_PATH = '/order-notices';

export const KDS_ADVANCE_PERMISSION = 'orders:advance_kitchen';
export const KDS_DELIVER_PERMISSION = 'orders:deliver';
export const STATE_CONFLICT_CODE = 'STATE_CONFLICT';

export const KDS_FALLBACK_POLL_MS = 30_000;
export const KDS_TIMER_TICK_MS = 15_000;
export const KDS_URGENT_THRESHOLD_MINUTES = 60;

export const KDS_RECONNECT_INITIAL_MS = 1_000;
export const KDS_RECONNECT_MAX_MS = 30_000;

export const KDS_SSE_EVENTS = {
  statusChanged: 'order.status_changed',
  removed: 'order.removed',
} as const;

export const KDS_MESSAGES = {
  emptyPending: 'Sin pedidos pendientes',
  emptyInPreparation: 'Sin pedidos en preparación',
  emptyReady: 'Sin pedidos listos',
  orderReady: (orderNumber: string) => `Pedido ${orderNumber} listo`,
  orderDelivered: (orderNumber: string) => `Pedido ${orderNumber} entregado`,
  customerNotified: (orderNumber: string) => `Avisamos al cliente del pedido ${orderNumber}`,
  notifyError: 'No pudimos avisar al cliente.',
  upcomingTitle: 'Próximos días',
  emptyToday: 'No hay pedidos para hoy',
  emptyQueue: 'No hay pedidos por preparar',
  reconnecting: 'Sin conexión. Reintentando…',
  conflict: 'Este pedido ya fue tomado por otro usuario',
  loadError: 'No pudimos cargar la cola de cocina.',
  transitionError: 'No pudimos actualizar el estado del pedido.',
} as const;
