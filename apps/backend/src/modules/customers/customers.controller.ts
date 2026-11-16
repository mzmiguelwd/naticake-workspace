import type { Request, Response } from 'express';

import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { hasPermission } from '../auth/index.js';
import { phoneParamSchema, searchCustomersQuerySchema } from './customers.schemas.js';
import * as customersService from './customers.service.js';

export function createCustomersController() {
  return {
    async search(req: Request, res: Response): Promise<void> {
      const query = searchCustomersQuerySchema.parse(req.query);

      res.status(HTTP_STATUS.ok).json(await customersService.searchCustomers(query));
    },

    async getDetail(req: Request, res: Response): Promise<void> {
      const { phone } = phoneParamSchema.parse(req.params);
      // authenticate always sets req.user; this guards against a route mounted without it.
      const user = req.user;
      if (!user) throw httpErrors.unauthorized();

      // RF-HU09-3: totals are hidden without orders:view_financials (Admin bypasses).
      const includeTotals = hasPermission(user, PERMISSIONS.ordersViewFinancials);

      res
        .status(HTTP_STATUS.ok)
        .json(await customersService.getCustomerDetail(phone, includeTotals));
    },
  };
}

export type CustomersController = ReturnType<typeof createCustomersController>;
