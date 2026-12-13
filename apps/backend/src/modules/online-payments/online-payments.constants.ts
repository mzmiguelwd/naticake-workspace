import { formatCop } from '../../shared/money/index.js';
import { MINUTE_MS } from '../../shared/time/time.constants.js';

/** Overdue links are expired (and their orders cancelled) this often. */
export const EXPIRATION_INTERVAL_MS = MINUTE_MS;

export const WEBHOOK_PATHS = {
  wompi: 'wompi',
  fakeCheckout: 'fake-pay',
} as const;

/**
 * Webhooks skip the global limiter (they come from a few provider IPs), so each payment router
 * has its own. Wompi retries a few times per event; the simulated checkout is a browser page.
 */
export const PAYMENT_ROUTES_RATE_LIMIT = { windowMs: MINUTE_MS, limit: 120 } as const;

export const WOMPI_WEBHOOK = {
  rawBodyLimit: '256kb',
  checksumHeader: 'x-event-checksum',
  transactionUpdated: 'transaction.updated',
} as const;

/** Stored as the cancellation reason (5 to 200 characters, as the state machine requires). */
export const EXPIRED_CANCEL_REASON = 'Pago en línea no recibido antes del vencimiento del link.';

/** Customer-facing WhatsApp messages (Spanish). */
export const PAYMENT_MESSAGES = {
  approved: (orderNumber: number, total: number) =>
    `✅ ¡Pago recibido! Tu pedido *#${orderNumber}* por *${formatCop(total)}* quedó confirmado y ya pasó a preparación 👩‍🍳. Te aviso cuando esté listo.`,
  expired: (orderNumber: number) =>
    `⌛ El link de pago del pedido *#${orderNumber}* venció y el pedido se canceló. Si todavía lo quieres, escríbeme y lo armamos de nuevo 🍪`,
} as const;

/** Development checkout page (fake gateway), shown in the browser (Spanish). */
export const FAKE_CHECKOUT_COPY = {
  title: (orderNumber: number) => `Pago simulado · Pedido #${orderNumber}`,
  notice: 'Pago simulado para pedidos de prueba: aquí iría la página de pago de Wompi.',
  payButton: 'Simular pago aprobado',
  approvedTitle: '✅ Pago aprobado',
  alreadyProcessedTitle: 'Pago ya procesado',
  backToWhatsApp: 'Puedes volver a WhatsApp: el bot te confirmará el pedido.',
} as const;
