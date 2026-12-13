import { Router } from 'express';

import {
  createRequestRateLimiter,
  STAFF_ROUTE_RATE_LIMITS,
} from '../../../shared/http/rate-limit.js';
import { PERMISSIONS } from '../../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../../auth/index.js';
import { INBOX_PATHS } from './inbox.constants.js';
import type { InboxController } from './inbox.controller.js';

/** /chats: the WhatsApp inbox shared by Caja and Cocina (chats:view to read, chats:handoff to act). */
export function createInboxRouter(controller: InboxController): Router {
  const router = Router();
  const limit = createRequestRateLimiter(STAFF_ROUTE_RATE_LIMITS.inbox);
  const view = [limit, authenticate, requirePermission(PERMISSIONS.chatsView)];
  const act = [limit, authenticate, requirePermission(PERMISSIONS.chatsHandoff)];

  router.get(INBOX_PATHS.list, ...view, controller.list);
  router.get(INBOX_PATHS.detail, ...view, controller.detail);
  router.get(INBOX_PATHS.media, ...view, controller.media);
  router.post(INBOX_PATHS.take, ...act, controller.take);
  router.post(INBOX_PATHS.reply, ...act, controller.reply);
  router.post(INBOX_PATHS.release, ...act, controller.release);

  return router;
}
