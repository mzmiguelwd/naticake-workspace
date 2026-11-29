import type { Request, Response } from 'express';

import { getDataScope } from '../../shared/context/data-scope.js';
import { AppError } from '../../shared/errors/app-error.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { hasPermission } from '../auth/auth.permissions.js';
import { dateRangeQuerySchema, salesReportQuerySchema } from './reports.schemas.js';
import { reportsService } from './reports.service.js';

function throwValidationError(message?: string): never {
  throw new AppError(message ?? 'Rango inválido', 422, 'VALIDATION_ERROR');
}

export function createReportsController() {
  return {
    async getSales(req: Request, res: Response): Promise<void> {
      const parsed = salesReportQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        throwValidationError(parsed.error.issues[0]?.message);
      }

      const { isTest } = getDataScope();
      const data = await reportsService.getSalesReport(isTest, parsed.data);
      res.status(200).json({ data });
    },

    async getRetention(req: Request, res: Response): Promise<void> {
      const parsed = dateRangeQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        throwValidationError(parsed.error.issues[0]?.message);
      }

      const { isTest } = getDataScope();
      const canViewCustomers = hasPermission(req.user!, PERMISSIONS.customersView);

      const data = await reportsService.getRetentionReport(isTest, parsed.data, canViewCustomers);
      res.status(200).json({ data });
    },

    async getPreparationTimes(req: Request, res: Response): Promise<void> {
      const parsed = dateRangeQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        throwValidationError(parsed.error.issues[0]?.message);
      }

      const { isTest } = getDataScope();
      const data = await reportsService.getPreparationTimesReport(isTest, parsed.data);
      res.status(200).json({ data });
    },
  };
}
