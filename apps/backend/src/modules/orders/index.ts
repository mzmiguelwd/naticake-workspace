/** Public API of the orders module: what app.ts and other modules may import. */
export type { CreatedOrder } from './creation/order-creation.types.js';
export type { OrderRemovedEvent, OrderStatusChangedEvent } from './orders.events.js';
export { orderEvents } from './orders.events.js';
export { createOrdersModule, orderCreationService } from './orders.module.js';
export { claimReadyNotice, releaseReadyNotice } from './orders.repository.js';
export { transitionOrder } from './orders.service.js';
export type { OrderTransitionActor, OrderTransitionDto } from './orders.types.js';
export { recordOrderPayments } from './payments/order-payments.service.js';
