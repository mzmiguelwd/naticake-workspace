import { createHmac } from 'node:crypto';

import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { createLogger } from '../../../shared/logger/create-logger.js';
import { createWhatsAppController } from '../whatsapp.controller.js';
import { createWhatsAppRouter } from '../whatsapp.routes.js';
import type { InboundHandler } from '../whatsapp.types.js';
import { buildWebhookPayload, textMessage } from './whatsapp.fixtures.js';

const config = { verifyToken: 'verify-me', appSecret: 'app-secret' };
const logger = createLogger({ level: 'silent' });
const passThrough: RequestHandler = (_req, _res, next) => next();

function createApp(onInbound: InboundHandler = vi.fn(async () => undefined), withConfig = true) {
  const app = express();
  app.use((req, _res, next) => {
    req.log = logger;
    next();
  });
  app.use(
    '/webhooks/whatsapp',
    createWhatsAppRouter(
      createWhatsAppController({ config: withConfig ? config : null, onInbound, logger }),
      { rateLimit: passThrough },
    ),
  );
  app.use(errorHandler);
  return app;
}

const signedPost = (app: express.Express, payload: unknown, secret = config.appSecret) => {
  const raw = JSON.stringify(payload);
  const signature = `sha256=${createHmac('sha256', secret).update(raw).digest('hex')}`;

  return request(app)
    .post('/webhooks/whatsapp')
    .set('Content-Type', 'application/json')
    .set('X-Hub-Signature-256', signature)
    .send(raw);
};

describe('GET /webhooks/whatsapp (verification)', () => {
  it('echoes the challenge when the verify token matches', async () => {
    const res = await request(createApp()).get('/webhooks/whatsapp').query({
      'hub.mode': 'subscribe',
      'hub.verify_token': 'verify-me',
      'hub.challenge': '12345',
    });

    expect(res.status).toBe(200);
    expect(res.text).toBe('12345');
  });

  it('never reflects a challenge that is not a number', async () => {
    const res = await request(createApp()).get('/webhooks/whatsapp').query({
      'hub.mode': 'subscribe',
      'hub.verify_token': 'verify-me',
      'hub.challenge': '<script>alert(1)</script>',
    });

    expect(res.status).toBeGreaterThanOrEqual(400);
    expect(res.text).not.toContain('<script>');
  });

  it('answers 403 with a wrong token', async () => {
    const res = await request(createApp())
      .get('/webhooks/whatsapp')
      .query({ 'hub.mode': 'subscribe', 'hub.verify_token': 'nope', 'hub.challenge': '12345' });

    expect(res.status).toBe(403);
  });

  it('answers 503 when WhatsApp is not configured', async () => {
    const res = await request(createApp(undefined, false)).get('/webhooks/whatsapp');

    // Like every 5xx, the public code is masked by the global error handler.
    expect(res.status).toBe(503);
    expect(res.body.error.code).toBe('INTERNAL_ERROR');
  });
});

describe('POST /webhooks/whatsapp', () => {
  it('acknowledges a signed payload and hands the messages to the bot', async () => {
    const onInbound = vi.fn(async () => undefined);
    const res = await signedPost(
      createApp(onInbound),
      buildWebhookPayload([textMessage('wamid.1', 'Hola')]),
    );

    expect(res.status).toBe(200);
    expect(onInbound).toHaveBeenCalledTimes(1);
    expect(onInbound).toHaveBeenCalledWith([
      expect.objectContaining({ waMessageId: 'wamid.1', text: 'Hola' }),
    ]);
  });

  it('rejects an invalid signature with 401 and never calls the bot', async () => {
    const onInbound = vi.fn(async () => undefined);
    const res = await signedPost(
      createApp(onInbound),
      buildWebhookPayload([textMessage('wamid.1', 'Hola')]),
      'wrong',
    );

    expect(res.status).toBe(401);
    expect(onInbound).not.toHaveBeenCalled();
  });

  it('acknowledges delivery statuses without calling the bot', async () => {
    const onInbound = vi.fn(async () => undefined);
    const res = await signedPost(
      createApp(onInbound),
      buildWebhookPayload([], { statuses: [{ id: 'wamid.1', status: 'delivered' }] }),
    );

    expect(res.status).toBe(200);
    expect(onInbound).not.toHaveBeenCalled();
  });

  it('still answers 200 for a signed payload it does not recognize', async () => {
    const onInbound = vi.fn(async () => undefined);
    const res = await signedPost(createApp(onInbound), { unexpected: true });

    expect(res.status).toBe(200);
    expect(onInbound).not.toHaveBeenCalled();
  });

  it('answers 200 even if the bot fails afterwards', async () => {
    const onInbound = vi.fn(async () => {
      throw new Error('database down');
    });
    const res = await signedPost(
      createApp(onInbound),
      buildWebhookPayload([textMessage('wamid.1', 'Hola')]),
    );

    expect(res.status).toBe(200);
  });
});
