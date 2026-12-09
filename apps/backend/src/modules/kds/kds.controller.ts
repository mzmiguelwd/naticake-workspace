import type { Request, Response } from 'express';

import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { hasPermission } from '../auth/index.js';
import { kdsErrors } from './kds.errors.js';
import type { KdsStreamHub } from './kds.hub.js';
import { streamQuerySchema } from './kds.schemas.js';
import type { KdsService } from './kds.service.js';

export function createKdsController(service: KdsService, hub: KdsStreamHub) {
  return {
    getQueue: async (_req: Request, res: Response): Promise<void> => {
      const items = await service.getQueue();
      res.status(HTTP_STATUS.ok).json({ data: items });
    },

    createStreamTicket: (req: Request, res: Response): void => {
      // authenticate always sets req.user; this guards against a route mounted without it.
      const user = req.user;
      if (!user) throw httpErrors.unauthorized();
      const canViewFinancials = hasPermission(user, PERMISSIONS.ordersViewFinancials);
      const result = service.issueStreamTicket(user.id, canViewFinancials);
      res.status(HTTP_STATUS.created).json(result);
    },

    stream: (req: Request, res: Response): void => {
      const parsed = streamQuerySchema.safeParse(req.query);
      if (!parsed.success) {
        throw kdsErrors.invalidStreamTicket();
      }

      const payload = service.consumeStreamTicket(parsed.data.ticket);
      const subscriberId = hub.subscribe(res, payload);

      req.on('close', () => {
        hub.unsubscribe(subscriberId);
      });
    },
  };
}
