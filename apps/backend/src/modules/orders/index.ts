/** Public API of the orders module: what app.ts and other modules may import. */
export type { OrderRemovedEvent, OrderStatusChangedEvent } from './orders.events.js';
export { orderEvents } from './orders.events.js';
export { createOrdersModule } from './orders.module.js';
export { transitionOrder } from './orders.service.js';
export type { OrderTransitionActor, OrderTransitionDto } from './orders.types.js';
