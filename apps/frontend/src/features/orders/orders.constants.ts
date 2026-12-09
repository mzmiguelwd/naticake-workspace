import type {
  DeliveryMethod,
  OrderAuditAction,
  OrderPaymentStatus,
  OrderStatus,
  PaymentMethod,
  PaymentStatus,
} from './orders.types';

export const ORDERS_PATH = '/orders';
export const ORDER_NOTICES_PATH = '/order-notices';
/** URL param with the id of the open order panel (`?order=…`). */
export const ORDER_PANEL_PARAM = 'order';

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

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  UNSPECIFIED: 'No especificado',
  CASH: 'Efectivo',
  BANK_TRANSFER: 'Transferencia',
  CARD: 'Tarjeta',
};

export const PAYMENT_STATUS_LABELS: Record<PaymentStatus, string> = {
  PENDING: 'Pendiente',
  CONFIRMED: 'Confirmado',
  REJECTED: 'Rechazado',
  REFUNDED: 'Reembolsado',
};

/** Who an order without a customer name belongs to. */
export const ORDER_CUSTOMER_FALLBACK = {
  bulk: 'Registro en bloque',
  counter: 'Cliente mostrador',
} as const;

/** A sale entered this long after its date counts as backdated (shows both dates). */
export const BACKDATED_THRESHOLD_MS = 5 * 60_000;

/** Collect and deliver, shared by the order panel, the lists and the event detail (Spanish). */
export const ORDER_ACTION_MESSAGES = {
  collect: 'Cobrar',
  deliver: 'Entregar',
  delivered: (orderNumber: string) => `Pedido ${orderNumber} marcado como entregado.`,
  deliverFailed: 'No se pudo marcar el pedido como entregado.',
  paymentRecorded: (orderNumber: string) => `Pago registrado en el pedido ${orderNumber}.`,
  paymentFailed: 'No fue posible registrar el pago.',
  deliverTitle: 'Confirmar entrega',
  deliverQuestion: { before: '¿Confirmas que el pedido', of: 'de', after: 'ya fue entregado?' },
  deliverConfirm: 'Marcar como entregado',
} as const;

/** Order detail panel (Spanish copy). */
export const ORDER_DETAIL_MESSAGES = {
  title: (orderNumber: string) => `Pedido ${orderNumber}`,
  fallbackTitle: 'Detalle del pedido',
  notFound: 'No se encontró el pedido',
  edit: 'Editar',
  cancel: 'Anular',
  bulkTitle: 'Venta registrada en bloque.',
  bulkDescription:
    'Suma a ingresos y productos vendidos, pero se excluye del ticket promedio y tiempos de cocina.',
  customer: 'Cliente',
  deliveryMethod: 'Modalidad',
  deliveryMethods: { PICKUP: 'Recoge en tienda', DELIVERY: 'Envío a domicilio' } as Record<
    DeliveryMethod,
    string
  >,
  saleDate: 'Fecha de venta',
  recorded: 'Registrado',
  enteredInSystem: 'Ingresado en sistema',
  address: 'Dirección:',
  notes: 'Notas:',
  products: 'Productos',
  subtotal: 'Subtotal',
  discount: (reason?: string | null) => `Descuento${reason ? ` (${reason})` : ''}`,
  deliveryFee: 'Domicilio',
  total: 'Total',
  paid: 'Abonado',
  balance: 'Saldo pendiente',
  payments: 'Pagos registrados',
  noPayments: 'Aún no se han registrado pagos para este pedido.',
  reference: (reference: string) => `Ref: ${reference}`,
  cancelled: (orderNumber: string) => `Pedido ${orderNumber} anulado.`,
  cancelFailed: 'No se pudo anular el pedido.',
  loading: 'Cargando detalle del pedido',
  history: 'Historial de cambios',
  fieldUpdated: (label: string) => `${label} actualizado`,
} as const;

export const AUDIT_ACTION_LABELS: Record<OrderAuditAction, string> = {
  DETAILS_UPDATED: 'Datos del pedido editados',
  ITEMS_UPDATED: 'Productos o tarifa modificados',
  PAYMENT_VOIDED: 'Pago reversado',
};

/** Order fields named in the change history. */
export const AUDIT_FIELD_LABELS: Record<string, string> = {
  customerPhone: 'Teléfono',
  deliveryMethod: 'Modalidad',
  deliveryAddress: 'Dirección',
  deliveryNotes: 'Notas',
  deliveryFee: 'Domicilio',
  scheduledFor: 'Fecha programada',
  eventId: 'Evento',
  items: 'Productos',
  total: 'Total',
};

/** Order card in lists (Spanish copy). */
export const ORDER_CARD_MESSAGES = {
  viewDetail: 'Ver detalle',
  notNotified: 'Sin notificar',
  bulkBadge: 'En bloque',
  pickupShort: 'Recoge',
  deliveryShort: 'Envío',
  total: 'Total',
  paid: 'Abonado',
  balance: 'Saldo',
  loadListFailed: 'No fue posible cargar los pedidos.',
  loadDetailFailed: 'No fue posible cargar el detalle del pedido.',
} as const;

/** Registrar pago dialog (Spanish copy). */
export const RECORD_PAYMENT_MESSAGES = {
  cancel: 'Cancelar',
  submitting: 'Registrando…',
  submitAmount: (amount: string) => `Registrar ${amount}`,
  submit: 'Registrar pago',
} as const;

/** Anular pedido dialog (Spanish copy). */
export const CANCEL_ORDER_MESSAGES = {
  title: (orderNumber: number) => `Anular pedido #${orderNumber}`,
  currentStatus: 'Estado actual',
  warning: {
    before: 'Esta acción',
    strong: 'no se puede deshacer',
    after: '. El pedido quedará anulado y se excluirá de los ingresos y reportes de ventas.',
  },
  reasonLabel: 'Motivo de la anulación *',
  reasonHint: `Mínimo ${CANCEL_REASON_MIN_LENGTH} caracteres`,
  reasonPlaceholder: 'Ej. El cliente desistió del pedido, producto agotado…',
  paidWarning: (amount: string | null) =>
    `Este pedido ya tiene pagos confirmados${amount ? ` por ${amount}` : ''}. Confirma que devolviste el dinero al cliente antes de anularlo.`,
  refundCheckbox: (amount: string | null) =>
    `Confirmo que entregué la devolución${amount ? ` de ${amount}` : ''} al cliente`,
  back: 'Volver',
  submitting: 'Anulando…',
  confirm: 'Confirmar anulación',
} as const;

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

/**
 * A ready WhatsApp order is flagged when the customer was not told and the delivery time is this
 * close (or it has been ready this long, if it was ready late) (RF-HU11-5).
 */
export const READY_NOTIFICATION_GRACE_MS = 5 * 60_000;
export const FIRST_PAGE = 1;

export const DISPLAY_LOCALE = 'es-CO';
/** Test orders (Dev) are shown as "T-105". */
export const TEST_ORDER_PREFIX = 'T-';

export const DELIVERY_METHOD_LABELS: Record<DeliveryMethod, string> = {
  PICKUP: 'Retiro en tienda',
  DELIVERY: 'Domicilio',
};
