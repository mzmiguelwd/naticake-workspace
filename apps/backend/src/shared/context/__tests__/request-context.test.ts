import { describe, expect, it } from 'vitest';

import { getDataScope } from '../data-scope.js';
import {
  getRequestContext,
  requestContextStore,
  tryGetRequestContext,
} from '../request-context.store.js';
import { OutOfContextError, type RequestContext } from '../request-context.types.js';

describe('Request Context & Data Scope Boundary', () => {
  // =========================================================================
  // CRITERIA 1: Concurrent requests (Isolation by request)
  // =========================================================================
  describe('Scenario 1: Concurrent execution isolation', () => {
    it('isolates values for concurrent async executions with different isTest flags', async () => {
      const contextDev: RequestContext = {
        userId: 'dev-user-id',
        systemRole: 'DEV',
        isTest: true,
        requestId: 'req-dev-123',
        actor: 'user',
      };

      const contextCashier: RequestContext = {
        userId: 'cashier-user-id',
        systemRole: null,
        isTest: false,
        requestId: 'req-cashier-456',
        actor: 'user',
      };

      // Service function that reads context globally without receiving it as parameter
      async function orderServiceSimulate(delayMs: number): Promise<RequestContext> {
        const initial = getRequestContext();

        // Yield to event loop with an asynchronous operation
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        const afterAsync = getRequestContext();

        // Ensure state was not corrupted or mixed during suspension
        expect(afterAsync.requestId).toBe(initial.requestId);
        expect(afterAsync.isTest).toBe(initial.isTest);
        expect(afterAsync.userId).toBe(initial.userId);

        return afterAsync;
      }

      // Execute both concurrently with interleaved async completion times
      const taskDev = requestContextStore.run(contextDev, () => orderServiceSimulate(30));
      const taskCashier = requestContextStore.run(contextCashier, () => orderServiceSimulate(10));

      const [resultDev, resultCashier] = await Promise.all([taskDev, taskCashier]);

      // Dev context assertions
      expect(resultDev.isTest).toBe(true);
      expect(resultDev.userId).toBe('dev-user-id');
      expect(resultDev.systemRole).toBe('DEV');
      expect(resultDev.requestId).toBe('req-dev-123');
      expect(resultDev.actor).toBe('user');

      // Cashier context assertions
      expect(resultCashier.isTest).toBe(false);
      expect(resultCashier.userId).toBe('cashier-user-id');
      expect(resultCashier.systemRole).toBeNull();
      expect(resultCashier.requestId).toBe('req-cashier-456');
      expect(resultCashier.actor).toBe('user');
    });
  });

  // =========================================================================
  // CRITERIA 2: Data Scope derivation
  // =========================================================================
  describe('Scenario 2: Data Scope derivation', () => {
    it('derives test scope accurately when actor is a Dev (isTest: true)', () => {
      const contextDev: RequestContext = {
        userId: 'dev-1',
        systemRole: 'DEV',
        isTest: true,
        requestId: 'req-dev',
        actor: 'user',
      };

      requestContextStore.run(contextDev, () => {
        const scope = getDataScope();
        expect(scope).toEqual({ isTest: true });
      });
    });

    it('derives live scope accurately when actor is a normal user (isTest: false)', () => {
      const contextUser: RequestContext = {
        userId: 'user-1',
        systemRole: null,
        isTest: false,
        requestId: 'req-user',
        actor: 'user',
      };

      requestContextStore.run(contextUser, () => {
        const scope = getDataScope();
        expect(scope).toEqual({ isTest: false });
      });
    });

    it('derives live scope accurately when actor is the system (isTest: false)', () => {
      const contextSystem: RequestContext = {
        userId: null,
        systemRole: null,
        isTest: false,
        requestId: 'system-job-1',
        actor: 'system',
      };

      requestContextStore.run(contextSystem, () => {
        const scope = getDataScope();
        expect(scope).toEqual({ isTest: false });
      });
    });
  });

  // =========================================================================
  // CRITERIA 3: Reading without active context
  // =========================================================================
  describe('Scenario 3: Reading without context', () => {
    it('throws OutOfContextError with explicit message when reading outside context', () => {
      expect(() => getRequestContext()).toThrow(OutOfContextError);
      expect(() => getRequestContext()).toThrow('No request context is currently active');
    });

    it('throws OutOfContextError directly from the store instance', () => {
      expect(() => requestContextStore.get()).toThrow(OutOfContextError);
    });

    it('tryGetRequestContext returns undefined instead of throwing for safe verification', () => {
      expect(tryGetRequestContext()).toBeUndefined();
    });

    it('hasContext returns false when no context is active', () => {
      expect(requestContextStore.hasContext()).toBe(false);
    });
  });
});
