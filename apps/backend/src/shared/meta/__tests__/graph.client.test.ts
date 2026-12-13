import { describe, expect, it, vi } from 'vitest';

import { createWhatsAppClient, WhatsAppApiError } from '../../../modules/whatsapp/index.js';
import { createGraphRequester, type GraphFailure } from '../graph.client.js';

describe('createGraphRequester', () => {
  it('builds versioned URLs and sends the token', async () => {
    const fetchFn = vi.fn(async () => new Response('{}'));
    const graph = createGraphRequester({
      accessToken: 'secret',
      graphApiVersion: 'v27.0',
      timeoutMs: 1000,
      fetchFn,
      toError: () => new Error('unexpected'),
    });

    expect(graph.url('123/messages')).toBe('https://graph.facebook.com/v27.0/123/messages');
    await graph.call(graph.url('me'));
    const [, init] = fetchFn.mock.calls[0] as unknown as [string, RequestInit];
    expect(init.headers).toMatchObject({ Authorization: 'Bearer secret' });
  });

  it('hands Meta error details to the caller to build its own error', async () => {
    const fetchFn = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            error: {
              message: 'Invalid parameter',
              code: 100,
              error_user_msg: 'Falta el permiso',
              error_data: { details: 'catalog_id' },
            },
          }),
          { status: 400 },
        ),
    );
    const toError = vi.fn((failure: GraphFailure) => new Error(failure.message));
    const graph = createGraphRequester({
      accessToken: 't',
      graphApiVersion: 'v27.0',
      timeoutMs: 1000,
      fetchFn,
      toError,
    });

    await expect(graph.call(graph.url('x'))).rejects.toThrow('Invalid parameter');
    expect(toError).toHaveBeenCalledWith({
      status: 400,
      code: 100,
      message: 'Invalid parameter',
      userMessage: 'Falta el permiso',
      details: 'catalog_id',
    });
  });
});

describe('createWhatsAppClient on the shared requester', () => {
  it('sends to /{phone}/messages and returns the message id', async () => {
    const fetchFn = vi.fn(
      async () => new Response(JSON.stringify({ messages: [{ id: 'wamid.1' }] })),
    );
    const client = createWhatsAppClient({
      accessToken: 't',
      phoneNumberId: '555',
      graphApiVersion: 'v27.0',
      fetchFn,
    });

    await expect(client.sendText('573001112233', 'Hola')).resolves.toEqual({
      waMessageId: 'wamid.1',
    });
    const [url] = fetchFn.mock.calls[0] as unknown as [string];
    expect(url).toBe('https://graph.facebook.com/v27.0/555/messages');
  });

  it('raises WhatsAppApiError with Meta status, code and details', async () => {
    const fetchFn = vi.fn(
      async () =>
        new Response(
          JSON.stringify({
            error: { message: 'Re-engagement', code: 131047, error_data: { details: '24h' } },
          }),
          { status: 400 },
        ),
    );
    const client = createWhatsAppClient({
      accessToken: 't',
      phoneNumberId: '555',
      graphApiVersion: 'v27.0',
      fetchFn,
    });

    const error = await client.sendText('573001112233', 'Hola').catch((e: unknown) => e);
    expect(error).toBeInstanceOf(WhatsAppApiError);
    expect(error).toMatchObject({
      metaStatus: 400,
      metaCode: 131047,
      message: 'Re-engagement | 24h',
    });
  });
});
