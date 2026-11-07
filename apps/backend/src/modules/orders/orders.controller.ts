import type { Request, Response } from 'express';
import { cancellationQuerySchema, cancelOrderSchema, orderIdSchema } from './orders.schemas.js';
import type { OrdersService } from './orders.service.js';
export function createOrdersController(service: OrdersService) {
  return {
    async context(req: Request, res: Response) {
      const query = cancellationQuerySchema.parse(req.query);
      res.json(await service.cancellationContext(query.orderNumber));
    },
    async cancel(req: Request, res: Response) {
      res.json(
        await service.cancel(orderIdSchema.parse(req.params.id), cancelOrderSchema.parse(req.body)),
      );
    },
  };
}
