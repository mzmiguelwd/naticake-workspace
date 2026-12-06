import type { Request, Response } from 'express';

import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import {
  exceptionDateParamSchema,
  updateBusinessSettingsSchema,
  updateWeeklyHoursSchema,
  upsertExceptionSchema,
} from './settings.schemas.js';
import type { SettingsService } from './settings.service.js';

export function createSettingsController(settingsService: SettingsService) {
  return {
    async getBusiness(_req: Request, res: Response): Promise<void> {
      res.status(HTTP_STATUS.ok).json(await settingsService.getBusinessConfig());
    },

    async updateBusiness(req: Request, res: Response): Promise<void> {
      const input = updateBusinessSettingsSchema.parse(req.body);
      // authenticate always sets req.user; this guards against a route mounted without it.
      const user = req.user;
      if (!user) throw httpErrors.unauthorized();

      res.status(HTTP_STATUS.ok).json(await settingsService.updateSettings(input, user.id));
    },

    async updateWeeklyHours(req: Request, res: Response): Promise<void> {
      const input = updateWeeklyHoursSchema.parse(req.body);

      res.status(HTTP_STATUS.ok).json(await settingsService.updateWeeklyHours(input));
    },

    async upsertException(req: Request, res: Response): Promise<void> {
      const { date } = exceptionDateParamSchema.parse(req.params);
      const input = upsertExceptionSchema.parse(req.body);

      res.status(HTTP_STATUS.ok).json(await settingsService.upsertException(date, input));
    },

    async removeException(req: Request, res: Response): Promise<void> {
      const { date } = exceptionDateParamSchema.parse(req.params);
      await settingsService.removeException(date);

      res.status(HTTP_STATUS.noContent).end();
    },
  };
}

export type SettingsController = ReturnType<typeof createSettingsController>;
