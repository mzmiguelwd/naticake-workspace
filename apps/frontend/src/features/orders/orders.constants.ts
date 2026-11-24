import type { DeliveryMethod, OrderPaymentStatus, OrderStatus } from './orders.types';

export const ORDERS_PATH = '/orders';

/** Mirror the backend limits (apps/backend/src/modules/orders/orders.constants.ts). */
export const CANCEL_REASON_MIN_LENGTH = 5;
export const CANCEL_REASON_MAX_LENGTH = 200;
export const MAX_ORDER_NUMBER = 2_147_483_647;
export const ORDER_NUMBER_PATTERN = /^[1-9]\d*$/;

export const FINAL_STATUSES: readonly OrderStatus[] = ['DELIVERED', 'CANCELLED'];

/** Status of a failure that did not come from the API (5xx and above may have committed). */
export const SERVER_ERROR_MIN_STATUS = 500;

export const ORDERS_ERROR_CODES = {
  unauthorized: 'UNAUTHORIZED',
  forbidden: 'FORBIDDEN',
  orderNotFound: 'ORDER_NOT_FOUND',
  stateConflict: 'STATE_CONFLICT',
} as const;

export const ORDER_STATUS_LABELS: Record<OrderStatus, string> = {
  PENDING: 'Por preparar',
  IN_PREPARATION: 'En preparación',
  READY: 'Listo',
  DELIVERED: 'Entregado',
  CANCELLED: 'Cancelado',
};

export const ORDER_PAYMENT_STATUS_LABELS: Record<OrderPaymentStatus, string> = {
  UNPAID: 'Por cobrar',
  PARTIALLY_PAID: 'Abonado',
  PAID: 'Pagado',
};

/** Messages shown to the end user (Spanish). */
export const ORDERS_MESSAGES = {
  reasonLength: `El motivo debe tener entre ${CANCEL_REASON_MIN_LENGTH} y ${CANCEL_REASON_MAX_LENGTH} caracteres`,
  refundRequired: 'Confirma la devolución externa antes de continuar',
  invalidOrderNumber: 'Introduce un número de pedido válido',
  alreadyCancelled: 'El pedido ya está cancelado',
  cancelled: 'Pedido cancelado correctamente',
  network: 'No hay conexión o no se recibió una respuesta válida',
  sessionExpired: 'La sesión ha vencido. Inicia sesión nuevamente',
  forbidden: 'No tienes permiso para cancelar pedidos',
  notFound: 'Pedido no encontrado',
  conflict: 'El pedido o sus pagos cambiaron. Consulta nuevamente',
  checkBeforeRetry: 'Consulta el pedido antes de intentar otra cancelación',
  cancelPanelLabel: 'Cancelación de pedidos',
  cancelPanelTitle: 'Cancelar un pedido',
  orderNumberLabel: 'Número de pedido',
  lookup: 'Consultar pedido',
  uncertain: 'El resultado es incierto. Consulta nuevamente el pedido para comprobar su estado.',
  cancelThisOrder: 'Cancelar este pedido',
  notCancellable: 'Este pedido no admite cancelación.',
  dialogTitle: 'Cancelar pedido',
  consultedStatus: 'Estado consultado',
  reasonLabel: `Motivo (${CANCEL_REASON_MIN_LENGTH} a ${CANCEL_REASON_MAX_LENGTH} caracteres)`,
  refundWarning:
    'Debes devolver por fuera de Naticake todos los pagos confirmados. El sistema no transfiere dinero ni verifica la devolución.',
  refundCheckbox: 'Confirmo que ya realicé la devolución externa de todos los pagos confirmados.',
  failureHint:
    'Si ya devolviste dinero y la cancelación falla, revisa el estado y concilia la devolución. Si no recibes respuesta, consulta nuevamente antes de repetir.',
  back: 'Volver',
  confirmCancel: 'Confirmar cancelación',
} as const;

export const ORDERS_PERMISSIONS = { deliver: 'orders:deliver' } as const;

export const READY_ORDERS_STATUS = 'READY';
export const READY_ORDERS_POLL_MS = 15_000;
/** A ready order with no notification after this long is flagged (RF-HU11-5). */
export const READY_NOTIFICATION_GRACE_MS = 5 * 60_000;
export const READY_SKELETON_CARDS = 3;
export const FIRST_PAGE = 1;

export const DISPLAY_LOCALE = 'es-CO';
/** Test orders (Dev) are shown as "T-105". */
export const TEST_ORDER_PREFIX = 'T-';

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  PICKUP: 'Retiro en tienda',
  DELIVERY: 'Domicilio',
};

/** Messages shown to the end user (Spanish). */
export const READY_ORDERS_MESSAGES = {
  title: 'Listos para entregar',
  refresh: 'Actualizar',
  refreshTitle: 'Actualizar pedidos',
  loadFailed: 'No fue posible cargar los pedidos listos.',
  deliverFailed: 'No fue posible registrar la entrega del pedido.',
  conflictTitle: 'Cambio de estado concurrente detectado',
  conflictBody:
    'El pedido ya fue entregado o modificado por otro usuario. Se actualizó la lista automáticamente.',
  errorTitle: 'No se pudo registrar la entrega',
  closeNotice: 'Cerrar notificación',
  emptyTitle: 'No hay pedidos listos por entregar',
  emptyDescription:
    'Cuando cocina complete un pedido, aparecerá aquí automáticamente para su entrega al cliente.',
  skeletonLabel: 'Cargando pedidos listos',
  ready: 'Listo',
  notNotified: 'No notificado',
  delivery: 'Entrega',
  counterCustomer: 'Cliente mostrador',
  note: 'Nota',
  products: 'Productos',
  total: 'Total',
  deliver: 'Entregado',
  delivering: 'Entregando…',
} as const;
