import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { httpErrors } from '../../../shared/errors/app-error.js';
import { errorHandler } from '../../../shared/errors/error-handler.js';
import { createSettingsController } from '../settings.controller.js';
import { settingsErrors } from '../settings.errors.js';
import { createSettingsRouter } from '../settings.routes.js';
import type { SettingsService } from '../settings.service.js';

const USER_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

const allowAll: RequestHandler = (_req, _res, next) => next();
const forbid: RequestHandler = (_req, _res, next) => next(httpErrors.forbidden());

const week = [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
  weekday,
  isOpen: weekday !== 0,
  opensAt: '09:00',
  closesAt: '18:00',
}));

function buildService(overrides: Partial<SettingsService> = {}): SettingsService {
  return {
    getBusinessConfig: vi.fn(),
    getSchedule: vi.fn(),
    getSettings: vi.fn(),
    updateWeeklyHours: vi.fn(async () => week),
    upsertException: vi.fn(),
    removeException: vi.fn(async () => undefined),
    updateSettings: vi.fn(),
    ...overrides,
  } as SettingsService;
}

function createApp(service: SettingsService, requireManage: RequestHandler = allowAll) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.log = { error: vi.fn() } as unknown as typeof req.log;
    req.user = { id: USER_ID } as typeof req.user;
    next();
  });
  app.use(
    '/settings',
    createSettingsRouter(createSettingsController(service), {
      authenticate: allowAll,
      requireManage,
    }),
  );
  app.use(errorHandler);

  return app;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('settings routes', () => {
  it('rejects users without settings:manage with 403', async () => {
    const service = buildService();
    const res = await request(createApp(service, forbid)).get('/settings/business');

    expect(res.status).toBe(403);
    expect(service.getBusinessConfig).not.toHaveBeenCalled();
  });

  it('returns the business configuration', async () => {
    const config = {
      settings: { botEnabled: true },
      weeklyHours: week,
      exceptions: [],
      upcoming: [],
    };
    const service = buildService({ getBusinessConfig: vi.fn(async () => config) as never });

    const res = await request(createApp(service)).get('/settings/business');

    expect(res.status).toBe(200);
    expect(res.body.weeklyHours).toHaveLength(7);
  });

  it('replaces the weekly hours with a valid week', async () => {
    const service = buildService();
    const res = await request(createApp(service))
      .put('/settings/business/hours')
      .send({ days: week });

    expect(res.status).toBe(200);
    expect(service.updateWeeklyHours).toHaveBeenCalledWith({ days: week });
  });

  it('rejects a week with fewer than 7 days', async () => {
    const service = buildService();
    const res = await request(createApp(service))
      .put('/settings/business/hours')
      .send({ days: week.slice(0, 6) });

    expect(res.status).toBe(422);
    expect(service.updateWeeklyHours).not.toHaveBeenCalled();
  });

  it('rejects a closing time before the opening time', async () => {
    const service = buildService();
    const badWeek = week.map((day) => (day.weekday === 1 ? { ...day, closesAt: '08:00' } : day));
    const res = await request(createApp(service))
      .put('/settings/business/hours')
      .send({ days: badWeek });

    expect(res.status).toBe(422);
  });

  it('upserts an extended-hours exception', async () => {
    const saved = {
      date: '2026-12-20',
      isOpen: true,
      opensAt: '08:00',
      closesAt: '22:00',
      note: null,
    };
    const service = buildService({ upsertException: vi.fn(async () => saved) });

    const res = await request(createApp(service))
      .put('/settings/business/exceptions/2026-12-20')
      .send({ isOpen: true, opensAt: '08:00', closesAt: '22:00' });

    expect(res.status).toBe(200);
    expect(service.upsertException).toHaveBeenCalledWith('2026-12-20', {
      isOpen: true,
      opensAt: '08:00',
      closesAt: '22:00',
    });
  });

  it('requires times when an exception opens the business', async () => {
    const service = buildService();
    const res = await request(createApp(service))
      .put('/settings/business/exceptions/2026-12-20')
      .send({ isOpen: true });

    expect(res.status).toBe(422);
    expect(service.upsertException).not.toHaveBeenCalled();
  });

  it('rejects impossible dates', async () => {
    const service = buildService();
    const res = await request(createApp(service))
      .put('/settings/business/exceptions/2026-02-30')
      .send({ isOpen: false });

    expect(res.status).toBe(422);
  });

  it('returns 404 when deleting a missing exception', async () => {
    const service = buildService({
      removeException: vi.fn(async () => {
        throw settingsErrors.exceptionNotFound();
      }),
    });

    const res = await request(createApp(service)).delete(
      '/settings/business/exceptions/2026-12-20',
    );

    expect(res.status).toBe(404);
    expect(res.body.error.code).toBe('HOURS_EXCEPTION_NOT_FOUND');
  });

  it('updates settings recording the current user', async () => {
    const service = buildService({
      updateSettings: vi.fn(async () => ({ botEnabled: false })) as never,
    });

    const res = await request(createApp(service))
      .patch('/settings/business')
      .send({ botEnabled: false });

    expect(res.status).toBe(200);
    expect(service.updateSettings).toHaveBeenCalledWith({ botEnabled: false }, USER_ID);
  });

  it('trims transfer instructions, clears them when blank and rejects very short ones', async () => {
    const service = buildService({ updateSettings: vi.fn(async () => ({})) as never });
    const app = createApp(service);

    await request(app)
      .patch('/settings/business')
      .send({ transferInstructions: '  Nequi 300 000 0000 a nombre de Natalia  ' });
    await request(app).patch('/settings/business').send({ transferInstructions: '   ' });
    const tooShort = await request(app)
      .patch('/settings/business')
      .send({ transferInstructions: 'Nequi' });

    expect(service.updateSettings).toHaveBeenNthCalledWith(
      1,
      { transferInstructions: 'Nequi 300 000 0000 a nombre de Natalia' },
      USER_ID,
    );
    expect(service.updateSettings).toHaveBeenNthCalledWith(
      2,
      { transferInstructions: null },
      USER_ID,
    );
    expect(tooShort.status).toBe(422);
  });

  it('trims the fortune notes and rejects an empty list or a note too long', async () => {
    const service = buildService({ updateSettings: vi.fn(async () => ({})) as never });
    const app = createApp(service);

    const ok = await request(app)
      .patch('/settings/business')
      .send({ fortuneNotes: ['  Se vale pedir dos.  ', 'Hoy la tentación gana.'] });
    const empty = await request(app).patch('/settings/business').send({ fortuneNotes: [] });
    const tooLong = await request(app)
      .patch('/settings/business')
      .send({ fortuneNotes: ['x'.repeat(81)] });

    expect(ok.status).toBe(200);
    expect(service.updateSettings).toHaveBeenCalledWith(
      { fortuneNotes: ['Se vale pedir dos.', 'Hoy la tentación gana.'] },
      USER_ID,
    );
    expect(empty.status).toBe(422);
    expect(tooLong.status).toBe(422);
  });

  it('cleans the public page fields: trims texts, drops the "@" and blanks become null', async () => {
    const service = buildService({ updateSettings: vi.fn(async () => ({})) as never });

    const res = await request(createApp(service)).patch('/settings/business').send({
      heroTitle: '  Caigamos en la tentación  ',
      storePlaceDetail: '   ',
      instagramHandle: '@naticake___',
      tiktokHandle: '',
      heroMainImage: null,
      heroLeftImage: 'https://cdn.example.com/kinder.jpg',
    });

    expect(res.status).toBe(200);
    expect(service.updateSettings).toHaveBeenCalledWith(
      {
        heroTitle: 'Caigamos en la tentación',
        storePlaceDetail: null,
        instagramHandle: 'naticake___',
        tiktokHandle: null,
        heroMainImage: null,
        heroLeftImage: { type: 'url', url: 'https://cdn.example.com/kinder.jpg' },
      },
      USER_ID,
    );
  });

  it('rejects a social account with spaces, a title too short or a photo that is not one', async () => {
    const app = createApp(buildService());

    const handle = await request(app)
      .patch('/settings/business')
      .send({ instagramHandle: 'nati cake' });
    const title = await request(app).patch('/settings/business').send({ heroTitle: 'Hi' });
    const photo = await request(app)
      .patch('/settings/business')
      .send({ heroRightImage: 'not-a-photo' });

    expect(handle.status).toBe(422);
    expect(title.status).toBe(422);
    expect(photo.status).toBe(422);
  });

  it('rejects an empty settings update', async () => {
    const res = await request(createApp(buildService())).patch('/settings/business').send({});

    expect(res.status).toBe(422);
  });
});
