import express, { type Request, type Response, Router } from 'express';
import type { Logger } from 'pino';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { isValidWompiEvent, type WompiEventBody } from './gateways/wompi.gateway.js';
import { WOMPI_WEBHOOK } from './online-payments.constants.js';
import { onlinePaymentsErrors } from './online-payments.errors.js';
import type { OnlinePaymentsService } from './online-payments.service.js';

export interface WompiWebhookOptions {
  service: OnlinePaymentsService;
  eventsSecret: string;
  logger: Logger;
}

/**
 * POST /webhooks/wompi. Verifies the event checksum, then confirms the transaction after
 * re-reading it from Wompi. Answers 200 once handled; a 500 makes Wompi retry later.
 */
export function createWompiWebhookRouter({
  service,
  eventsSecret,
  logger,
}: WompiWebhookOptions): Router {
  const router = Router();

  router.post(
    '/',
    express.raw({ type: '*/*', limit: WOMPI_WEBHOOK.rawBodyLimit }),
    async (req: Request, res: Response) => {
      let body: WompiEventBody;
      try {
        body = JSON.parse(
          Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '{}',
        ) as WompiEventBody;
      } catch {
        throw onlinePaymentsErrors.invalidEvent();
      }

      if (!isValidWompiEvent(body, eventsSecret, req.get(WOMPI_WEBHOOK.checksumHeader))) {
        throw onlinePaymentsErrors.invalidEventSignature();
      }

      const transactionId = (body.data?.transaction as { id?: unknown } | undefined)?.id;
      if (body.event !== WOMPI_WEBHOOK.transactionUpdated || typeof transactionId !== 'string') {
        res.sendStatus(HTTP_STATUS.ok);
        return;
      }

      const outcome = await service.handleTransaction(transactionId);
      logger.info({ transactionId, outcome }, 'Wompi event processed');
      res.sendStatus(HTTP_STATUS.ok);
    },
  );

  return router;
}
