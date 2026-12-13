import { ORDER_NOTICE_MESSAGES } from './notices.constants.js';
import { noticeErrors } from './notices.errors.js';
import type { NoticeOrder, OrderNoticeDeps, SendNoticeResult } from './notices.types.js';

export function noticeTextFor(order: Pick<NoticeOrder, 'orderNumber' | 'deliveryMethod'>): string {
  return order.deliveryMethod === 'DELIVERY'
    ? ORDER_NOTICE_MESSAGES.onTheWay(order.orderNumber)
    : ORDER_NOTICE_MESSAGES.readyForPickup(order.orderNumber);
}

/** Tells the customer, once, that their READY order can be picked up or is on its way. */
export async function notifyOrderCustomerManually(
  orderId: string,
  isTest: boolean,
  deps: OrderNoticeDeps,
): Promise<{ readyNotifiedAt: string }> {
  const order = await deps.findOrder(orderId, isTest);
  if (!order) throw noticeErrors.notFound();
  if (order.source !== 'WHATSAPP') throw noticeErrors.unprocessable('notWhatsApp');
  if (order.status !== 'READY') throw noticeErrors.conflict('notReady');
  if (order.readyNotifiedAt) throw noticeErrors.conflict('alreadyNotified');

  // Claim first so two operators tapping at once send a single message.
  const claimedAt = await deps.claim(orderId, isTest);
  if (!claimedAt) throw noticeErrors.conflict('alreadyNotified');

  let result: SendNoticeResult;
  try {
    result = await deps.send(orderId, noticeTextFor(order));
  } catch {
    await deps.release(orderId, isTest);
    throw noticeErrors.unprocessable('sendFailed');
  }

  if (result !== 'sent') {
    await deps.release(orderId, isTest);
    throw noticeErrors.unprocessable(
      result === 'outside_window' ? 'outsideWindow' : 'noConversation',
    );
  }
  return { readyNotifiedAt: claimedAt.toISOString() };
}
