import pino from 'pino';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { requestContextStore } from '../../../shared/context/index.js';
import { ORDER_EVENTS } from '../../orders/orders.constants.js';
import { orderEvents } from '../../orders/orders.events.js';
import { KDS_SSE_EVENTS } from '../kds.constants.js';
import { KdsStreamHub } from '../kds.hub.js';
import { KdsService } from '../kds.service.js';
import type { KdsQueueItem } from '../kds.types.js';

const silentLogger = pino({ level: 'silent' });

const sampleItem: KdsQueueItem = {
  id: 'order-1',
  orderNumber: 101,
  isTest: false,
  status: 'PENDING',
  source: 'POS',
  deliveryMethod: 'PICKUP',
  scheduledFor: '2026-11-27T20:00:00.000Z',
  readyNotifiedAt: null,
  preparationStartedAt: null,
  maxPrepTimeMinutes: 40,
  customerName: null,
  deliveryNotes: null,
  eventName: null,
  items: [{ id: 'oi-1', productId: 'p-1', name: 'Torta de Zanahoria', quantity: 1 }],
};

describe('KdsService', () => {
  afterEach(() => {
    orderEvents.removeAllListeners();
  });

  it('queries active queue using the current request DataScope', async () => {
    const findActiveQueue = vi.fn().mockResolvedValue([sampleItem]);
    const service = new KdsService({
      repository: { findActiveQueue, findQueueItemById: vi.fn() },
      hub: new KdsStreamHub(),
      logger: silentLogger,
    });

    const result = await requestContextStore.run(
      { userId: 'dev-1', systemRole: 'DEV', isTest: true, requestId: 'req-1', actor: 'user' },
      () => service.getQueue(),
    );

    expect(findActiveQueue).toHaveBeenCalledWith({ isTest: true });
    expect(result).toEqual([sampleItem]);
  });

  it('broadcasts order.status_changed when an active order is created', async () => {
    const hub = new KdsStreamHub();
    const broadcastSpy = vi.spyOn(hub, 'broadcast');
    const findQueueItemById = vi.fn().mockResolvedValue(sampleItem);

    const service = new KdsService({
      repository: { findActiveQueue: vi.fn(), findQueueItemById },
      hub,
      logger: silentLogger,
    });

    const unbind = service.bindOrderEvents();
    orderEvents.emit(ORDER_EVENTS.created, {
      orderId: 'order-1',
      orderNumber: 101,
      status: 'PENDING',
      isTest: false,
      occurredAt: new Date(),
    });

    await vi.waitFor(() => {
      expect(broadcastSpy).toHaveBeenCalledWith(false, KDS_SSE_EVENTS.statusChanged, sampleItem);
    });

    unbind();
  });

  it('ignores order.created events for non-active KDS statuses (e.g. DELIVERED)', async () => {
    const hub = new KdsStreamHub();
    const broadcastSpy = vi.spyOn(hub, 'broadcast');
    const findQueueItemById = vi.fn();

    const service = new KdsService({
      repository: { findActiveQueue: vi.fn(), findQueueItemById },
      hub,
      logger: silentLogger,
    });

    await service.handleOrderCreated({
      orderId: 'order-2',
      orderNumber: 102,
      status: 'DELIVERED',
      isTest: false,
      occurredAt: new Date(),
    });

    expect(findQueueItemById).not.toHaveBeenCalled();
    expect(broadcastSpy).not.toHaveBeenCalled();
  });

  it('broadcasts order.removed when an order is cancelled', () => {
    const hub = new KdsStreamHub();
    const broadcastSpy = vi.spyOn(hub, 'broadcast');
    const service = new KdsService({
      repository: { findActiveQueue: vi.fn(), findQueueItemById: vi.fn() },
      hub,
      logger: silentLogger,
    });

    const unbind = service.bindOrderEvents();
    orderEvents.emit(ORDER_EVENTS.removed, {
      orderId: 'order-1',
      orderNumber: 101,
      status: 'CANCELLED',
      isTest: true,
    });

    expect(broadcastSpy).toHaveBeenCalledWith(true, KDS_SSE_EVENTS.removed, {
      id: 'order-1',
      orderNumber: 101,
      status: 'CANCELLED',
    });

    unbind();
  });
});
