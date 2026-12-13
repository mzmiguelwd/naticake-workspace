import { createHash, timingSafeEqual } from 'node:crypto';

import type {
  CreateLinkInput,
  GatewayTransaction,
  PaymentGateway,
} from '../online-payments.types.js';

export const WOMPI_BASE_URLS = {
  sandbox: 'https://sandbox.wompi.co/v1',
  production: 'https://production.wompi.co/v1',
} as const;

const CHECKOUT_BASE_URL = 'https://checkout.wompi.co/l';
const DEFAULT_TIMEOUT_MS = 10_000;

export interface WompiGatewayConfig {
  privateKey: string;
  /** Defaults from the key prefix: prv_test_ → sandbox, otherwise production. */
  apiUrl?: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

interface WompiTransactionBody {
  id?: string;
  status?: string;
  amount_in_cents?: number;
  payment_link_id?: string | null;
}

/** `wompiStatus`, not `status`: the global error handler reads `status` as this API's response code. */
export class WompiApiError extends Error {
  constructor(
    readonly wompiStatus: number,
    message: string,
  ) {
    super(message);
    this.name = 'WompiApiError';
  }
}

export function wompiBaseUrlFor(privateKey: string): string {
  return privateKey.startsWith('prv_test_') ? WOMPI_BASE_URLS.sandbox : WOMPI_BASE_URLS.production;
}

export function toGatewayTransaction(body: WompiTransactionBody): GatewayTransaction | null {
  if (!body.id || typeof body.amount_in_cents !== 'number') return null;
  return {
    id: body.id,
    status: body.status ?? 'UNKNOWN',
    amountInCents: body.amount_in_cents,
    paymentLinkId: body.payment_link_id ?? null,
  };
}

/** Wompi REST adapter: single-use payment links and authoritative transaction reads. */
export function createWompiGateway({
  privateKey,
  apiUrl = wompiBaseUrlFor(privateKey),
  fetchFn = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: WompiGatewayConfig): PaymentGateway {
  async function call(path: string, init: RequestInit = {}): Promise<Response> {
    return fetchFn(`${apiUrl}${path}`, {
      ...init,
      headers: {
        Accept: 'application/json',
        Authorization: `Bearer ${privateKey}`,
        ...init.headers,
      },
      signal: AbortSignal.timeout(timeoutMs),
    });
  }

  return {
    name: 'wompi',

    async createPaymentLink({
      orderId,
      orderNumber,
      amountInCents,
      expiresAt,
      description,
    }: CreateLinkInput) {
      const response = await call('/payment_links', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          name: `Naticake pedido #${orderNumber}`,
          description,
          single_use: true,
          collect_shipping: false,
          currency: 'COP',
          amount_in_cents: amountInCents,
          expires_at: expiresAt.toISOString(),
          sku: orderId,
        }),
      });

      const body = (await response.json().catch(() => null)) as { data?: { id?: string } } | null;
      if (!response.ok || !body?.data?.id) {
        throw new WompiApiError(
          response.status,
          `Wompi could not create the payment link (${response.status})`,
        );
      }

      return { providerLinkId: body.data.id, url: `${CHECKOUT_BASE_URL}/${body.data.id}` };
    },

    async getTransaction(transactionId) {
      const response = await call(`/transactions/${encodeURIComponent(transactionId)}`);
      if (response.status === 404) return null;
      if (!response.ok) {
        throw new WompiApiError(
          response.status,
          `Wompi transaction lookup failed (${response.status})`,
        );
      }

      const body = (await response.json()) as { data?: WompiTransactionBody };
      return body.data ? toGatewayTransaction(body.data) : null;
    },
  };
}

// ---------------------------------------------------------------------------
// Events (webhook) signature
// ---------------------------------------------------------------------------

export interface WompiEventBody {
  event?: string;
  data?: Record<string, unknown>;
  signature?: { properties?: string[]; checksum?: string };
  timestamp?: number;
}

function readPath(source: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (value, key) =>
        value && typeof value === 'object' ? (value as Record<string, unknown>)[key] : undefined,
      source,
    );
}

/**
 * Verifies a Wompi event: SHA-256 of the values named in `signature.properties` (read from
 * `data`, in order) + `timestamp` + the events secret, compared with the checksum in constant
 * time. The property list is read from each event because Wompi may change it.
 */
export function isValidWompiEvent(
  body: WompiEventBody,
  eventsSecret: string,
  headerChecksum?: string,
): boolean {
  const properties = body.signature?.properties;
  const received = (headerChecksum ?? body.signature?.checksum ?? '').toLowerCase();
  if (!properties?.length || typeof body.timestamp !== 'number' || !received) return false;

  const values = properties.map((property) => readPath(body.data, property));
  if (values.some((value) => value === undefined || value === null)) return false;

  const expected = createHash('sha256')
    .update(`${values.map(String).join('')}${body.timestamp}${eventsSecret}`)
    .digest('hex');

  const a = Buffer.from(expected, 'utf8');
  const b = Buffer.from(received, 'utf8');
  return a.length === b.length && timingSafeEqual(a, b);
}
