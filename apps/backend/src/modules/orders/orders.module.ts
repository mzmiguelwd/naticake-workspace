import { createOrdersRepository } from './orders.repository.js';
import { createOrdersRouter } from './orders.routes.js';
import { createOrdersService } from './orders.service.js';

export function createOrdersModule() {
  return createOrdersRouter(createOrdersService(createOrdersRepository()));
}
