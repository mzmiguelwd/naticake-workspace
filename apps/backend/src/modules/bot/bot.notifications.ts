import { type Request, type Response, Router } from 'express';
import { z } from 'zod';

import type { DeliveryMethod, OrderSource, OrderStatus } from '../../generated/prisma/client.js';
import { getDataScope } from '../../shared/context/index.js';
import { httpErrors } from '../../shared/errors/app-error.js';
import { HTTP_STATUS } from '../../shared/http/http-status.js';
import { PERMISSIONS } from '../../shared/permissions/permissions.js';
import { authenticate, requirePermission } from '../auth/index.js';

/**
 * Manual "your order is ready / on its way" notice. Marking an order READY sends nothing: the
 * operator decides when to tell the customer (e.g. when the driver leaves for a 3 p.m. delivery).
 */
export const ORDER_NOTICE_MESSAGES = {
  readyForPickup: (orderNumber: number) =>
    `🍪 ¡Tu pedido *#${orderNumber}* está listo! Ya puedes pasar a recogerlo. ¡Te esperamos!`,
  onTheWay: (orderNumber: number) =>
    `🛵 ¡Tu pedido *#${orderNumber}* va en camino! Recuerda que el valor del domicilio se le paga al conductor al recibir.`,
} as const;

export const ORDER_NOTICE_ERRORS = {
  notFound: { code: 'ORDER_NOT_FOUND', message: 'El pedido no existe.' },
  notWhatsApp: {
    code: 'ORDER_NOT_FROM_WHATSAPP',
    message: 'Solo se puede avisar por WhatsApp a pedidos que llegaron por WhatsApp.',
  },
  notReady: {
    code: 'ORDER_NOT_READY',
    message: 'Solo se puede avisar al cliente cuando el pedido está listo.',
  },
  alreadyNotified: { code: 'CUSTOMER_ALREADY_NOTIFIED', message: 'Al cliente ya se le avisó.' },
  noConversation: {
    code: 'NO_WHATSAPP_CONVERSATION',
    message: 'No encontramos la conversación de WhatsApp de este pedido. Avísale por llamada.',
  },
  outsideWindow: {
    code: 'OUTSIDE_WHATSAPP_WINDOW',
    message:
      'Pasaron más de 24 h desde el último mensaje del cliente y WhatsApp no permite escribirle. Avísale por llamada.',
  },
  sendFailed: {
    code: 'NOTICE_SEND_FAILED',
    message: 'WhatsApp no aceptó el mensaje. Intenta de nuevo en un momento.',
  },
} as const;

export interface NoticeOrder {
  orderNumber: number;
  source: OrderSource;
  status: OrderStatus;
  deliveryMethod: DeliveryMethod;
  readyNotifiedAt: Date | null;
}

/** What sending one free-text message to the order's chat can end in. */
export type SendNoticeResult = 'sent' | 'no_conversation' | 'outside_window';

export interface OrderNoticeDeps {
  findOrder(orderId: string, isTest: boolean): Promise<NoticeOrder | null>;
  /** Sets readyNotifiedAt if still empty and the order READY; null when someone else did. */
  claim(orderId: string, isTest: boolean): Promise<Date | null>;
  /** Undoes a claim whose message could not be sent. */
  release(orderId: string, isTest: boolean): Promise<void>;
  send(orderId: string, text: string): Promise<SendNoticeResult>;
}

export function noticeTextFor(order: Pick<NoticeOrder, 'orderNumber' | 'deliveryMethod'>): string {
  return order.deliveryMethod === 'DELIVERY'
    ? ORDER_NOTICE_MESSAGES.onTheWay(order.orderNumber)
    : ORDER_NOTICE_MESSAGES.readyForPickup(order.orderNumber);
}

const fail = {
  notFound: () =>
    httpErrors.notFound(ORDER_NOTICE_ERRORS.notFound.code, ORDER_NOTICE_ERRORS.notFound.message),
  unprocessable: (key: 'notWhatsApp' | 'noConversation' | 'outsideWindow' | 'sendFailed') =>
    httpErrors.unprocessable(ORDER_NOTICE_ERRORS[key].code, ORDER_NOTICE_ERRORS[key].message),
  conflict: (key: 'notReady' | 'alreadyNotified') =>
    httpErrors.conflict(ORDER_NOTICE_ERRORS[key].code, ORDER_NOTICE_ERRORS[key].message),
};

/** Tells the customer, once, that their READY order can be picked up or is on its way. */
export async function notifyOrderCustomerManually(
  orderId: string,
  isTest: boolean,
  deps: OrderNoticeDeps,
): Promise<{ readyNotifiedAt: string }> {
  const order = await deps.findOrder(orderId, isTest);
  if (!order) throw fail.notFound();
  if (order.source !== 'WHATSAPP') throw fail.unprocessable('notWhatsApp');
  if (order.status !== 'READY') throw fail.conflict('notReady');
  if (order.readyNotifiedAt) throw fail.conflict('alreadyNotified');

  // Claim first so two operators tapping at once send a single message.
  const claimedAt = await deps.claim(orderId, isTest);
  if (!claimedAt) throw fail.conflict('alreadyNotified');

  let result: SendNoticeResult;
  try {
    result = await deps.send(orderId, noticeTextFor(order));
  } catch {
    await deps.release(orderId, isTest);
    throw fail.unprocessable('sendFailed');
  }

  if (result !== 'sent') {
    await deps.release(orderId, isTest);
    throw fail.unprocessable(result === 'outside_window' ? 'outsideWindow' : 'noConversation');
  }
  return { readyNotifiedAt: claimedAt.toISOString() };
}

const paramsSchema = z.object({ id: z.uuid('El identificador del pedido no es válido.') });

/** POST /order-notices/:id (orders:deliver): the operator tells the customer. */
export function createOrderNoticeRouter(deps: OrderNoticeDeps): Router {
  const router = Router();
  router.post(
    '/:id',
    authenticate,
    requirePermission(PERMISSIONS.ordersDeliver),
    async (req: Request, res: Response) => {
      const { id } = paramsSchema.parse(req.params);
      const result = await notifyOrderCustomerManually(id, getDataScope().isTest, deps);
      res.status(HTTP_STATUS.ok).json(result);
    },
  );
  return router;
}
