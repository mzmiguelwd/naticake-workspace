import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { createUsersController } from '../users.controller.js';
import { createUsersRouter } from '../users.routes.js';

vi.mock('../users.service.js', () => ({
  listUsers: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  updateUserStatus: vi.fn(),
}));

import * as usersService from '../users.service.js';

function createApp() {
  const app = express();
  app.use(express.json());

  const authenticate: RequestHandler = (_req, _res, next) => next();
  const requireUsersManage: RequestHandler = (_req, _res, next) => next();
  app.use('/users', createUsersRouter(createUsersController(), authenticate, requireUsersManage));
  app.use(errorHandler);
  return app;
}

const responseUser = {
  id: 'user-1',
  name: 'Cajero',
  email: 'cajero@naticake.test',
  isActive: true,
  lastLoginAt: null,
  createdAt: new Date('2030-01-01T00:00:00.000Z'),
  role: { id: 'role-1', name: 'Cashier', systemRole: null },
};

describe('users routes', () => {
  it('lists users with parsed filters', async () => {
    vi.mocked(usersService.listUsers).mockResolvedValue({
      data: [responseUser],
      pagination: { page: 1, pageSize: 20 as const, total: 1, totalPages: 1 },
    });

    const response = await request(createApp()).get('/users?page=1&status=active');

    expect(response.status).toBe(200);
    expect(response.body.data).toHaveLength(1);
    expect(usersService.listUsers).toHaveBeenCalledWith({ page: 1, status: 'active' });
  });

  it('creates, updates and changes status through the HTTP contract', async () => {
    vi.mocked(usersService.createUser).mockResolvedValue(responseUser);
    vi.mocked(usersService.updateUser).mockResolvedValue(responseUser);
    vi.mocked(usersService.updateUserStatus).mockResolvedValue({
      ...responseUser,
      isActive: false,
    });
    const app = createApp();

    const createResponse = await request(app).post('/users').send({
      name: 'Cajero',
      email: 'cajero@naticake.test',
      password: 'Password123!',
      roleId: 'role-1',
    });
    const updateResponse = await request(app).patch('/users/user-1').send({ name: 'Nuevo' });
    const statusResponse = await request(app)
      .patch('/users/user-1/status')
      .send({ isActive: false });

    expect(createResponse.status).toBe(201);
    expect(updateResponse.status).toBe(200);
    expect(statusResponse.status).toBe(200);
    expect(usersService.updateUser).toHaveBeenCalledWith('user-1', { name: 'Nuevo' });
    expect(usersService.updateUserStatus).toHaveBeenCalledWith('user-1', false);
  });

  it('returns validation errors for malformed requests', async () => {
    const response = await request(createApp()).post('/users').send({
      name: 'Cajero',
      email: 'not-an-email',
      password: 'short',
      roleId: 'role-1',
    });

    expect(response.status).toBe(400);
    expect(response.body.error.code).toBe('INVALID_EMAIL');
  });
});
