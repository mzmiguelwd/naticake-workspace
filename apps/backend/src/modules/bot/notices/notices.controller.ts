import type { Request, Response } from 'express';

import { getDataScope } from '../../../shared/context/index.js';
import { HTTP_STATUS } from '../../../shared/http/http-status.js';
import { noticeOrderIdParamSchema } from './notices.schemas.js';
import { notifyOrderCustomerManually } from './notices.service.js';
import type { OrderNoticeDeps } from './notices.types.js';

export function createNoticesController(deps: OrderNoticeDeps) {
  return {
    async notify(req: Request, res: Response): Promise<void> {
      const { id } = noticeOrderIdParamSchema.parse(req.params);
      const result = await notifyOrderCustomerManually(id, getDataScope().isTest, deps);
      res.status(HTTP_STATUS.ok).json(result);
    },
  };
}

export type NoticesController = ReturnType<typeof createNoticesController>;
