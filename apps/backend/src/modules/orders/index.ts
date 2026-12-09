/** Public API of the orders module: what app.ts and other modules may import. */
export type { CreatedOrder } from './creation/order-creation.types.js';
export type { OrderRemovedEvent, OrderStatusChangedEvent } from './orders.events.js';
export { orderEvents } from './orders.events.js';
export { createOrdersModule, orderCreationService } from './orders.module.js';
export { recordOrderPayments } from './payments/order-payments.service.js';
export {
  claimReadyNotice,
  releaseReadyNotice,
  transitionOrder,
} from './transitions/order-transitions.service.js';
export type {
  OrderTransitionActor,
  OrderTransitionDto,
} from './transitions/order-transitions.types.js';
