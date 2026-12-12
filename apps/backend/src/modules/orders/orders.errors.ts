import { httpErrors } from '../../shared/errors/app-error.js';
import { CANCEL_REASON_MAX_LENGTH, CANCEL_REASON_MIN_LENGTH } from './orders.constants.js';

/** Stable identifiers the frontend can rely on. */
export const ORDERS_ERROR_CODES = {
  orderNotFound: 'ORDER_NOT_FOUND',
  invalidTransition: 'INVALID_TRANSITION',
  stateConflict: 'STATE_CONFLICT',
  refundRequired: 'REFUND_REQUIRED',
  insufficientPayments: 'INSUFFICIENT_CONFIRMED_PAYMENTS',
  invalidCancellationReason: 'INVALID_CANCELLATION_REASON',
  systemTransitionNotAllowed: 'SYSTEM_TRANSITION_NOT_ALLOWED',
  creationConflict: 'ORDER_CREATION_CONFLICT',
  orderCancelledNoPayment: 'ORDER_CANCELLED_NO_PAYMENT',
  orderAlreadyPaid: 'ORDER_ALREADY_PAID',
  paymentExceedsBalance: 'PAYMENT_EXCEEDS_BALANCE',
  orderNotEditable: 'ORDER_NOT_EDITABLE',
  totalBelowPaidAmount: 'TOTAL_BELOW_PAID_AMOUNT',
  invalidOrderEdit: 'INVALID_ORDER_EDIT',
  paymentNotFound: 'PAYMENT_NOT_FOUND',
  paymentAlreadyReviewed: 'PAYMENT_ALREADY_REVIEWED',
} as const;

/** Messages shown to the end user (Spanish). */
const ERROR_MESSAGES = {
  orderNotFound: 'Pedido no encontrado.',
  invalidTransition: 'El pedido no admite ese cambio de estado.',
  stateConflict: 'El pedido cambió. Consulta su estado actual antes de continuar.',
  refundRequired: 'Confirma que ya devolviste externamente todos los pagos confirmados.',
  insufficientPayments: 'Los pagos confirmados no cubren el total del pedido.',
  invalidCancellationReason: `El motivo de cancelación debe tener entre ${CANCEL_REASON_MIN_LENGTH} y ${CANCEL_REASON_MAX_LENGTH} caracteres.`,
  systemTransitionNotAllowed: 'El sistema no está autorizado para realizar esta transición.',
  creationConflict:
    'No fue posible crear el pedido por un conflicto de concurrencia. Intenta nuevamente.',
  orderCancelledNoPayment: 'No se pueden registrar pagos en un pedido anulado.',
  orderAlreadyPaid: 'Este pedido ya se encuentra pagado en su totalidad.',
  paymentExceedsBalance: 'El monto ingresado supera el saldo pendiente del pedido.',
  orderNotEditable: 'Solo se pueden editar pedidos que no han sido entregados ni cancelados.',
  totalBelowPaidAmount:
    'El nuevo total no puede ser menor al monto ya pagado. Reversa o ajusta el pago primero.',
  invalidOrderEdit: 'Los datos del pedido no cumplen con las reglas de validación.',
  paymentNotFound: 'Pago no encontrado.',
  paymentAlreadyReviewed: 'Otra persona ya revisó este comprobante. Actualiza la lista.',
} as const;

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const ordersErrors = {
  paymentNotFound: () =>
    httpErrors.notFound(ORDERS_ERROR_CODES.paymentNotFound, ERROR_MESSAGES.paymentNotFound),
  paymentAlreadyReviewed: () =>
    httpErrors.conflict(
      ORDERS_ERROR_CODES.paymentAlreadyReviewed,
      ERROR_MESSAGES.paymentAlreadyReviewed,
    ),
  orderNotFound: () =>
    httpErrors.notFound(ORDERS_ERROR_CODES.orderNotFound, ERROR_MESSAGES.orderNotFound),

  orderNotEditable: () =>
    httpErrors.unprocessable(ORDERS_ERROR_CODES.orderNotEditable, ERROR_MESSAGES.orderNotEditable),

  totalBelowPaidAmount: () =>
    httpErrors.unprocessable(
      ORDERS_ERROR_CODES.totalBelowPaidAmount,
      ERROR_MESSAGES.totalBelowPaidAmount,
    ),

  invalidOrderEdit: (message: string) =>
    httpErrors.unprocessable(ORDERS_ERROR_CODES.invalidOrderEdit, message),

  invalidTransition: () =>
    httpErrors.unprocessable(
      ORDERS_ERROR_CODES.invalidTransition,
      ERROR_MESSAGES.invalidTransition,
    ),

  stateConflict: () =>
    httpErrors.conflict(ORDERS_ERROR_CODES.stateConflict, ERROR_MESSAGES.stateConflict),

  refundRequired: () =>
    httpErrors.unprocessable(ORDERS_ERROR_CODES.refundRequired, ERROR_MESSAGES.refundRequired),

  insufficientPayments: () =>
    httpErrors.unprocessable(
      ORDERS_ERROR_CODES.insufficientPayments,
      ERROR_MESSAGES.insufficientPayments,
    ),

  invalidCancellationReason: () =>
    httpErrors.unprocessable(
      ORDERS_ERROR_CODES.invalidCancellationReason,
      ERROR_MESSAGES.invalidCancellationReason,
    ),

  /** A user without the permission gets the generic 403, like every other route. */
  forbidden: () => httpErrors.forbidden(),

  systemTransitionNotAllowed: () =>
    httpErrors.forbidden(
      ORDERS_ERROR_CODES.systemTransitionNotAllowed,
      ERROR_MESSAGES.systemTransitionNotAllowed,
    ),

  creationConflict: () =>
    httpErrors.conflict(ORDERS_ERROR_CODES.creationConflict, ERROR_MESSAGES.creationConflict),

  orderCancelledNoPayment: () =>
    httpErrors.unprocessable(
      ORDERS_ERROR_CODES.orderCancelledNoPayment,
      ERROR_MESSAGES.orderCancelledNoPayment,
    ),

  orderAlreadyPaid: () =>
    httpErrors.unprocessable(ORDERS_ERROR_CODES.orderAlreadyPaid, ERROR_MESSAGES.orderAlreadyPaid),

  paymentExceedsBalance: () =>
    httpErrors.unprocessable(
      ORDERS_ERROR_CODES.paymentExceedsBalance,
      ERROR_MESSAGES.paymentExceedsBalance,
    ),
};
