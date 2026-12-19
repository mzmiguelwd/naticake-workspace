import { type Request, type Response, Router } from 'express';

import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { formatCop, fromCents } from '../../shared/money/index.js';
import type { FakeGateway } from './gateways/fake.gateway.js';
import { FAKE_CHECKOUT_COPY } from './online-payments.constants.js';
import { onlinePaymentsErrors } from './online-payments.errors.js';
import type { OnlinePaymentsService } from './online-payments.service.js';

const escapeHtml = (value: string) =>
  value.replace(/[&<>"']/g, (char) => `&#${char.charCodeAt(0)};`);

/**
 * Brand colors of the app, so the simulated checkout looks like part of Naticake. 100dvh: on
 * phones 100vh is taller than the visible area and the page would scroll.
 */
const PAGE_STYLE = `
  *{box-sizing:border-box}
  html,body{height:100%}
  body{margin:0;min-height:100vh;min-height:100dvh;display:flex;align-items:center;
    justify-content:center;padding:16px;background:#fff8f6;color:#231917;
    font-family:system-ui,-apple-system,"Segoe UI",Roboto,sans-serif}
  main{width:100%;max-width:400px;background:#fff;border-radius:24px;padding:28px;
    box-shadow:0 10px 30px rgba(152,68,62,.12);text-align:center}
  .brand{margin:0 0 4px;color:#98443e;font-weight:800;font-size:22px;letter-spacing:-.01em}
  h1{margin:0 0 16px;font-size:18px}
  .notice{margin:0 0 20px;padding:10px 12px;border-radius:12px;background:#fdecea;
    color:#5c2622;font-size:13px;line-height:1.45}
  .total{margin:0 0 24px;font-size:30px;font-weight:800;color:#98443e}
  button{width:100%;border:0;border-radius:14px;padding:15px;background:#98443e;color:#fff;
    font-size:16px;font-weight:700;cursor:pointer}
  p{line-height:1.5}
`;

function page(title: string, body: string): string {
  return `<!doctype html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escapeHtml(title)}</title><style>${PAGE_STYLE}</style></head><body><main><p class="brand">NatiCake</p><h1>${escapeHtml(title)}</h1>${body}</main></body></html>`;
}

/**
 * Simulated checkout (fake gateway: local development, or test orders in production with
 * TEST_PAYMENT_GATEWAY): GET shows the order and a button; POST simulates an approved payment
 * and runs the same confirmation flow as a Wompi event.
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
          `<p class="notice">${FAKE_CHECKOUT_COPY.notice}</p><p class="total">${escapeHtml(amount)}</p><form method="post"><button type="submit">${FAKE_CHECKOUT_COPY.payButton}</button></form>`,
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
