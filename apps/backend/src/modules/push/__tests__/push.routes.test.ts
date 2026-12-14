import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { createPushController } from '../push.controller.js';
import { createPushRouter } from '../push.routes.js';
import type { PushService } from '../push.service.js';

const signedIn: RequestHandler = (req, _res, next) => {
  req.user = { id: 'user-1' } as never;
  next();
};

function buildApp(service: Partial<PushService>) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.log = { error: vi.fn(), warn: vi.fn() } as unknown as typeof req.log;
    next();
  });
  app.use('/push', createPushRouter(createPushController(service as PushService), signedIn));
  app.use(errorHandler);
  return app;
}

const subscription = {
  endpoint: 'https://fcm.googleapis.com/fcm/send/abc',
  expirationTime: null,
  keys: { p256dh: 'p256dh-key', auth: 'auth-key' },
};

describe('push routes', () => {
  it('answers the public key so the browser can subscribe', async () => {
    const res = await request(buildApp({ getConfig: () => ({ publicKey: 'public-key' }) })).get(
      '/push/config',
    );

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ publicKey: 'public-key' });
  });

  it('saves this device for the signed-in user', async () => {
    const subscribe = vi.fn(async () => undefined);
    const res = await request(buildApp({ subscribe }))
      .post('/push/subscriptions')
      .set('User-Agent', 'Safari iPhone')
      .send(subscription);

    expect(res.status).toBe(204);
    expect(subscribe).toHaveBeenCalledWith(
      'user-1',
      expect.objectContaining({ endpoint: subscription.endpoint }),
      'Safari iPhone',
    );
  });

  it('rejects an endpoint that is not https', async () => {
    const subscribe = vi.fn(async () => undefined);
    const res = await request(buildApp({ subscribe }))
      .post('/push/subscriptions')
      .send({ ...subscription, endpoint: 'http://evil.test/x' });

    expect(res.status).toBe(422);
    expect(subscribe).not.toHaveBeenCalled();
  });

  it('turns this device off', async () => {
    const unsubscribe = vi.fn(async () => undefined);
    const res = await request(buildApp({ unsubscribe }))
      .delete('/push/subscriptions')
      .send({ endpoint: subscription.endpoint });

    expect(res.status).toBe(204);
    expect(unsubscribe).toHaveBeenCalledWith('user-1', subscription.endpoint);
  });
});
