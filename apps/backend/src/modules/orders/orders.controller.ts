import type { NextFunction, Request, Response } from 'express';

import type { OrdersService } from './orders.types.js';

export function createOrdersController(service: OrdersService) {
  return {
    async listOrders(req: Request, res: Response, next: NextFunction) {
      try {
        const user = req.user;
        const canViewFinancials =
          user?.role.systemRole === 'ADMIN' ||
          user?.permissions.includes('orders:view_financials') === true;
        const result = await service.listOrders(req.query, canViewFinancials);
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
    async getOrderDetail(req: Request, res: Response, next: NextFunction) {
      try {
        const user = req.user;
        const canViewFinancials =
          user?.role.systemRole === 'ADMIN' ||
          user?.permissions.includes('orders:view_financials') === true;
        const result = await service.getOrderDetail(req.params.id, canViewFinancials);
        res.status(200).json(result);
      } catch (error) {
        next(error);
      }
    },
  };
}
