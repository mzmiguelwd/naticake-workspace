import type { Request, Response } from 'express';
import type { Logger } from 'pino';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { SIGNATURE_HEADER } from './whatsapp.constants.js';
import { whatsappErrors } from './whatsapp.errors.js';
import { parseWebhook } from './whatsapp.parser.js';
import { verificationQuerySchema, webhookPayloadSchema } from './whatsapp.schemas.js';
import { isValidMetaSignature } from './whatsapp.signature.js';
import type { InboundHandler } from './whatsapp.types.js';

export interface WhatsAppWebhookConfig {
  verifyToken: string;
  appSecret: string;
}

export interface WhatsAppControllerDependencies {
  /** Null when the WhatsApp credentials are not configured: every call answers 503. */
  config: WhatsAppWebhookConfig | null;
  onInbound: InboundHandler;
  logger: Logger;
}

const SUBSCRIBE_MODE = 'subscribe';

export function createWhatsAppController({
  config,
  onInbound,
  logger,
}: WhatsAppControllerDependencies) {
  return {
    /** Meta's one-time verification handshake when the webhook URL is registered (RF-HT14-1). */
    verify(req: Request, res: Response): void {
      if (!config) throw whatsappErrors.notConfigured();

      const query = verificationQuerySchema.parse(req.query);
      const isValid =
        query['hub.mode'] === SUBSCRIBE_MODE && query['hub.verify_token'] === config.verifyToken;
      // Meta's challenge is a number. Echoing it back as a parsed integer (never the raw
      // string) means nothing a caller sends can be reflected in the response.
      const challenge = Number.parseInt(query['hub.challenge'] ?? '', 10);
      if (!isValid || !Number.isSafeInteger(challenge) || challenge < 0) {
        throw whatsappErrors.verificationFailed();
      }

      res.status(HTTP_STATUS.ok).type('text/plain').send(String(challenge));
    },

    /**
     * Receives messages and receipts. Answers 200 as soon as the signature is valid
     * (RF-HT14-3) and hands the messages to the bot afterwards, so Meta never waits on the LLM.
     */
    receive(req: Request, res: Response): void {
      if (!config) throw whatsappErrors.notConfigured();

      const rawBody = Buffer.isBuffer(req.body) ? req.body : Buffer.alloc(0);
      if (!isValidMetaSignature(rawBody, req.get(SIGNATURE_HEADER), config.appSecret)) {
        throw whatsappErrors.invalidSignature();
      }

      // A valid signature with a body we do not understand is still acknowledged: a non-200
      // makes Meta retry the same payload for hours.
      let parsed: ReturnType<typeof parseWebhook> = { messages: [], statusCount: 0 };
      try {
        const json: unknown = JSON.parse(rawBody.toString('utf8'));
        const payload = webhookPayloadSchema.safeParse(json);
        if (payload.success) parsed = parseWebhook(payload.data);
        else req.log.warn({ issues: payload.error.issues.length }, 'Unrecognized WhatsApp payload');
      } catch {
        req.log.warn('WhatsApp webhook body is not valid JSON');
      }

      res.sendStatus(HTTP_STATUS.ok);

      if (parsed.statusCount > 0) {
        req.log.debug({ statusCount: parsed.statusCount }, 'WhatsApp delivery statuses received');
      }
      if (parsed.messages.length === 0) return;

      onInbound(parsed.messages).catch((error: unknown) => {
        logger.error({ err: error }, 'Failed to handle inbound WhatsApp messages');
      });
    },
  };
}

export type WhatsAppController = ReturnType<typeof createWhatsAppController>;
