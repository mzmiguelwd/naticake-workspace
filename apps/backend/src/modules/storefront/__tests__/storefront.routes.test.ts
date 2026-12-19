import express from 'express';
import request from 'supertest';
import { describe, expect, it } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { createStorefrontModule } from '../storefront.module.js';

const PAGE_SETTINGS = {
  fortuneNotes: ['Se vale pedir dos.'],
  heroTitle: 'Caigamos en la tentación',
  heroTagline: 'Galletas artesanales en Cali.',
  heroMainImageUrl: '/uploads/storefront/main.jpg',
  heroLeftImageUrl: null,
  heroRightImageUrl: null,
  storePlace: 'Centro Comercial Jardín Plaza',
  storePlaceDetail: 'Plazoleta de H&M',
  storeCity: 'Cali, Valle del Cauca',
  instagramHandle: 'naticake___',
  tiktokHandle: null,
};

function buildApp() {
  const app = express();
  app.use(
    '/storefront',
    createStorefrontModule({
      getMenu: async () => [],
      getActiveCombos: async () => [],
      getSchedule: async () => ({ weekly: [], exceptions: [] }),
      getPageSettings: async () => PAGE_SETTINGS,
      now: () => new Date('2026-12-14T20:00:00.000Z'),
    }),
  );
  app.use(errorHandler);
  return app;
}

describe('GET /storefront', () => {
  it('answers without signing in and lets the answer be cached briefly', async () => {
    const res = await request(buildApp()).get('/storefront');

    expect(res.status).toBe(200);
    expect(res.headers['cache-control']).toBe('public, max-age=60');
    expect(res.body).toMatchObject({ categories: [], combos: [], hours: { isOpenNow: false } });
  });

  it('only reads: other methods are not routes', async () => {
    const res = await request(buildApp()).post('/storefront').send({});

    expect(res.status).toBe(404);
  });
});
