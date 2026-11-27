import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../shared/context/index.js', () => ({
  getDataScope: vi.fn(),
}));

vi.mock('../../../shared/logger/index.js', () => ({
  logger: { error: vi.fn(), warn: vi.fn(), info: vi.fn() },
}));

vi.mock('../orders.repository.js', () => ({
  findOrderForTransition: vi.fn(),
  transitionOrder: vi.fn(),
  findCancellationContext: vi.fn(),
}));

vi.mock('../queries/order-list.repository.js', () => ({
  findOrders: vi.fn(),
}));

vi.mock('../queries/order-detail.repository.js', () => ({
  findOrderDetail: vi.fn(),
}));

import { getDataScope } from '../../../shared/context/index.js';
import { logger } from '../../../shared/logger/index.js';
import { PERMISSIONS } from '../../../shared/permissions/permissions.js';
import { ORDER_EVENTS, STATUSES_WITHOUT_FINANCIALS } from '../orders.constants.js';
import { orderEvents } from '../orders.events.js';
import * as ordersRepository from '../orders.repository.js';
import {
  getCancellationContext,
  getOrderDetail,
  listOrders,
  transitionOrder,
} from '../orders.service.js';
import type { OrderTransitionActor, OrderTransitionDto } from '../orders.types.js';
import * as ordersDetailRepository from '../queries/order-detail.repository.js';
import * as ordersListRepository from '../queries/order-list.repository.js';

const ORDER_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

const adminActor: OrderTransitionActor = {
  type: 'user',
  userId: 'user-1',
  can: () => true,
};

const transitionedOrder: OrderTransitionDto = {
  id: ORDER_ID,
  orderNumber: 42,
  status: 'IN_PREPARATION',
  isTest: false,
  paidAt: null,
  preparationStartedAt: new Date('2030-01-01T10:00:00.000Z'),
  readyAt: null,
  deliveredAt: null,
  cancelledAt: null,
};

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getDataScope).mockReturnValue({ isTest: false });
});

afterEach(() => {
  orderEvents.removeAllListeners();
});

describe('transitionOrder', () => {
  it('throws 404 ORDER_NOT_FOUND when the order does not exist in scope', async () => {
    vi.mocked(ordersRepository.findOrderForTransition).mockResolvedValue(null);

    await expect(
      transitionOrder({
        orderId: ORDER_ID,
        to: 'IN_PREPARATION',
        actor: adminActor,
        scope: { isTest: false },
      }),
    ).rejects.toMatchObject({ status: 404, code: 'ORDER_NOT_FOUND' });
  });

  it('commits the transition and emits status_changed event', async () => {
    vi.mocked(ordersRepository.findOrderForTransition).mockResolvedValue({
      id: ORDER_ID,
      orderNumber: 42,
      status: 'PENDING',
    });
    vi.mocked(ordersRepository.transitionOrder).mockResolvedValue({
      status: 'transitioned',
      order: transitionedOrder,
    });

    const listener = vi.fn();
    orderEvents.on(ORDER_EVENTS.statusChanged, listener);

    const result = await transitionOrder({
      orderId: ORDER_ID,
      to: 'IN_PREPARATION',
      actor: adminActor,
      scope: { isTest: false },
    });

    expect(result).toEqual(transitionedOrder);
    expect(listener).toHaveBeenCalledWith(
      expect.objectContaining({
        orderId: ORDER_ID,
        from: 'PENDING',
        to: 'IN_PREPARATION',
        isTest: false,
      }),
    );
  });

  it('emits both status_changed and removed when an order is cancelled', async () => {
    vi.mocked(ordersRepository.findOrderForTransition).mockResolvedValue({
      id: ORDER_ID,
      orderNumber: 42,
      status: 'PENDING',
    });
    vi.mocked(ordersRepository.transitionOrder).mockResolvedValue({
      status: 'transitioned',
      order: { ...transitionedOrder, status: 'CANCELLED' },
    });

    const removedListener = vi.fn();
    orderEvents.on(ORDER_EVENTS.removed, removedListener);

    await transitionOrder({
      orderId: ORDER_ID,
      to: 'CANCELLED',
      reason: 'Cliente canceló por teléfono',
      refundConfirmed: true,
      actor: adminActor,
      scope: { isTest: false },
    });

    expect(removedListener).toHaveBeenCalledWith({
      orderId: ORDER_ID,
      orderNumber: 42,
      status: 'CANCELLED',
      isTest: false,
    });
  });

  it('swallows listener errors so a committed transition never fails', async () => {
    vi.mocked(ordersRepository.findOrderForTransition).mockResolvedValue({
      id: ORDER_ID,
      orderNumber: 42,
      status: 'PENDING',
    });
    vi.mocked(ordersRepository.transitionOrder).mockResolvedValue({
      status: 'transitioned',
      order: transitionedOrder,
    });

    orderEvents.on(ORDER_EVENTS.statusChanged, () => {
      throw new Error('listener boom');
    });

    await expect(
      transitionOrder({
        orderId: ORDER_ID,
        to: 'IN_PREPARATION',
        actor: adminActor,
        scope: { isTest: false },
      }),
    ).resolves.toEqual(transitionedOrder);

    expect(logger.error).toHaveBeenCalledOnce();
  });

  it.each([
    ['state_conflict', 409, 'STATE_CONFLICT'],
    ['insufficient_payments', 422, 'INSUFFICIENT_CONFIRMED_PAYMENTS'],
    ['refund_required', 422, 'REFUND_REQUIRED'],
  ] as const)('maps repository %s to HTTP %d %s', async (repoStatus, status, code) => {
    vi.mocked(ordersRepository.findOrderForTransition).mockResolvedValue({
      id: ORDER_ID,
      orderNumber: 42,
      status: 'PENDING',
    });
    vi.mocked(ordersRepository.transitionOrder).mockResolvedValue({ status: repoStatus });

    await expect(
      transitionOrder({
        orderId: ORDER_ID,
        to: 'IN_PREPARATION',
        actor: { type: 'user', userId: 'u1', can: (p) => p === PERMISSIONS.ordersAdvanceKitchen },
        scope: { isTest: false },
      }),
    ).rejects.toMatchObject({ status, code });
  });
});

describe('listOrders & getOrderDetail', () => {
  it('restricts visible statuses when includeFinancials is false', async () => {
    vi.mocked(ordersListRepository.findOrders).mockResolvedValue({
      data: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    });

    await listOrders({ page: 1, status: ['PENDING', 'DELIVERED', 'CANCELLED'] }, false);

    expect(ordersListRepository.findOrders).toHaveBeenCalledWith(
      { page: 1, statuses: ['PENDING'] },
      { isTest: false },
      false,
    );
  });

  it('defaults to STATUSES_WITHOUT_FINANCIALS when no status filter is sent without financials', async () => {
    vi.mocked(ordersListRepository.findOrders).mockResolvedValue({
      data: [],
      pagination: { page: 1, pageSize: 20, total: 0, totalPages: 0 },
    });

    await listOrders({ page: 1 }, false);

    expect(ordersListRepository.findOrders).toHaveBeenCalledWith(
      { page: 1, statuses: [...STATUSES_WITHOUT_FINANCIALS] },
      { isTest: false },
      false,
    );
  });

  it('throws 404 ORDER_NOT_FOUND when getOrderDetail returns null', async () => {
    vi.mocked(ordersDetailRepository.findOrderDetail).mockResolvedValue(null);

    await expect(getOrderDetail(ORDER_ID, false)).rejects.toMatchObject({
      status: 404,
      code: 'ORDER_NOT_FOUND',
    });
  });

  it('throws 404 ORDER_NOT_FOUND when cancellation context is missing', async () => {
    vi.mocked(ordersRepository.findCancellationContext).mockResolvedValue(null);

    await expect(getCancellationContext(999)).rejects.toMatchObject({
      status: 404,
      code: 'ORDER_NOT_FOUND',
    });
  });
});
