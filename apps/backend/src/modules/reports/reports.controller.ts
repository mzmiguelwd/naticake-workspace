import type { Request, Response } from 'express';

import { getDataScope } from '../../shared/context/index.js';
import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { hasPermission } from '../auth/index.js';
import { dateRangeQuerySchema, salesReportQuerySchema } from './reports.schemas.js';
import { reportsService } from './reports.service.js';

/** Invalid queries throw a ZodError: the global handler answers 422 with errors per field. */
export function createReportsController() {
  return {
    async getSales(req: Request, res: Response): Promise<void> {
      const query = salesReportQuerySchema.parse(req.query);
      const data = await reportsService.getSalesReport(getDataScope().isTest, query);
      res.status(HTTP_STATUS.ok).json({ data });
    },

    async getRetention(req: Request, res: Response): Promise<void> {
      const query = dateRangeQuerySchema.parse(req.query);
      // authenticate always sets req.user; this guards against a route mounted without it.
      if (!req.user) throw httpErrors.unauthorized();
      const canViewCustomers = hasPermission(req.user, PERMISSIONS.customersView);

      const data = await reportsService.getRetentionReport(
        getDataScope().isTest,
        query,
        canViewCustomers,
      );
      res.status(HTTP_STATUS.ok).json({ data });
    },

    async getPreparationTimes(req: Request, res: Response): Promise<void> {
      const query = dateRangeQuerySchema.parse(req.query);
      const data = await reportsService.getPreparationTimesReport(getDataScope().isTest, query);
      res.status(HTTP_STATUS.ok).json({ data });
    },
  };
}

export type ReportsController = ReturnType<typeof createReportsController>;
