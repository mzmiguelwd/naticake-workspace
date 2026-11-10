import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';

import { createAuthenticate } from '../../../modules/auth/auth.middleware.js';
import type { AuthRepository } from '../../../modules/auth/auth.repository.js';
import type { UserWithPermissions } from '../../../modules/auth/auth.types.js';
import { createTokenIssuer } from '../../../modules/auth/auth.tokens.js';
import { errorHandler } from '../../errors/error-handler.js';
import { requestLogging } from '../../http/request-logging.js';
import { createLogger } from '../../logger/create-logger.js';
import { createRequestContextMiddleware } from '../request-context.middleware.js';
import {
  getRequestContext,
  requestContextStore,
  runInSystemContext,
  runInUserContext,
  tryGetRequestContext,
} from '../request-context.store.js';
import {
  OutOfContextError,
  OutofContextError,
  type RequestContext,
} from '../request-context.types.js';

const JWT_SECRET = 'test-secret-at-least-32-characters-long';
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const tokenIssuer = createTokenIssuer(JWT_SECRET);

describe('HT-09: RequestContext & AsyncLocalStorage Store', () => {
  // =========================================================================
  // CRITERIO 1: Solicitudes concurrentes (Aislamiento por solicitud)
  // =========================================================================
  describe('Escenario 1: Solicitudes concurrentes (RF-HT09-2)', () => {
    it('dos ejecuciones asíncronas simultáneas con distintos valores de isSandbox no comparten ni mezclan valores', async () => {
      const contextDevSandbox: RequestContext = {
        userId: 'dev-user-id',
        systemRole: 'DEV',
        isSandbox: true,
        requestId: 'req-dev-sandbox-123',
        actor: 'user',
      };

      const contextNormalLive: RequestContext = {
        userId: 'cashier-user-id',
        systemRole: null,
        isSandbox: false,
        requestId: 'req-cashier-live-456',
        actor: 'user',
      };

      // Service function that reads context globally without receiving it as parameter
      async function orderServiceSimulate(delayMs: number): Promise<RequestContext> {
        const initial = getRequestContext();
        // Yield to event loop with an asynchronous operation
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        const afterAsync = getRequestContext();

        // Ensure state was not corrupted during suspension
        expect(afterAsync.requestId).toBe(initial.requestId);
        expect(afterAsync.isSandbox).toBe(initial.isSandbox);
        expect(afterAsync.userId).toBe(initial.userId);
        return afterAsync;
      }

      // Execute both concurrently with interleaved async completion times
      const taskSandbox = requestContextStore.run(contextDevSandbox, () =>
        orderServiceSimulate(30),
      );
      const taskLive = requestContextStore.run(contextNormalLive, () => orderServiceSimulate(10));

      const [resultSandbox, resultLive] = await Promise.all([taskSandbox, taskLive]);

      expect(resultSandbox.isSandbox).toBe(true);
      expect(resultSandbox.userId).toBe('dev-user-id');
      expect(resultSandbox.systemRole).toBe('DEV');
      expect(resultSandbox.requestId).toBe('req-dev-sandbox-123');
      expect(resultSandbox.actor).toBe('user');

      expect(resultLive.isSandbox).toBe(false);
      expect(resultLive.userId).toBe('cashier-user-id');
      expect(resultLive.systemRole).toBeNull();
      expect(resultLive.requestId).toBe('req-cashier-live-456');
      expect(resultLive.actor).toBe('user');
    });

    it('aísla contextos en solicitudes HTTP simultáneas a través de authenticate', async () => {
      const devUser: UserWithPermissions = {
        id: 'user-dev-concurrent',
        email: 'dev@naticake.test',
        name: 'Dev User',
        isActive: true,
        role: { id: 'role-dev', name: 'Dev', systemRole: 'DEV' },
        permissions: ['sandbox:access'],
      };

      const cashierUser: UserWithPermissions = {
        id: 'user-cashier-concurrent',
        email: 'cashier@naticake.test',
        name: 'Cashier User',
        isActive: true,
        role: { id: 'role-cashier', name: 'Cashier', systemRole: null },
        permissions: ['orders:view'],
      };

      const mockRepo: Pick<AuthRepository, 'findUserWithPermissions'> = {
        findUserWithPermissions: vi.fn().mockImplementation(async (id: string) => {
          if (id === devUser.id) return devUser;
          if (id === cashierUser.id) return cashierUser;
          return null;
        }),
      };

      const authMiddleware = createAuthenticate({
        jwtSecret: JWT_SECRET,
        repository: mockRepo,
      });

      const app = express();
      app.use(express.json());

      // Endpoint reads global request context without params
      app.get('/api/orders/context', authMiddleware, async (_req, res) => {
        // Simular latencia de base de datos
        await new Promise((resolve) => setTimeout(resolve, 20));
        const ctx = getRequestContext();
        res.status(200).json({
          userId: ctx.userId,
          systemRole: ctx.systemRole,
          isSandbox: ctx.isSandbox,
          requestId: ctx.requestId,
          actor: ctx.actor,
        });
      });

      app.use(errorHandler);

      const tokenDevSandbox = tokenIssuer.createSession(devUser, { sandbox: true }).accessToken;
      const tokenCashierLive = tokenIssuer.createSession(cashierUser, {
        sandbox: false,
      }).accessToken;

      const [resDev, resCashier] = await Promise.all([
        request(app).get('/api/orders/context').set('Authorization', `Bearer ${tokenDevSandbox}`),
        request(app).get('/api/orders/context').set('Authorization', `Bearer ${tokenCashierLive}`),
      ]);

      expect(resDev.status).toBe(200);
      expect(resDev.body).toEqual({
        userId: 'user-dev-concurrent',
        systemRole: 'DEV',
        isSandbox: true,
        requestId: expect.stringMatching(UUID_PATTERN),
        actor: 'user',
      });

      expect(resCashier.status).toBe(200);
      expect(resCashier.body).toEqual({
        userId: 'user-cashier-concurrent',
        systemRole: null,
        isSandbox: false,
        requestId: expect.stringMatching(UUID_PATTERN),
        actor: 'user',
      });

      // Each request gets its own id.
      expect(resDev.body.requestId).not.toBe(resCashier.body.requestId);
    });

    it('ignores a client-supplied X-Request-Id', async () => {
      const user: UserWithPermissions = {
        id: 'user-request-id',
        email: 'staff@naticake.test',
        name: 'Staff',
        isActive: true,
        role: { id: 'role-cashier', name: 'Cashier', systemRole: null },
        permissions: [],
      };

      const authMiddleware = createAuthenticate({
        jwtSecret: JWT_SECRET,
        repository: { findUserWithPermissions: vi.fn().mockResolvedValue(user) },
      });

      const app = express();
      app.get('/context', authMiddleware, (_req, res) => {
        res.json({ requestId: getRequestContext().requestId });
      });
      app.use(errorHandler);

      const res = await request(app)
        .get('/context')
        .set('Authorization', `Bearer ${tokenIssuer.createSession(user).accessToken}`)
        .set('X-Request-Id', 'client-chosen-id');

      expect(res.status).toBe(200);
      expect(res.body.requestId).not.toBe('client-chosen-id');
      expect(res.body.requestId).toMatch(UUID_PATTERN);
    });
  });

  // =========================================================================
  // CRITERIO 2: Job del sistema (runInSystemContext)
  // =========================================================================
  describe('Escenario 2: Job del sistema (RF-HT09-3)', () => {
    it('ejecuta dentro de runInSystemContext con actor "system" e isSandbox false por defecto', () => {
      const result = runInSystemContext(() => {
        const ctx = getRequestContext();
        expect(ctx.actor).toBe('system');
        expect(ctx.isSandbox).toBe(false);
        expect(ctx.userId).toBeNull();
        expect(ctx.systemRole).toBeNull();
        expect(ctx.requestId).toMatch(/^[0-9a-f-]{36}$/);
        return 'job-completed';
      });

      expect(result).toBe('job-completed');
    });

    it('soporta callbacks asíncronos y preserva el contexto del sistema', async () => {
      const asyncResult = await runInSystemContext(async () => {
        await new Promise((resolve) => setTimeout(resolve, 15));
        const ctx = getRequestContext();
        return {
          actor: ctx.actor,
          isSandbox: ctx.isSandbox,
          userId: ctx.userId,
        };
      });

      expect(asyncResult).toEqual({
        actor: 'system',
        isSandbox: false,
        userId: null,
      });
    });

    it('permite configurar requestId y sandbox explícitos para jobs o webhooks de prueba', () => {
      const customResult = runInSystemContext(
        () => {
          const ctx = getRequestContext();
          return {
            requestId: ctx.requestId,
            isSandbox: ctx.isSandbox,
            actor: ctx.actor,
          };
        },
        { requestId: 'webhook-wa-msg-1234', isSandbox: true },
      );

      expect(customResult).toEqual({
        requestId: 'webhook-wa-msg-1234',
        isSandbox: true,
        actor: 'system',
      });
    });
  });

  // =========================================================================
  // CRITERIO 3: Lectura sin contexto activo
  // =========================================================================
  describe('Escenario 3: Lectura sin contexto (RF-HT09-3)', () => {
    it('lanza OutOfContextError con mensaje explícito al intentar leer fuera de un contexto', () => {
      expect(() => getRequestContext()).toThrow(OutOfContextError);
      expect(() => getRequestContext()).toThrow('No request context is currently active');
    });

    it('es compatible con la variante de casing OutofContextError', () => {
      expect(() => requestContextStore.get()).toThrow(OutofContextError);
    });

    it('tryGetRequestContext retorna undefined en lugar de lanzar cuando se requiere verificación segura', () => {
      expect(tryGetRequestContext()).toBeUndefined();
      expect(requestContextStore.hasContext()).toBe(false);
    });

    it('lanza OutOfContextError en una ruta no protegida que intenta consultar el contexto', async () => {
      const logger = createLogger({
        level: 'silent',
        destination: { write: () => {} },
      });

      const app = express();
      app.use(requestContext(logger));
      app.use(express.json());

      app.get('/unprotected-without-context', (_req, _res) => {
        // Intenta acceder al contexto sin haber abierto uno
        getRequestContext();
      });

      app.use(errorHandler);

      const res = await request(app).get('/unprotected-without-context');
      expect(res.status).toBe(500);
      expect(res.body.error.code).toBe('INTERNAL_ERROR');
    });
  });

  // =========================================================================
  // Middleware genérico createRequestContextMiddleware
  // =========================================================================
  describe('Middleware createRequestContextMiddleware', () => {
    it('inicializa el contexto con requestId y headers sandbox', async () => {
      const app = express();
      app.use(createRequestContextMiddleware());

      app.get('/ping', (_req, res) => {
        const ctx = getRequestContext();
        res.json({
          requestId: ctx.requestId,
          isSandbox: ctx.isSandbox,
          actor: ctx.actor,
        });
      });

      const res = await request(app)
        .get('/ping')
        .set('X-Request-Id', 'custom-trace-id-999')
        .set('X-Sandbox', 'true');

      expect(res.status).toBe(200);
      expect(res.body).toEqual({
        requestId: 'custom-trace-id-999',
        isSandbox: true,
        actor: 'system',
      });
    });

    it('runInUserContext ejecuta con actor "user" y datos especificados', () => {
      const result = runInUserContext(
        {
          userId: 'u-123',
          systemRole: 'ADMIN',
          isSandbox: false,
          requestId: 'test-req-id',
        },
        () => {
          const ctx = getRequestContext();
          return ctx;
        },
      );

      expect(result).toEqual({
        userId: 'u-123',
        systemRole: 'ADMIN',
        isSandbox: false,
        requestId: 'test-req-id',
        actor: 'user',
      });
    });
  });
});
