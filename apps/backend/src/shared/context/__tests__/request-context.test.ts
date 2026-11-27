import { describe, expect, it } from 'vitest';

import { getDataScope } from '../data-scope.js';
import {
  getRequestContext,
  requestContextStore,
  tryGetRequestContext,
} from '../request-context.store.js';
import { OutOfContextError, type RequestContext } from '../request-context.types.js';

describe('Request Context & Data Scope', () => {
  it('isolates concurrent async executions with different isTest flags', async () => {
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

    async function simulateService(delayMs: number): Promise<RequestContext> {
      const initial = getRequestContext();
      await new Promise((resolve) => setTimeout(resolve, delayMs));
      const afterAsync = getRequestContext();

      expect(afterAsync).toEqual(initial);
      return afterAsync;
    }

    const [resultDev, resultCashier] = await Promise.all([
      requestContextStore.run(contextDev, () => simulateService(30)),
      requestContextStore.run(contextCashier, () => simulateService(10)),
    ]);

    expect(resultDev).toEqual(contextDev);
    expect(resultCashier).toEqual(contextCashier);
  });

  it.each([
    { label: 'Dev (test scope)', isTest: true },
    { label: 'regular user or system (live scope)', isTest: false },
  ])('derives data scope for $label', ({ isTest }) => {
    const context: RequestContext = {
      userId: isTest ? 'dev-1' : 'user-1',
      systemRole: isTest ? 'DEV' : null,
      isTest,
      requestId: 'req-1',
      actor: 'user',
    };

    requestContextStore.run(context, () => {
      expect(getDataScope()).toEqual({ isTest });
    });
  });

  it('fails closed when reading context or data scope outside an active request', () => {
    expect(() => getRequestContext()).toThrow(OutOfContextError);
    expect(() => getDataScope()).toThrow(OutOfContextError);
    expect(tryGetRequestContext()).toBeUndefined();
    expect(requestContextStore.hasContext()).toBe(false);
  });
});
