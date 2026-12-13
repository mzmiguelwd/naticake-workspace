import express, { type RequestHandler } from 'express';
import request from 'supertest';
import { beforeEach, describe, expect, it, vi } from 'vitest';

import { errorHandler } from '../../../shared/errors/error-handler.js';
import { MAX_PAGE } from '../../../shared/http/pagination.js';
import { PERMISSIONS } from '../../../shared/permissions/permissions.js';
import type { RequestUser } from '../../auth/index.js';
import { createCustomersController } from '../customers.controller.js';
import { customersErrors } from '../customers.errors.js';
import { createCustomersRouter } from '../customers.routes.js';
import * as customersService from '../customers.service.js';

vi.mock('../customers.service.js', () => ({
  searchCustomers: vi.fn(),
  getCustomerDetail: vi.fn(),
}));

const PHONE = '573001234567';

const allowAll: RequestHandler = (_req, _res, next) => next();
const denyAll: RequestHandler = (_req, _res, next) => next(new Error('should not be reached'));

function withUser(overrides: Partial<RequestUser> = {}): RequestHandler {
  return (req, _res, next) => {
    req.user = {
      id: 'user-1',
      username: 'staff',
      email: 'staff@naticake.test',
      name: 'Staff',
      isActive: true,
      role: { id: 'role-1', name: 'Cashier', systemRole: null },
      permissions: [PERMISSIONS.customersView],
      ...overrides,
    };
    next();
  };
}

function createApp({
  authenticate = withUser(),
  requireCustomersView = allowAll,
  requireCustomersEdit = allowAll,
}: {
  authenticate?: RequestHandler;
  requireCustomersView?: RequestHandler;
  requireCustomersEdit?: RequestHandler;
} = {}) {
  const app = express();
  app.use(express.json());
  app.use((req, _res, next) => {
    req.log = { error: vi.fn() } as unknown as typeof req.log;
    next();
  });
  app.use(
    '/customers',
    createCustomersRouter(createCustomersController(), {
      authenticate,
      requireView: requireCustomersView,
      requireEdit: requireCustomersEdit,
    }),
  );
  app.use(errorHandler);

  return app;
}

const customerDetail = {
  phone: PHONE,
  name: 'Ana Pérez',
  firstOrderAt: null,
  lastOrderAt: null,
  totalOrders: 1,
  deliveredOrders: 1,
  createdAt: new Date('2030-01-01T00:00:00.000Z'),
  orders: [],
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('GET /customers', () => {
  it('passes parsed search and page filters to the service', async () => {
    vi.mocked(customersService.searchCustomers).mockResolvedValue({
      data: [],
      pagination: { page: 2, pageSize: 20, total: 0, totalPages: 0 },
    });

    const response = await request(createApp()).get('/customers?search=Ana&page=2');

    expect(response.status).toBe(200);
    expect(customersService.searchCustomers).toHaveBeenCalledWith({ search: 'Ana', page: 2 });
  });

  it('defaults to page 1 and ignores blank search strings', async () => {
    vi.mocked(customersService.searchCustomers).mockResolvedValue({
      data: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    });

    await request(createApp()).get('/customers?search=%20%20');

    expect(customersService.searchCustomers).toHaveBeenCalledWith({
      search: undefined,
      page: 1,
    });
  });

  it.each([
    ['page', '?page=0'],
    ['page', `?page=${MAX_PAGE + 1}`],
    ['search', `?search=${'a'.repeat(101)}`],
  ])('rejects invalid %s with 422', async (field, query) => {
    const response = await request(createApp()).get(`/customers${query}`);

    expect(response.status).toBe(422);
    expect(response.body.error.code).toBe('VALIDATION_ERROR');
    expect(response.body.error.details).toEqual([expect.objectContaining({ field })]);
    expect(customersService.searchCustomers).not.toHaveBeenCalled();
  });
});

describe('GET /customers/:phone', () => {
  it('hides totals when the user lacks orders:view_financials', async () => {
    vi.mocked(customersService.getCustomerDetail).mockResolvedValue(customerDetail);

    const response = await request(createApp()).get(`/customers/${PHONE}`);

    expect(response.status).toBe(200);
    expect(customersService.getCustomerDetail).toHaveBeenCalledWith(PHONE, false);
  });

  it('includes totals when the user has orders:view_financials', async () => {
    vi.mocked(customersService.getCustomerDetail).mockResolvedValue(customerDetail);
    const app = createApp({
      authenticate: withUser({
        permissions: [PERMISSIONS.customersView, PERMISSIONS.ordersViewFinancials],
      }),
    });

    const response = await request(app).get('/customers/%2B57%20300%20123%204567');

    expect(response.status).toBe(200);
    expect(customersService.getCustomerDetail).toHaveBeenCalledWith(PHONE, true);
  });

  it('includes totals for ADMIN without explicit permission rows', async () => {
    vi.mocked(customersService.getCustomerDetail).mockResolvedValue(customerDetail);
    const app = createApp({
      authenticate: withUser({
        role: { id: 'role-admin', name: 'Admin', systemRole: 'ADMIN' },
        permissions: [],
      }),
    });

    const response = await request(app).get(`/customers/${PHONE}`);

    expect(response.status).toBe(200);
    expect(customersService.getCustomerDetail).toHaveBeenCalledWith(PHONE, true);
  });

  it('rejects an invalid phone param with 422', async () => {
    const response = await request(createApp()).get('/customers/abc');

    expect(response.status).toBe(422);
    expect(response.body.error.details).toEqual([expect.objectContaining({ field: 'phone' })]);
    expect(customersService.getCustomerDetail).not.toHaveBeenCalled();
  });

  it('answers 401 when req.user is missing', async () => {
    const response = await request(createApp({ authenticate: allowAll })).get(
      `/customers/${PHONE}`,
    );

    expect(response.status).toBe(401);
    expect(response.body.error.code).toBe('UNAUTHORIZED');
    expect(customersService.getCustomerDetail).not.toHaveBeenCalled();
  });

  it('propagates 404 CUSTOMER_NOT_FOUND from the service', async () => {
    vi.mocked(customersService.getCustomerDetail).mockRejectedValue(
      customersErrors.customerNotFound(),
    );

    const response = await request(createApp()).get(`/customers/${PHONE}`);

    expect(response.status).toBe(404);
    expect(response.body.error.code).toBe('CUSTOMER_NOT_FOUND');
  });
});

describe('access control', () => {
  it('enforces authentication and customers:view before any handler', async () => {
    const unauthenticatedApp = createApp({ authenticate: denyAll });
    expect((await request(unauthenticatedApp).get('/customers')).status).toBe(500);

    const unauthorizedApp = createApp({ requireCustomersView: denyAll });
    await request(unauthorizedApp).get('/customers');
    await request(unauthorizedApp).get(`/customers/${PHONE}`);

    expect(customersService.searchCustomers).not.toHaveBeenCalled();
    expect(customersService.getCustomerDetail).not.toHaveBeenCalled();
  });
});
