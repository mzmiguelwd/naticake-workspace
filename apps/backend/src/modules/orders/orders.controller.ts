import type { Request, Response } from 'express';

import { getDataScope } from '../../shared/context/index.js';
import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { hasPermission } from '../auth/index.js';
import type { createOrderCreationService } from './creation/order-creation.service.js';
import { updateOrderSchema } from './editing/order-editing.schemas.js';
import { updateOrder } from './editing/order-editing.service.js';
import {
  cancellationQuerySchema,
  cancelOrderSchema,
  listOrdersQuerySchema,
  orderIdParamSchema,
  transitionOrderSchema,
} from './orders.schemas.js';
import { recordOrderPaymentsSchema } from './payments/order-payments.schemas.js';
import * as orderPaymentsService from './payments/order-payments.service.js';
import * as orderQueriesService from './queries/order-queries.service.js';
import * as orderTransitionsService from './transitions/order-transitions.service.js';
import type { OrderTransitionActor } from './transitions/order-transitions.types.js';

// authenticate always sets req.user; this guards against a route mounted without it.
function requireUser(req: Request) {
  if (!req.user) throw httpErrors.unauthorized();

  return req.user;
}

/** The permission check runs inside the state machine, per transition. Admin bypasses it. */
function toActor(req: Request): OrderTransitionActor {
  const user = requireUser(req);

  return { type: 'user', userId: user.id, can: (permission) => hasPermission(user, permission) };
}

type OrderCreationService = ReturnType<typeof createOrderCreationService>;

export function createOrdersController(orderCreationService: OrderCreationService) {
  return {
    async create(req: Request, res: Response): Promise<void> {
      const user = requireUser(req);

      const order = await orderCreationService.create(
        req.body,
        {
          createdById: user.id,
          source: 'POS',
        },
        getDataScope(),
      );

      res.status(HTTP_STATUS.created).json(order);
    },

    async list(req: Request, res: Response): Promise<void> {
      const query = listOrdersQuerySchema.parse(req.query);
      const includeFinancials = hasPermission(requireUser(req), PERMISSIONS.ordersViewFinancials);

      res
        .status(HTTP_STATUS.ok)
        .json(await orderQueriesService.listOrders(query, includeFinancials));
    },

    async detail(req: Request, res: Response): Promise<void> {
      const { id } = orderIdParamSchema.parse(req.params);
      const includeFinancials = hasPermission(requireUser(req), PERMISSIONS.ordersViewFinancials);

      res
        .status(HTTP_STATUS.ok)
        .json(await orderQueriesService.getOrderDetail(id, includeFinancials));
    },

    async cancellationContext(req: Request, res: Response): Promise<void> {
      const { orderNumber } = cancellationQuerySchema.parse(req.query);

      res
        .status(HTTP_STATUS.ok)
        .json(await orderTransitionsService.getCancellationContext(orderNumber));
    },

    async cancel(req: Request, res: Response): Promise<void> {
      const { id } = orderIdParamSchema.parse(req.params);
      const { reason, refundConfirmed } = cancelOrderSchema.parse(req.body);

      const order = await orderTransitionsService.transitionOrder({
        orderId: id,
        to: 'CANCELLED',
        reason,
        refundConfirmed,
        actor: toActor(req),
        scope: getDataScope(),
      });

      res.status(HTTP_STATUS.ok).json(order);
    },

    async update(req: Request, res: Response): Promise<void> {
      const user = requireUser(req);
      const { id } = orderIdParamSchema.parse(req.params);
      const input = updateOrderSchema.parse(req.body);

      const order = await updateOrder({
        orderId: id,
        input,
        editedById: user.id,
        scope: getDataScope(),
      });

      res.status(HTTP_STATUS.ok).json(order);
    },

    async transition(req: Request, res: Response): Promise<void> {
      const { id } = orderIdParamSchema.parse(req.params);
      const { to, reason, refundConfirmed } = transitionOrderSchema.parse(req.body);

      const order = await orderTransitionsService.transitionOrder({
        orderId: id,
        to,
        reason,
        refundConfirmed,
        actor: toActor(req),
        scope: getDataScope(),
      });

      res.status(HTTP_STATUS.ok).json(order);
    },

    async recordPayments(req: Request, res: Response): Promise<void> {
      const user = requireUser(req);
      const { id } = orderIdParamSchema.parse(req.params);
      const { payments } = recordOrderPaymentsSchema.parse(req.body);

      const result = await orderPaymentsService.recordOrderPayments({
        orderId: id,
        payments,
        confirmedById: user.id,
        scope: getDataScope(),
      });

      res.status(HTTP_STATUS.ok).json(result);
    },
  };
}

export type OrdersController = ReturnType<typeof createOrdersController>;
