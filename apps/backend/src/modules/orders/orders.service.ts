import { getRequestContext } from '../../shared/context/index.js';
import type { RequestContext } from '../../shared/context/index.js';
import { httpErrors } from '../../shared/errors/app-error.js';
import type { OrderStatus } from './orders.constants.js';
import { validateListOrdersQuery } from './orders.schemas.js';
import { createOrdersRepository } from './orders.repository.js';
import type { OrdersRepository, OrdersService } from './orders.types.js';

export const ORDERS_PAGE_SIZE = 20;

const FINANCIAL_STATUSES: OrderStatus[] = ['PAID', 'IN_PREPARATION', 'READY'];

export function createOrdersService(
  repository: OrdersRepository = createOrdersRepository(),
  getContext: () => RequestContext = getRequestContext,
): OrdersService {
  return {
    async listOrders(input, canViewFinancials) {
      const query = validateListOrdersQuery(input);
      const context = getContext();
      if (context.actor !== 'user' || !context.userId) throw httpErrors.unauthorized();

      const isTest = context.systemRole === 'DEV';
      const allowedStatuses = canViewFinancials
        ? query.statuses
        : query.statuses
          ? query.statuses.filter((status) => FINANCIAL_STATUSES.includes(status))
          : FINANCIAL_STATUSES;

      const result = await repository.listOrders({
        statuses: allowedStatuses,
        deliveryMethod: query.deliveryMethod,
        scheduledFrom: query.scheduledFrom,
        scheduledTo: query.scheduledTo,
        search: query.search,
        isTest,
        skip: (query.page - 1) * ORDERS_PAGE_SIZE,
        take: ORDERS_PAGE_SIZE,
      });

      return {
        items: result.items.map((order) => ({
          id: order.id,
          orderNumber: order.orderNumber,
          status: order.status,
          deliveryMethod: order.deliveryMethod,
          scheduledFor: order.scheduledFor,
          createdAt: order.createdAt,
          readyAt: order.readyAt,
          readyNotifiedAt: order.readyNotifiedAt,
          customer: order.customer,
          ...(canViewFinancials
            ? {
                subtotal: Number(order.subtotal),
                total: Number(order.total),
                deliveryFee: Number(order.deliveryFee),
              }
            : {}),
        })),
        page: query.page,
        pageSize: ORDERS_PAGE_SIZE,
        total: result.total,
        totalPages: Math.ceil(result.total / ORDERS_PAGE_SIZE),
      };
    },
    async getOrderDetail(id, canViewFinancials) {
      const context = getContext();
      if (context.actor !== 'user' || !context.userId) throw httpErrors.unauthorized();
      if (typeof id !== 'string' || !id) {
        throw httpErrors.notFound('Pedido no encontrado', 'ORDER_NOT_FOUND');
      }

      const order = await repository.findOrderById(
        id,
        context.systemRole === 'DEV',
        canViewFinancials,
      );
      if (
        !order ||
        (!canViewFinancials && !FINANCIAL_STATUSES.includes(order.status))
      ) {
        throw httpErrors.notFound('Pedido no encontrado', 'ORDER_NOT_FOUND');
      }
      if (canViewFinancials) return order;

      return {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        deliveryMethod: order.deliveryMethod,
        scheduledFor: order.scheduledFor,
        createdAt: order.createdAt,
        readyAt: order.readyAt,
        readyNotifiedAt: order.readyNotifiedAt,
        deliveryAddress: order.deliveryAddress,
        deliveryNotes: order.deliveryNotes,
        customer: order.customer,
        items: order.items.map(({ id, productId, productName, quantity }) => ({
          id,
          productId,
          productName,
          quantity,
        })),
        statusHistory: order.statusHistory,
      };
    },
  };
}
