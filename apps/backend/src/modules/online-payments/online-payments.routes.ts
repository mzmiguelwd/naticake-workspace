import express, { type Request, type Response, Router } from 'express';
import type { Logger } from 'pino';

import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import type { FakeGateway } from './fake.gateway.js';
import type { OnlinePaymentsService } from './online-payments.service.js';
import { isValidWompiEvent, type WompiEventBody } from './wompi.gateway.js';

const RAW_BODY_LIMIT = '256kb';
const CHECKSUM_HEADER = 'x-event-checksum';
const TRANSACTION_UPDATED = 'transaction.updated';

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
    express.raw({ type: '*/*', limit: RAW_BODY_LIMIT }),
    async (req: Request, res: Response) => {
      let body: WompiEventBody;
      try {
        body = JSON.parse(
          Buffer.isBuffer(req.body) ? req.body.toString('utf8') : '{}',
        ) as WompiEventBody;
      } catch {
        throw httpErrors.badRequest('INVALID_EVENT', 'Evento inválido.');
      }

      if (!isValidWompiEvent(body, eventsSecret, req.get(CHECKSUM_HEADER))) {
        throw httpErrors.unauthorized('INVALID_EVENT_SIGNATURE', 'Firma inválida.');
      }

      const transactionId = (body.data?.transaction as { id?: unknown } | undefined)?.id;
      if (body.event !== TRANSACTION_UPDATED || typeof transactionId !== 'string') {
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

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

function page(title: string, body: string): string {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title></head><body><main><h1>${escapeHtml(title)}</h1>${body}</main></body></html>`;
}

/**
 * Development-only checkout (fake gateway): GET shows the order and a button; POST simulates
 * an approved payment and runs the same confirmation flow as a Wompi event.
 */
export function createFakeCheckoutRouter({
  gateway,
  service,
}: {
  gateway: FakeGateway;
  service: OnlinePaymentsService;
}): Router {
  const router = Router();

  router.get('/:linkId', (req: Request<{ linkId: string }>, res: Response) => {
    const link = gateway.findLink(req.params.linkId);
    if (!link) throw httpErrors.notFound('PAYMENT_LINK_NOT_FOUND', 'Link de pago no encontrado.');

    const amount = new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      maximumFractionDigits: 0,
    }).format(link.amountInCents / 100);
    res
      .status(HTTP_STATUS.ok)
      .type('html')
      .send(
        page(
          `Pago simulado · Pedido #${link.orderNumber}`,
          `<p>Entorno de desarrollo: aquí iría la página de pago de Wompi.</p><p><strong>Total: ${escapeHtml(amount)}</strong></p><form method="post"><button type="submit">Simular pago aprobado</button></form>`,
        ),
      );
  });

  router.post('/:linkId', async (req: Request<{ linkId: string }>, res: Response) => {
    const transaction = gateway.approve(req.params.linkId);
    if (!transaction)
      throw httpErrors.notFound('PAYMENT_LINK_NOT_FOUND', 'Link de pago no encontrado.');

    const outcome = await service.handleTransaction(transaction.id);
    res
      .status(HTTP_STATUS.ok)
      .type('html')
      .send(
        page(
          outcome === 'confirmed' ? '✅ Pago aprobado' : 'Pago ya procesado',
          '<p>Puedes volver a WhatsApp: el bot te confirmará el pedido.</p>',
        ),
      );
  });

  return router;
}
