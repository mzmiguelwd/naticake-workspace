import type { Request, Response } from 'express';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { subscribeSchema, unsubscribeSchema } from './push.schemas.js';
import type { PushService } from './push.service.js';

const MAX_USER_AGENT_LENGTH = 200;

export function createPushController(service: PushService) {
  return {
    /** GET /push/config: the VAPID public key (null when notifications are off). */
    config(_req: Request, res: Response): void {
      res.json(service.getConfig());
    },

    /** POST /push/subscriptions: this device starts receiving the staff notifications. */
    async subscribe(req: Request, res: Response): Promise<void> {
      const input = subscribeSchema.parse(req.body);
      const userAgent = req.get('user-agent')?.slice(0, MAX_USER_AGENT_LENGTH) ?? null;
      // authenticate guarantees req.user.
      await service.subscribe(req.user!.id, input, userAgent);
      res.sendStatus(HTTP_STATUS.noContent);
    },

    /** DELETE /push/subscriptions: this device stops receiving them. */
    async unsubscribe(req: Request, res: Response): Promise<void> {
      const { endpoint } = unsubscribeSchema.parse(req.body);
      await service.unsubscribe(req.user!.id, endpoint);
      res.sendStatus(HTTP_STATUS.noContent);
    },
  };
}

export type PushController = ReturnType<typeof createPushController>;
