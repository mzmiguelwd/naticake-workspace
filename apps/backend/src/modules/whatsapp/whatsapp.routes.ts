import express, { type RequestHandler, Router } from 'express';

import { WHATSAPP_LIMITS, WHATSAPP_PATHS } from './whatsapp.constants.js';
import type { WhatsAppController } from './whatsapp.controller.js';

export interface WhatsAppRouteGuards {
  rateLimit: RequestHandler;
}

export function createWhatsAppRouter(
  controller: WhatsAppController,
  { rateLimit }: WhatsAppRouteGuards,
): Router {
  const router = Router();

  router.use(rateLimit);

  router.get(WHATSAPP_PATHS.webhook, controller.verify);
  // The signature covers the exact bytes Meta sent, so this route reads the raw body.
  // app.ts skips the global JSON parser for /webhooks for the same reason.
  router.post(
    WHATSAPP_PATHS.webhook,
    express.raw({ type: '*/*', limit: WHATSAPP_LIMITS.webhookBodyLimit }),
    controller.receive,
  );

  return router;
}
