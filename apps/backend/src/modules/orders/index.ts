/** Public API of the orders module: what app.ts and other modules may import. */
export type { CreatedOrder } from './creation/order-creation.types.js';
export {
  MAX_QUANTITY_PER_PRODUCT,
  MAX_SCHEDULE_DAYS,
  MIN_DELIVERY_ADDRESS_LENGTH,
  ORDER_EVENTS,
} from './orders.constants.js';
export { ORDERS_ERROR_CODES } from './orders.errors.js';
export type {
  OrderCreatedEvent,
  OrderRemovedEvent,
  OrderStatusChangedEvent,
} from './orders.events.js';
export { orderEvents } from './orders.events.js';
export { createOrdersModule, orderCreationService } from './orders.module.js';
export type { ConfirmedTransfer, RejectedTransfer } from './payments/order-payments.service.js';
export {
  claimPaymentReminder,
  confirmOrderTransfer,
  recordOrderPayments,
  rejectTransferProof,
  setPaymentDue,
  submitTransferProof,
} from './payments/order-payments.service.js';
export type { SubmitTransferProofResult } from './payments/order-payments.types.js';
export {
  claimReadyNotice,
  releaseReadyNotice,
  transitionOrder,
} from './transitions/order-transitions.service.js';
export type {
  OrderTransitionActor,
  OrderTransitionDto,
} from './transitions/order-transitions.types.js';
