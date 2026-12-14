import type { Logger } from 'pino';
import { describe, expect, it, vi } from 'vitest';

import { createPushService } from '../push.service.js';
import type { PushPayload, PushSender, StoredPushSubscription } from '../push.types.js';

const logger = { warn: vi.fn(), error: vi.fn() } as unknown as Logger;

const device = (endpoint: string): StoredPushSubscription => ({
  endpoint,
  p256dh: 'p256dh-key',
  auth: 'auth-key',
});

function setup(options: { sender?: PushSender | null; devices?: StoredPushSubscription[] } = {}) {
  const repository = {
    upsert: vi.fn(async () => undefined),
    remove: vi.fn(async () => undefined),
    removeGone: vi.fn(async () => undefined),
    findTransferVerifiers: vi.fn(async () => options.devices ?? [device('https://push.test/a')]),
  };
  const sent: PushPayload[] = [];
  const sender: PushSender =
    options.sender ??
    (async (_subscription, payload) => {
      sent.push(payload);
      return 'sent';
    });
  const service = createPushService({
    repository,
    sender: options.sender === null ? null : sender,
    publicKey: 'public-key',
    logger,
  });
  return { service, repository, sent };
}

describe('push service', () => {
  it('tells the verifiers a proof is waiting, with no customer data, and opens the chat', async () => {
    const { service, repository, sent } = setup();

    await service.alerts.proofReceived({ sessionId: 'session-1', isTest: false, orderNumber: 128 });

    expect(repository.findTransferVerifiers).toHaveBeenCalledWith(false);
    expect(sent).toEqual([
      {
        title: 'Comprobante por verificar',
        body: 'Pedido #128: revisa el pago en Chats y confírmalo.',
        url: '/chats?id=session-1',
        tag: 'chat-session-1',
      },
    ]);
  });

  it('marks test proofs and sends them only to the test scope', async () => {
    const { service, repository, sent } = setup();

    await service.alerts.proofReceived({ sessionId: 's', isTest: true, orderNumber: null });

    expect(repository.findTransferVerifiers).toHaveBeenCalledWith(true);
    expect(sent[0]?.title).toBe('[Prueba] Un cliente envió un archivo');
  });

  it('forgets devices the push service says are gone', async () => {
    const { service, repository } = setup({
      devices: [device('https://push.test/gone'), device('https://push.test/ok')],
      sender: async (subscription) => (subscription.endpoint.endsWith('gone') ? 'gone' : 'sent'),
    });

    await service.alerts.proofReceived({ sessionId: 's', isTest: false, orderNumber: 1 });

    expect(repository.removeGone).toHaveBeenCalledTimes(1);
    expect(repository.removeGone).toHaveBeenCalledWith('https://push.test/gone');
  });

  it('does nothing without VAPID keys, and hides the public key', async () => {
    const { service, repository } = setup({ sender: null });

    await service.alerts.proofReceived({ sessionId: 's', isTest: false, orderNumber: 1 });

    expect(repository.findTransferVerifiers).not.toHaveBeenCalled();
    expect(service.getConfig()).toEqual({ publicKey: null });
  });

  it('never throws to the conversation that raised the alert', async () => {
    const { service, repository } = setup();
    repository.findTransferVerifiers.mockRejectedValueOnce(new Error('database down'));

    await expect(
      service.alerts.proofReceived({ sessionId: 's', isTest: false, orderNumber: 1 }),
    ).resolves.toBeUndefined();
  });
});
