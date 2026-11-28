import type { Response } from 'express';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { KdsStreamHub } from '../kds.hub.js';

function createFakeResponse() {
  const chunks: string[] = [];
  const headers = new Map<string, string>();
  let ended = false;

  const res = {
    status: vi.fn().mockReturnThis(),
    setHeader: vi.fn((key: string, value: string) => {
      headers.set(key.toLowerCase(), value);
    }),
    flushHeaders: vi.fn(),
    write: vi.fn((chunk: string) => {
      chunks.push(chunk);
      return true;
    }),
    end: vi.fn(() => {
      ended = true;
    }),
    get writableEnded() {
      return ended;
    },
  } as unknown as Response;

  return { res, chunks, headers };
}

describe('KdsStreamHub', () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it('issues single-use tickets and rejects reuse', () => {
    const hub = new KdsStreamHub();
    const ticket = hub.issueTicket({
      userId: 'u-1',
      isTest: false,
      canViewFinancials: false,
    });

    const first = hub.consumeTicket(ticket);
    const second = hub.consumeTicket(ticket);

    expect(first).toMatchObject({ userId: 'u-1', isTest: false, canViewFinancials: false });
    expect(second).toBeNull();
  });

  it('rejects expired tickets', () => {
    let currentTime = 1_000;
    const hub = new KdsStreamHub({ ticketTtlMs: 30_000, now: () => currentTime });

    const ticket = hub.issueTicket({
      userId: 'u-1',
      isTest: false,
      canViewFinancials: false,
    });

    currentTime += 30_000;
    expect(hub.consumeTicket(ticket)).toBeNull();
  });

  it('isolates broadcasts strictly by DataScope (isTest)', () => {
    const hub = new KdsStreamHub();
    const live = createFakeResponse();
    const dev = createFakeResponse();

    hub.subscribe(live.res, {
      userId: 'kitchen-1',
      isTest: false,
      canViewFinancials: false,
      expiresAt: Date.now() + 30_000,
    });
    hub.subscribe(dev.res, {
      userId: 'dev-1',
      isTest: true,
      canViewFinancials: true,
      expiresAt: Date.now() + 30_000,
    });

    hub.broadcast(true, 'order.status_changed', { id: 'test-order-1' });

    expect(live.chunks).toEqual([': connected\n\n']);
    expect(dev.chunks).toContain('event: order.status_changed\ndata: {"id":"test-order-1"}\n\n');

    hub.closeAll();
  });

  it('sends a heartbeat every 25 seconds and stops after unsubscribe', () => {
    const hub = new KdsStreamHub({ heartbeatIntervalMs: 25_000 });
    const client = createFakeResponse();

    const subId = hub.subscribe(client.res, {
      userId: 'kitchen-1',
      isTest: false,
      canViewFinancials: false,
      expiresAt: Date.now() + 30_000,
    });

    vi.advanceTimersByTime(25_000);
    expect(client.chunks).toContain(': heartbeat\n\n');

    const countBeforeUnsubscribe = client.chunks.length;
    hub.unsubscribe(subId);

    vi.advanceTimersByTime(50_000);
    expect(client.chunks).toHaveLength(countBeforeUnsubscribe);
  });

  it('enforces the maximum concurrent connections cap', () => {
    const hub = new KdsStreamHub({ maxConnections: 2 });
    const payload = {
      userId: 'u-1',
      isTest: false,
      canViewFinancials: false,
      expiresAt: Date.now() + 30_000,
    };

    hub.subscribe(createFakeResponse().res, payload);
    hub.subscribe(createFakeResponse().res, payload);

    expect(() => hub.subscribe(createFakeResponse().res, payload)).toThrow(/límite máximo/i);
    hub.closeAll();
  });

  it('ends all open responses on closeAll()', () => {
    const hub = new KdsStreamHub();
    const client = createFakeResponse();

    hub.subscribe(client.res, {
      userId: 'u-1',
      isTest: false,
      canViewFinancials: false,
      expiresAt: Date.now() + 30_000,
    });

    hub.closeAll();

    expect(client.res.end).toHaveBeenCalledTimes(1);
    expect(hub.getConnectionCount()).toBe(0);
  });
});
