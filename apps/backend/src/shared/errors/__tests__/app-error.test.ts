import { describe, expect, it } from 'vitest';

import { AppError, httpErrors } from '../app-error.js';

describe('AppError public contract', () => {
  it('preserves public JSON details and a separate technical cause', () => {
    const cause = new Error('technical');
    const error = new AppError(
      'INVALID_ORDER',
      422,
      'Pedido inválido',
      { fields: ['quantity'], retry: false },
      { cause },
    );
    expect(error.details).toEqual({ fields: ['quantity'], retry: false });
    expect(error.cause).toBe(cause);
    expect(error.message).toBe('Pedido inválido');
  });
  it.each([200, 399, 600, 422.5, NaN])('rejects invalid status %s', (status) => {
    expect(() => new AppError('INVALID', status, 'message')).toThrow(TypeError);
  });
  it.each(['lowercase', '', 'BAD CODE', '1ERROR'])('rejects invalid code %s', (code) => {
    expect(() => new AppError(code, 400, 'message')).toThrow(TypeError);
  });
  it('omits non-JSON details instead of breaking the HTTP response', () => {
    const cyclic: Record<string, unknown> = {};
    cyclic.self = cyclic;
    const getter = Object.defineProperty({}, 'secret', {
      enumerable: true,
      get() {
        throw new Error('must not execute');
      },
    });
    for (const details of [
      new Proxy(
        {},
        {
          ownKeys() {
            throw new Error('must not escape');
          },
        },
      ),
      cyclic,
      { number: 1n },
      new Error('private'),
      { value: NaN },
      getter,
      {
        toJSON() {
          throw new Error('must not execute');
        },
      },
    ]) {
      const error = new AppError('INVALID', 400, 'Seguro', details);
      expect(error.details).toBeUndefined();
      expect(() => JSON.stringify({ details: error.details })).not.toThrow();
    }
  });
  it('redacts known sensitive keys without losing validation field names or messages', () => {
    const error = new AppError('INVALID_INPUT', 422, 'Datos inválidos', {
      password: 'synthetic-secret',
      nested: [{ API_KEY: 'synthetic-key', access_token: 'synthetic-token' }],
      fields: [
        { field: 'password', message: 'Obligatorio' },
        { field: 'api_key', message: 'Inválido' },
      ],
      retry: false,
      count: 2,
    });
    expect(error.details).toEqual({
      password: '[REDACTED]',
      nested: [{ API_KEY: '[REDACTED]', access_token: '[REDACTED]' }],
      fields: [
        { field: 'password', message: 'Obligatorio' },
        { field: 'api_key', message: 'Inválido' },
      ],
      retry: false,
      count: 2,
    });
    expect(JSON.stringify(error.details)).not.toContain('synthetic-');
  });

  it('redacts credentials and personal data keys in public details', () => {
    const error = new AppError('INVALID_INPUT', 422, 'Datos inválidos', {
      refresh_token_hash: 'synthetic-hash',
      phone: '573001234567',
      contactEmail: 'someone@example.com',
      productId: 'p-1',
    });
    expect(error.details).toEqual({
      refresh_token_hash: '[REDACTED]',
      phone: '[REDACTED]',
      contactEmail: '[REDACTED]',
      productId: 'p-1',
    });
  });

  it('drops all details when any value is not plain JSON (for example a Date)', () => {
    const error = new AppError('INVALID_INPUT', 422, 'Datos inválidos', {
      productId: 'p-1',
      scheduledFor: new Date(),
    });
    expect(error.details).toBeUndefined();
  });
});

describe('httpErrors shortcuts', () => {
  it.each([
    ['unauthorized', httpErrors.unauthorized(), 401, 'UNAUTHORIZED', 'No autenticado'],
    [
      'forbidden',
      httpErrors.forbidden(),
      403,
      'FORBIDDEN',
      'No tienes permiso para realizar esta acción',
    ],
    ['notFound', httpErrors.notFound(), 404, 'NOT_FOUND', 'Recurso no encontrado'],
    [
      'tooManyRequests',
      httpErrors.tooManyRequests(),
      429,
      'TOO_MANY_REQUESTS',
      'Demasiadas solicitudes',
    ],
  ])('%s uses its default status, code and message', (_name, error, status, code, message) => {
    expect(error).toBeInstanceOf(AppError);
    expect(error.status).toBe(status);
    expect(error.code).toBe(code);
    expect(error.message).toBe(message);
  });

  it('allows overriding the default message and code', () => {
    const error = httpErrors.notFound('PRODUCT_NOT_FOUND', 'Producto no encontrado');
    expect(error.status).toBe(404);
    expect(error.code).toBe('PRODUCT_NOT_FOUND');
    expect(error.message).toBe('Producto no encontrado');
  });

  it.each([
    ['badRequest', httpErrors.badRequest('BAD_INPUT', 'Entrada inválida', { field: 'x' }), 400],
    ['conflict', httpErrors.conflict('ALREADY_EXISTS', 'Ya existe', { field: 'x' }), 409],
    [
      'unprocessable',
      httpErrors.unprocessable('PRODUCT_UNAVAILABLE', 'No disponible', { field: 'x' }),
      422,
    ],
  ])('%s keeps the given code, message and details', (_name, error, status) => {
    expect(error.status).toBe(status);
    expect(error.details).toEqual({ field: 'x' });
  });
});
