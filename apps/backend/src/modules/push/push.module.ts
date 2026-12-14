import type { Router } from 'express';
import type { Logger } from 'pino';

import { authenticate } from '../auth/index.js';
import { createPushController } from './push.controller.js';
import { pushRepository } from './push.repository.js';
import { createPushRouter } from './push.routes.js';
import { createWebPushSender, type VapidConfig } from './push.sender.js';
import { createPushService } from './push.service.js';
import type { StaffAlerts } from './push.types.js';

export interface PushRuntime {
  /** Mounted by server.ts at /push. */
  router: Router;
  /** Raised by other modules (the bot when a proof arrives). */
  alerts: StaffAlerts;
}

/** Composition root of staff push notifications. Without VAPID keys nothing is sent. */
export function createPushNotifications({
  vapid,
  logger,
}: {
  vapid: VapidConfig | null;
  logger: Logger;
}): PushRuntime {
  const service = createPushService({
    repository: pushRepository,
    sender: vapid ? createWebPushSender(vapid) : null,
    publicKey: vapid?.publicKey ?? null,
    logger: logger.child({ component: 'push' }),
  });

  return {
    router: createPushRouter(createPushController(service), authenticate),
    alerts: service.alerts,
  };
}
