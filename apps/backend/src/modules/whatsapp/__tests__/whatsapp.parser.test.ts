import { describe, expect, it } from 'vitest';

import { parseWebhook } from '../whatsapp.parser.js';
import { webhookPayloadSchema } from '../whatsapp.schemas.js';
import { buildWebhookPayload, textMessage } from './whatsapp.fixtures.js';

const parse = (payload: unknown) => parseWebhook(webhookPayloadSchema.parse(payload));

describe('parseWebhook', () => {
  it('normalizes a text message with the sender profile name', () => {
    const { messages } = parse(buildWebhookPayload([textMessage('wamid.1', 'Hola')]));

    expect(messages).toEqual([
      expect.objectContaining({
        waMessageId: 'wamid.1',
        from: '573001234567',
        profileName: 'Laura',
        type: 'text',
        text: 'Hola',
        media: null,
        isSupported: true,
        phoneNumberId: 'PHONE_ID',
        receivedAt: new Date(1796572800 * 1000),
      }),
    ]);
  });

  it('extracts image media and uses the caption as text', () => {
    const { messages } = parse(
      buildWebhookPayload([
        {
          id: 'wamid.2',
          from: '573001234567',
          type: 'image',
          image: { id: 'MEDIA_1', mime_type: 'image/jpeg', caption: 'Mi comprobante' },
        },
      ]),
    );

    expect(messages[0]).toMatchObject({
      text: 'Mi comprobante',
      media: { kind: 'image', id: 'MEDIA_1', mimeType: 'image/jpeg' },
      isSupported: true,
    });
  });

  it('reads the title of a tapped interactive button', () => {
    const { messages } = parse(
      buildWebhookPayload([
        {
          id: 'wamid.3',
          from: '573001234567',
          type: 'interactive',
          interactive: { button_reply: { id: 'confirm', title: 'Sí, confirmo' } },
        },
      ]),
    );

    expect(messages[0]?.text).toBe('Sí, confirmo');
  });

  it('reads a cart submitted from the catalog', () => {
    const { messages } = parse(
      buildWebhookPayload([
        {
          id: 'wamid.5',
          from: '573001234567',
          type: 'order',
          order: {
            catalog_id: '123',
            product_items: [
              { product_retailer_id: 'p1', quantity: 3, item_price: 11000, currency: 'COP' },
              { product_retailer_id: 'p2', quantity: '2', item_price: 11000, currency: 'COP' },
            ],
          },
        },
      ]),
    );

    expect(messages[0]).toMatchObject({
      isSupported: true,
      order: {
        catalogId: '123',
        items: [
          { productRetailerId: 'p1', quantity: 3 },
          { productRetailerId: 'p2', quantity: 2 },
        ],
      },
    });
  });

  it('flags unsupported types such as audio', () => {
    const { messages } = parse(
      buildWebhookPayload([
        { id: 'wamid.4', from: '573001234567', type: 'audio', audio: { id: 'A' } },
      ]),
    );

    expect(messages[0]).toMatchObject({ isSupported: false, text: null, media: null });
  });

  it('counts delivery statuses without turning them into messages', () => {
    const parsed = parse(
      buildWebhookPayload([], {
        statuses: [{ id: 'wamid.9', status: 'delivered' }, { status: 'read' }],
      }),
    );

    expect(parsed).toEqual({ messages: [], statusCount: 2 });
  });
});
