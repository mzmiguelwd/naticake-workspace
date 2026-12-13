import type { Logger } from 'pino';

import { createRouteRateLimiter } from '../../shared/http/rate-limit.js';
import { WHATSAPP_WEBHOOK_RATE_LIMIT } from './whatsapp.constants.js';
import { createWhatsAppController, type WhatsAppWebhookConfig } from './whatsapp.controller.js';
import { WHATSAPP_ERROR_CODES, whatsappErrors } from './whatsapp.errors.js';
import { createWhatsAppRouter } from './whatsapp.routes.js';
import type { InboundHandler } from './whatsapp.types.js';

export interface WhatsAppModuleOptions {
  config: WhatsAppWebhookConfig | null;
  onInbound: InboundHandler;
  logger: Logger;
}

export function createWhatsAppModule({ config, onInbound, logger }: WhatsAppModuleOptions) {
  return createWhatsAppRouter(createWhatsAppController({ config, onInbound, logger }), {
    rateLimit: createRouteRateLimiter({
      ...WHATSAPP_WEBHOOK_RATE_LIMIT,
      errorCode: WHATSAPP_ERROR_CODES.rateLimited,
      message: whatsappErrors.rateLimitedMessage,
      skipSuccessfulRequests: false,
    }),
  });
}
