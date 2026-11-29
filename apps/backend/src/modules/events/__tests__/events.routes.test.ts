import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { createEventsController } from '../events.controller.js';
import { eventsErrors } from '../events.errors.js';
import { createEventsRouter } from '../events.routes.js';
import type { EventsService } from '../events.service.js';

const EVENT_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

const allowAll: RequestHandler = (_req, _res, next) => next();
const denyAll: RequestHandler = (_req, _res, next) => next(new Error('should not be reached'));

const sampleEvent = {
  id: EVENT_ID,
  name: 'Feria Dulce',
  location: 'Centro Comercial Jardín Plaza',
  notes: null,
  startsAt: new Date('2030-05-01T10:00:00.000Z'),
  endsAt: new Date('2030-05-03T20:00:00.000Z'),
  status: 'ACTIVE' as const,
  createdAt: new Date('2030-04-01T00:00:00.000Z'),
  updatedAt: new Date('2030-04-01T00:00:00.000Z'),
  _count: { orders: 0 },
  totalSales: 0,
  totalPaid: 0,
  pendingBalance: 0,
};

const validCreateBody = {
  name: 'Feria Dulce',
  location: 'Centro Comercial Jardín Plaza',
  startsAt: '2030-05-01T10:00:00.000Z',
  endsAt: '2030-05-03T20:00:00.000Z',
};

function buildService(overrides: Partial<EventsService> = {}): EventsService {
  return {
    list: vi.fn(),
    getById: vi.fn(),
    create: vi.fn(),
    update: vi.fn(),
    updateStatus: vi.fn(),
    remove: vi.fn(),
    ...overrides,
  };
}

function createApp(
  service: EventsService,
  guards: {
    authenticate?: RequestHandler;
    requireView?: RequestHandler;
    requireManage?: RequestHandler;
  } = {},
) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.log = { error: vi.fn() } as unknown as typeof req.log;
    next();
  });
  app.use(
    '/events',
    createEventsRouter(createEventsController(service), {
      authenticate: guards.authenticate ?? allowAll,
      requireView: guards.requireView ?? allowAll,
      requireManage: guards.requireManage ?? allowAll,
    }),
  );
  app.use(errorHandler);

  return app;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('GET /events', () => {
  it('parses status and onlyActive filters', async () => {
    const service = buildService({ list: vi.fn().mockResolvedValue([sampleEvent]) });

    const response = await request(createApp(service)).get('/events?onlyActive=true');

    expect(response.status).toBe(200);
    expect(service.list).toHaveBeenCalledWith({ onlyActive: true });
  });

  it('rejects an invalid status query with 422', async () => {
    const service = buildService();

    const response = await request(createApp(service)).get('/events?status=INVALID');

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(service.list).not.toHaveBeenCalled();
  });
});

describe('GET /events/:id', () => {
  it('returns the event detail', async () => {
    const service = buildService({ getById: vi.fn().mockResolvedValue(sampleEvent) });

    const response = await request(createApp(service)).get(`/events/${EVENT_ID}`);

    expect(response.status).toBe(200);
    expect(response.body.id).toBe(EVENT_ID);
    expect(service.getById).toHaveBeenCalledWith(EVENT_ID);
  });

  it('rejects a non-UUID id with 422', async () => {
    const service = buildService();

    const response = await request(createApp(service)).get('/events/not-a-uuid');

    expect(response.status).toBe(422);
    expect(response.body.error.details).toEqual([expect.objectContaining({ field: 'id' })]);
    expect(service.getById).not.toHaveBeenCalled();
  });

  it('propagates 404 EVENT_NOT_FOUND', async () => {
    const service = buildService({
      getById: vi.fn().mockRejectedValue(eventsErrors.notFound()),
    });

    const response = await request(createApp(service)).get(`/events/${EVENT_ID}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('EVENT_NOT_FOUND');
  });
});

describe('POST /events', () => {
  it('creates an event and normalizes blank notes to null', async () => {
    const service = buildService({ create: vi.fn().mockResolvedValue(sampleEvent) });

    const response = await request(createApp(service))
      .post('/events')
      .send({ ...validCreateBody, notes: '   ' });

    expect(response.status).toBe(201);
    expect(service.create).toHaveBeenCalledWith({
      name: 'Feria Dulce',
      location: 'Centro Comercial Jardín Plaza',
      notes: null,
      image: null,
      startsAt: new Date('2030-05-01T10:00:00.000Z'),
      endsAt: new Date('2030-05-03T20:00:00.000Z'),
      status: 'ACTIVE',
    });
  });

  it('rejects an invalid date range (endsAt <= startsAt) with 422', async () => {
    const service = buildService();

    const response = await request(createApp(service))
      .post('/events')
      .send({
        ...validCreateBody,
        endsAt: validCreateBody.startsAt,
      });

    expect(response.status).toBe(422);
    expect(response.body.error.details).toEqual([expect.objectContaining({ field: 'endsAt' })]);
    expect(service.create).not.toHaveBeenCalled();
  });

  it('rejects unknown fields with 422', async () => {
    const service = buildService();

    const response = await request(createApp(service))
      .post('/events')
      .send({ ...validCreateBody, extraField: true });

    expect(response.status).toBe(422);
    expect(service.create).not.toHaveBeenCalled();
  });
});

describe('PATCH /events/:id', () => {
  it('updates an event', async () => {
    const service = buildService({ update: vi.fn().mockResolvedValue(sampleEvent) });

    const response = await request(createApp(service))
      .patch(`/events/${EVENT_ID}`)
      .send({ name: 'Feria Renovada' });

    expect(response.status).toBe(200);
    expect(service.update).toHaveBeenCalledWith(EVENT_ID, { name: 'Feria Renovada' });
  });

  it('rejects an empty update body with 422', async () => {
    const service = buildService();

    const response = await request(createApp(service)).patch(`/events/${EVENT_ID}`).send({});

    expect(response.status).toBe(422);
    expect(service.update).not.toHaveBeenCalled();
  });
});

describe('PATCH /events/:id/status', () => {
  it('updates the status', async () => {
    const service = buildService({
      updateStatus: vi.fn().mockResolvedValue({ ...sampleEvent, status: 'CLOSED' }),
    });

    const response = await request(createApp(service))
      .patch(`/events/${EVENT_ID}/status`)
      .send({ status: 'CLOSED' });

    expect(response.status).toBe(200);
    expect(service.updateStatus).toHaveBeenCalledWith(EVENT_ID, 'CLOSED');
  });

  it('rejects an invalid status with 422', async () => {
    const service = buildService();

    const response = await request(createApp(service))
      .patch(`/events/${EVENT_ID}/status`)
      .send({ status: 'ARCHIVED' });

    expect(response.status).toBe(422);
    expect(service.updateStatus).not.toHaveBeenCalled();
  });
});

describe('DELETE /events/:id', () => {
  it('answers 204 when deleted', async () => {
    const service = buildService({ remove: vi.fn().mockResolvedValue(undefined) });

    const response = await request(createApp(service)).delete(`/events/${EVENT_ID}`);

    expect(response.status).toBe(204);
    expect(service.remove).toHaveBeenCalledWith(EVENT_ID);
  });

  it('propagates 409 EVENT_HAS_ORDERS', async () => {
    const service = buildService({
      remove: vi.fn().mockRejectedValue(eventsErrors.hasOrders()),
    });

    const response = await request(createApp(service)).delete(`/events/${EVENT_ID}`);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EVENT_HAS_ORDERS');
  });
});

describe('access control', () => {
  it('enforces requireView on GET routes and requireManage on mutations', async () => {
    const service = buildService();

    const noViewApp = createApp(service, { requireView: denyAll });
    await request(noViewApp).get('/events');
    await request(noViewApp).get(`/events/${EVENT_ID}`);
    expect(service.list).not.toHaveBeenCalled();
    expect(service.getById).not.toHaveBeenCalled();

    const noManageApp = createApp(service, { requireManage: denyAll });
    await request(noManageApp).post('/events').send(validCreateBody);
    await request(noManageApp).patch(`/events/${EVENT_ID}`).send({ name: 'X' });
    await request(noManageApp).patch(`/events/${EVENT_ID}/status`).send({ status: 'CLOSED' });
    await request(noManageApp).delete(`/events/${EVENT_ID}`);

    expect(service.create).not.toHaveBeenCalled();
    expect(service.update).not.toHaveBeenCalled();
    expect(service.updateStatus).not.toHaveBeenCalled();
    expect(service.remove).not.toHaveBeenCalled();
  });
});
