import { createHash } from 'node:crypto';

import { describe, expect, it, vi } from 'vitest';

import { createWompiGateway, isValidWompiEvent, wompiBaseUrlFor } from '../wompi.gateway.js';

const SECRET = 'test_events_secret';

function signedEvent(overrides: { status?: string; secret?: string } = {}) {
  const transaction = {
    id: '1234-1610641025-49201',
    status: overrides.status ?? 'APPROVED',
    amount_in_cents: 1600000,
    payment_link_id: 'LINK1',
  };
  const timestamp = 1796572800;
  const properties = ['transaction.id', 'transaction.status', 'transaction.amount_in_cents'];
  const checksum = createHash('sha256')
    .update(
      `${transaction.id}${transaction.status}${transaction.amount_in_cents}${timestamp}${overrides.secret ?? SECRET}`,
    )
    .digest('hex');

  return {
    event: 'transaction.updated',
    data: { transaction },
    signature: { properties, checksum },
    timestamp,
  };
}

describe('isValidWompiEvent', () => {
  it('accepts the documented checksum (case-insensitive)', () => {
    const event = signedEvent();
    expect(isValidWompiEvent(event, SECRET)).toBe(true);
    expect(isValidWompiEvent(event, SECRET, event.signature.checksum.toUpperCase())).toBe(true);
  });

  it('rejects another secret, tampered data and missing fields', () => {
    expect(isValidWompiEvent(signedEvent({ secret: 'other' }), SECRET)).toBe(false);

    const tampered = signedEvent();
    tampered.data.transaction.amount_in_cents = 100;
    expect(isValidWompiEvent(tampered, SECRET)).toBe(false);

    expect(isValidWompiEvent({ event: 'transaction.updated' }, SECRET)).toBe(false);
  });
});

describe('Wompi gateway', () => {
  it('derives the base URL from the key prefix', () => {
    expect(wompiBaseUrlFor('prv_test_abc')).toBe('https://sandbox.wompi.co/v1');
    expect(wompiBaseUrlFor('prv_prod_abc')).toBe('https://production.wompi.co/v1');
  });

  it('creates a single-use COP link and builds the checkout URL', async () => {
    const fetchFn = vi.fn(
      async () => new Response(JSON.stringify({ data: { id: '3Z0Cfi' } }), { status: 201 }),
    );
    const gateway = createWompiGateway({ privateKey: 'prv_test_key', fetchFn });

    const link = await gateway.createPaymentLink({
      orderId: 'order-1',
      orderNumber: 128,
      amountInCents: 1600000,
      expiresAt: new Date('2026-12-08T20:00:00Z'),
      description: 'Pedido #128',
    });

    expect(link).toEqual({ providerLinkId: '3Z0Cfi', url: 'https://checkout.wompi.co/l/3Z0Cfi' });
    const [url, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(url).toBe('https://sandbox.wompi.co/v1/payment_links');
    expect((init.headers as Record<string, string>).Authorization).toBe('Bearer prv_test_key');
    expect(JSON.parse(String(init.body))).toMatchObject({
      single_use: true,
      currency: 'COP',
      amount_in_cents: 1600000,
      expires_at: '2026-12-08T20:00:00.000Z',
      sku: 'order-1',
    });
  });

  it('reads transactions authoritatively and returns null for unknown ids', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: { id: 'tx1', status: 'APPROVED', amount_in_cents: 500, payment_link_id: 'L' },
          }),
        ),
      )
      .mockResolvedValueOnce(new Response('{}', { status: 404 }));
    const gateway = createWompiGateway({ privateKey: 'prv_test_key', fetchFn });

    await expect(gateway.getTransaction('tx1')).resolves.toEqual({
      id: 'tx1',
      status: 'APPROVED',
      amountInCents: 500,
      paymentLinkId: 'L',
    });
    await expect(gateway.getTransaction('nope')).resolves.toBeNull();
  });
});
