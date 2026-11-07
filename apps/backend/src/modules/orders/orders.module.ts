import type { RequestHandler } from 'express';
import type { Logger } from 'pino';
import { createOrdersController } from './orders.controller.js';
import { createOrdersRepository } from './orders.repository.js';
import { createOrdersRouter } from './orders.routes.js';
import { createOrdersService } from './orders.service.js';
import type { OrdersRepository, PublishOrderRemoved } from './orders.types.js';
export interface OrdersModuleOptions {
  repository?: OrdersRepository;
  authentication?: RequestHandler;
  publish?: PublishOrderRemoved;
}
export function createOrdersModule(options: OrdersModuleOptions = {}, logger?: Logger) {
  return createOrdersRouter(
    createOrdersController(
      createOrdersService(options.repository ?? createOrdersRepository(), options.publish, () =>
        logger?.error(
          { code: 'ORDER_EVENT_PUBLICATION_FAILED' },
          'No fue posible publicar order.removed después del commit',
        ),
      ),
    ),
    options.authentication,
  );
}
