import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../../../../shared/context/index.js', () => ({
  getDataScope: vi.fn(),
}));

vi.mock('../order-list.repository.js', () => ({
  findOrders: vi.fn(),
}));

vi.mock('../order-detail.repository.js', () => ({
  findOrderDetail: vi.fn(),
}));

import { getDataScope } from '../../../../shared/context/index.js';
import { STATUSES_WITHOUT_FINANCIALS } from '../../orders.constants.js';
import * as ordersDetailRepository from '../order-detail.repository.js';
import * as ordersListRepository from '../order-list.repository.js';
import { getOrderDetail, listOrders } from '../order-queries.service.js';

const ORDER_ID = '7c9e6679-7425-40de-944b-e07fc1f90ae7';

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(getDataScope).mockReturnValue({ isTest: false });
});

describe('order queries', () => {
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
});
