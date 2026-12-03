import type { Request, Response } from 'express';

import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { hasPermission } from '../auth/index.js';
import {
  phoneParamSchema,
  searchCustomersQuerySchema,
  updateCustomerSchema,
} from './customers.schemas.js';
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

      // Totals are hidden without orders:view_financials (Admin bypasses).
      const includeTotals = hasPermission(user, PERMISSIONS.ordersViewFinancials);

      res
        .status(HTTP_STATUS.ok)
        .json(await customersService.getCustomerDetail(phone, includeTotals));
    },

    async update(req: Request, res: Response): Promise<void> {
      const { phone } = phoneParamSchema.parse(req.params);
      const input = updateCustomerSchema.parse(req.body);
      const user = req.user;
      if (!user) throw httpErrors.unauthorized();

      const updated = await customersService.updateCustomer(phone, input, user.id);

      res.status(HTTP_STATUS.ok).json(updated);
    },
  };
}

export type CustomersController = ReturnType<typeof createCustomersController>;
