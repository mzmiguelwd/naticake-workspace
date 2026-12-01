import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { createUsersController } from '../users.controller.js';
import { createUsersRouter } from '../users.routes.js';
import * as usersService from '../users.service.js';

vi.mock('../users.service.js', () => ({
  getUserProfile: vi.fn(),
  listUsers: vi.fn(),
  listAssignableRoles: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  updateUserStatus: vi.fn(),
}));

const USER_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';
const ROLE_ID = '3f2b8c1e-5d4a-4b7e-9c1a-2d6e8f0a1b3c';

beforeEach(() => {
  vi.clearAllMocks();
});

const allowAll: RequestHandler = (_req, _res, next) => next();
const denyAll: RequestHandler = (_req, _res, next) => next(new Error('should not be reached'));

function createApp({
  authenticate = allowAll,
  requireUsersManage = allowAll,
}: { authenticate?: RequestHandler; requireUsersManage?: RequestHandler } = {}) {
  const app = express();
  app.use(express.json());
  // errorHandler logs 5xx errors through req.log.
  app.use((req, _res, next) => {
    req.log = { error: vi.fn() } as unknown as typeof req.log;
    next();
  });
  app.use('/users', createUsersRouter(createUsersController(), authenticate, requireUsersManage));
  app.use(errorHandler);

  return app;
}

const responseUser = {
  id: USER_ID,
  username: 'cajero',
  name: 'Cajero',
  email: 'cajero@naticake.test',
  isActive: true,
  lastLoginAt: null,
  createdAt: new Date('2030-01-01T00:00:00.000Z'),
  role: { id: ROLE_ID, name: 'Cashier', systemRole: null },
};

const validCreateBody = {
  username: 'cajero',
  name: 'Cajero',
  email: 'cajero@naticake.test',
  password: 'Password123!',
  roleId: ROLE_ID,
};

describe('GET /users', () => {
  it('lists users with the parsed filters', async () => {
    vi.mocked(usersService.listUsers).mockResolvedValue({
      data: [responseUser],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    });

    const response = await request(createApp()).get('/users?page=1&status=active');

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(response.body.data[0].createdAt).toBe('2030-01-01T00:00:00.000Z');
    expect(usersService.listUsers).toHaveBeenCalledWith({ page: 1, status: 'active' });
  });

  it('defaults to the first page', async () => {
    vi.mocked(usersService.listUsers).mockResolvedValue({
      data: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    });

    await request(createApp()).get('/users');

    expect(usersService.listUsers).toHaveBeenCalledWith({ page: 1 });
  });

  it('rejects an invalid filter with a field error', async () => {
    const response = await request(createApp()).get('/users?status=pending');

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual([expect.objectContaining({ field: 'status' })]);
  });
});

describe('GET /users/roles', () => {
  it('returns the assignable roles, and is not read as a user id', async () => {
    const roles = [{ id: ROLE_ID, name: 'Cashier' }];
    vi.mocked(usersService.listAssignableRoles).mockResolvedValue(roles);

    const response = await request(createApp()).get('/users/roles');

    expect(response.status).toBe(200);
    expect(response.body).toEqual({ roles });
  });
});

describe('POST /users', () => {
  it('creates a user and answers 201 with the user', async () => {
    vi.mocked(usersService.createUser).mockResolvedValue(responseUser);

    const response = await request(createApp()).post('/users').send(validCreateBody);

    expect(response.status).toBe(201);
    expect(response.body.user.id).toBe(USER_ID);
    expect(usersService.createUser).toHaveBeenCalledWith(validCreateBody);
  });

  it('hands the service the normalized input', async () => {
    vi.mocked(usersService.createUser).mockResolvedValue(responseUser);

    await request(createApp())
      .post('/users')
      .send({ ...validCreateBody, name: '  Cajero ', email: ' CAJERO@Naticake.TEST ' });

    expect(usersService.createUser).toHaveBeenCalledWith(validCreateBody);
  });

  it('answers 422 VALIDATION_ERROR with every failing field', async () => {
    const response = await request(createApp())
      .post('/users')
      .send({ name: 'Cajero', email: 'not-an-email', password: 'short', roleId: 'role-1' });

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');

    const fields = response.body.error.details.map((detail: { field: string }) => detail.field);
    expect(fields).toEqual(expect.arrayContaining(['email', 'password', 'roleId']));
    expect(usersService.createUser).not.toHaveBeenCalled();
  });

  it('never echoes the password back in the error', async () => {
    const response = await request(createApp())
      .post('/users')
      .send({ ...validCreateBody, password: 'short' });

    expect(JSON.stringify(response.body)).not.toContain('short"');
  });

  it('passes business errors from the service through unchanged', async () => {
    const { usersErrors } = await import('../users.errors.js');
    vi.mocked(usersService.createUser).mockRejectedValue(usersErrors.emailAlreadyExists());

    const response = await request(createApp()).post('/users').send(validCreateBody);

    expect(response.status).toBe(409);
    expect(response.body.error.code).toBe('EMAIL_ALREADY_EXISTS');
  });

  it('hides unexpected failures behind INTERNAL_ERROR', async () => {
    vi.mocked(usersService.createUser).mockRejectedValue(new Error('database down'));

    const response = await request(createApp()).post('/users').send(validCreateBody);

    expect(response.status).toBe(500);
    expect(response.body.error.code).toBe('INTERNAL_ERROR');
    expect(JSON.stringify(response.body)).not.toContain('database down');
  });
});

describe('PATCH /users/:id', () => {
  it('updates the user', async () => {
    vi.mocked(usersService.updateUser).mockResolvedValue(responseUser);

    const response = await request(createApp()).patch(`/users/${USER_ID}`).send({ name: 'Nuevo' });

    expect(response.status).toBe(200);
    expect(response.body.user.id).toBe(USER_ID);
    expect(usersService.updateUser).toHaveBeenCalledWith(USER_ID, { name: 'Nuevo' });
  });

  it('rejects an id that is not a UUID instead of failing with a 500', async () => {
    const response = await request(createApp()).patch('/users/123').send({ name: 'Nuevo' });

    expect(response.status).toBe(422);
    expect(response.body.error.details).toEqual([expect.objectContaining({ field: 'id' })]);
    expect(usersService.updateUser).not.toHaveBeenCalled();
  });

  it('rejects an empty body', async () => {
    const response = await request(createApp()).patch(`/users/${USER_ID}`).send({});

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
  });

  it('rejects fields that cannot be edited', async () => {
    const response = await request(createApp())
      .patch(`/users/${USER_ID}`)
      .send({ name: 'Nuevo', email: 'otro@naticake.test' });

    expect(response.status).toBe(422);
    expect(usersService.updateUser).not.toHaveBeenCalled();
  });
});

describe('PATCH /users/:id/status', () => {
  it('changes the status', async () => {
    vi.mocked(usersService.updateUserStatus).mockResolvedValue({
      ...responseUser,
      isActive: false,
    });

    const response = await request(createApp())
      .patch(`/users/${USER_ID}/status`)
      .send({ isActive: false });

    expect(response.status).toBe(200);
    expect(response.body.user.isActive).toBe(false);
    expect(usersService.updateUserStatus).toHaveBeenCalledWith(USER_ID, false);
  });

  it('requires a boolean', async () => {
    const response = await request(createApp())
      .patch(`/users/${USER_ID}/status`)
      .send({ isActive: 'false' });

    expect(response.status).toBe(422);
    expect(response.body.error.details).toEqual([expect.objectContaining({ field: 'isActive' })]);
  });
});

describe('access control', () => {
  it('runs authentication and the permission check before any handler', async () => {
    const app = createApp({ authenticate: denyAll });

    const response = await request(app).get('/users');

    expect(response.status).toBe(500);
    expect(usersService.listUsers).not.toHaveBeenCalled();
  });

  it('applies the permission check to every route', async () => {
    const app = createApp({ requireUsersManage: denyAll });

    await request(app).get('/users');
    await request(app).get('/users/roles');
    await request(app).post('/users').send(validCreateBody);
    await request(app).patch(`/users/${USER_ID}`).send({ name: 'Nuevo' });
    await request(app).patch(`/users/${USER_ID}/status`).send({ isActive: false });

    expect(usersService.listUsers).not.toHaveBeenCalled();
    expect(usersService.listAssignableRoles).not.toHaveBeenCalled();
    expect(usersService.createUser).not.toHaveBeenCalled();
    expect(usersService.updateUser).not.toHaveBeenCalled();
    expect(usersService.updateUserStatus).not.toHaveBeenCalled();
  });
});

describe('GET /users/me', () => {
  it('returns the authenticated user profile with no-store without requiring users:manage', async () => {
    vi.mocked(usersService.getUserProfile).mockResolvedValue(responseUser);
    const withUser: RequestHandler = (req, _res, next) => {
      req.user = { ...responseUser, permissions: [] };
      next();
    };
    const app = createApp({ authenticate: withUser, requireUsersManage: denyAll });

    const response = await request(app).get('/users/me');

    expect(response.status).toBe(200);
    expect(response.headers['cache-control']).toBe('no-store');
    expect(response.body.user.id).toBe(USER_ID);
    expect(usersService.getUserProfile).toHaveBeenCalledWith(USER_ID);
  });

  it('answers 401 when req.user is missing', async () => {
    const response = await request(createApp()).get('/users/me');

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
    expect(usersService.getUserProfile).not.toHaveBeenCalled();
  });
});
