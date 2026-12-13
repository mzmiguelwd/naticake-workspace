import type { OrderStatus } from '../../../generated/prisma/client.js';
import { getDataScope } from '../../../shared/context/index.js';
import { STATUSES_WITHOUT_FINANCIALS } from '../orders.constants.js';
import { ordersErrors } from '../orders.errors.js';
import * as ordersDetailRepository from './order-detail.repository.js';
import * as ordersListRepository from './order-list.repository.js';
import type { ListOrdersQuery } from './order-queries.types.js';

/** Without financial access only the statuses of adjustment can be requested. */
export function visibleStatuses(
  requested: OrderStatus[] | undefined,
  includeFinancials: boolean,
): OrderStatus[] | undefined {
  if (includeFinancials) return requested;
  if (requested === undefined) return [...STATUSES_WITHOUT_FINANCIALS];

  return requested.filter((status) => STATUSES_WITHOUT_FINANCIALS.includes(status));
}

export function listOrders({ status, ...filters }: ListOrdersQuery, includeFinancials: boolean) {
  return ordersListRepository.findOrders(
    { ...filters, statuses: visibleStatuses(status, includeFinancials) },
    getDataScope(),
    includeFinancials,
  );
}

/** 404 also for an order of the other mode or one the caller may not see. */
export async function getOrderDetail(id: string, includeFinancials: boolean) {
  const order = await ordersDetailRepository.findOrderDetail(
    id,
    getDataScope(),
    includeFinancials,
    visibleStatuses(undefined, includeFinancials),
  );

  if (!order) throw ordersErrors.orderNotFound();

  return order;
}
