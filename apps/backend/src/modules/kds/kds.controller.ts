import type { Request, Response } from 'express';
import { z } from 'zod';

import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { hasPermission } from '../auth/auth.permissions.js';
import { kdsErrors } from './kds.errors.js';
import type { KdsStreamHub } from './kds.hub.js';
import type { KdsService } from './kds.service.js';

const streamQuerySchema = z.strictObject({
  ticket: z.string().trim().min(1),
});

export function createKdsController(service: KdsService, hub: KdsStreamHub) {
  return {
    getQueue: async (_req: Request, res: Response): Promise<void> => {
      const items = await service.getQueue();
      res.status(200).json({ data: items });
    },

    createStreamTicket: (req: Request, res: Response): void => {
      const user = req.user!;
      const canViewFinancials = hasPermission(user, PERMISSIONS.ordersViewFinancials);
      const result = service.issueStreamTicket(user.id, canViewFinancials);
      res.status(201).json(result);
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
