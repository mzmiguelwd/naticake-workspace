import { type Request, type Response, Router } from 'express';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { formatCop, fromCents } from '../../shared/money/index.js';
import type { FakeGateway } from './gateways/fake.gateway.js';
import { FAKE_CHECKOUT_COPY } from './online-payments.constants.js';
import { onlinePaymentsErrors } from './online-payments.errors.js';
import type { OnlinePaymentsService } from './online-payments.service.js';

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
    if (!link) throw onlinePaymentsErrors.paymentLinkNotFound();

    const amount = formatCop(fromCents(link.amountInCents));
    res
      .status(HTTP_STATUS.ok)
      .type('html')
      .send(
        page(
          FAKE_CHECKOUT_COPY.title(link.orderNumber),
          `<p>${FAKE_CHECKOUT_COPY.notice}</p><p><strong>${escapeHtml(FAKE_CHECKOUT_COPY.total(amount))}</strong></p><form method="post"><button type="submit">${FAKE_CHECKOUT_COPY.payButton}</button></form>`,
        ),
      );
  });

  router.post('/:linkId', async (req: Request<{ linkId: string }>, res: Response) => {
    const transaction = gateway.approve(req.params.linkId);
    if (!transaction) throw onlinePaymentsErrors.paymentLinkNotFound();

    const outcome = await service.handleTransaction(transaction.id);
    res
      .status(HTTP_STATUS.ok)
      .type('html')
      .send(
        page(
          outcome === 'confirmed'
            ? FAKE_CHECKOUT_COPY.approvedTitle
            : FAKE_CHECKOUT_COPY.alreadyProcessedTitle,
          `<p>${FAKE_CHECKOUT_COPY.backToWhatsApp}</p>`,
        ),
      );
  });

  return router;
}
