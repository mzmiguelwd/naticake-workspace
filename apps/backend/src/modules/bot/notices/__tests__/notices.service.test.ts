import { describe, expect, it, vi } from 'vitest';

import { AppError } from '../../../../shared/errors/app-error.js';
import { ORDER_NOTICE_MESSAGES } from '../notices.constants.js';
import { ORDER_NOTICE_ERRORS } from '../notices.errors.js';
import { noticeTextFor, notifyOrderCustomerManually } from '../notices.service.js';
import type { NoticeOrder, OrderNoticeDeps, SendNoticeResult } from '../notices.types.js';

const CLAIMED_AT = new Date('2026-12-08T19:40:00.000Z');

const readyOrder = (overrides: Partial<NoticeOrder> = {}): NoticeOrder => ({
  orderNumber: 42,
  source: 'WHATSAPP',
  status: 'READY',
  deliveryMethod: 'DELIVERY',
  readyNotifiedAt: null,
  ...overrides,
});

function deps(
  order: NoticeOrder | null,
  options: { claimed?: Date | null; sendResult?: SendNoticeResult } = {},
) {
  const { claimed = CLAIMED_AT, sendResult = 'sent' } = options;
  return {
    findOrder: vi.fn((_id: string, _isTest: boolean) => Promise.resolve(order)),
    claim: vi.fn((_id: string, _isTest: boolean) => Promise.resolve(claimed)),
    release: vi.fn((_id: string, _isTest: boolean) => Promise.resolve()),
    send: vi.fn((_id: string, _text: string) => Promise.resolve(sendResult)),
  } satisfies OrderNoticeDeps;
}

async function expectCode(promise: Promise<unknown>, code: string) {
  const error: unknown = await promise.catch((caught: unknown) => caught);
  expect(error).toBeInstanceOf(AppError);
  expect((error as AppError).code).toBe(code);
}

describe('noticeTextFor', () => {
  it('says "on its way" for deliveries and "come for it" for pickups', () => {
    expect(noticeTextFor(readyOrder())).toBe(ORDER_NOTICE_MESSAGES.onTheWay(42));
    expect(noticeTextFor(readyOrder({ deliveryMethod: 'PICKUP' }))).toBe(
      ORDER_NOTICE_MESSAGES.readyForPickup(42),
    );
  });
});

describe('notifyOrderCustomerManually', () => {
  it('claims, sends the message and returns when it was notified', async () => {
    const d = deps(readyOrder());

    await expect(notifyOrderCustomerManually('order-1', true, d)).resolves.toEqual({
      readyNotifiedAt: CLAIMED_AT.toISOString(),
    });
    expect(d.findOrder).toHaveBeenCalledWith('order-1', true);
    expect(d.send).toHaveBeenCalledWith('order-1', ORDER_NOTICE_MESSAGES.onTheWay(42));
    expect(d.release).not.toHaveBeenCalled();
  });

  it('rejects missing, non-WhatsApp, not-ready and already notified orders without sending', async () => {
    const cases: [NoticeOrder | null, string][] = [
      [null, ORDER_NOTICE_ERRORS.notFound.code],
      [readyOrder({ source: 'POS' }), ORDER_NOTICE_ERRORS.notWhatsApp.code],
      [readyOrder({ status: 'IN_PREPARATION' }), ORDER_NOTICE_ERRORS.notReady.code],
      [readyOrder({ readyNotifiedAt: CLAIMED_AT }), ORDER_NOTICE_ERRORS.alreadyNotified.code],
    ];

    for (const [order, code] of cases) {
      const d = deps(order);
      await expectCode(notifyOrderCustomerManually('order-1', false, d), code);
      expect(d.send).not.toHaveBeenCalled();
    }
  });

  it('sends a single message when two operators tap at the same time', async () => {
    const d = deps(readyOrder(), { claimed: null });
    await expectCode(
      notifyOrderCustomerManually('order-1', false, d),
      ORDER_NOTICE_ERRORS.alreadyNotified.code,
    );
    expect(d.send).not.toHaveBeenCalled();
  });

  it('releases the claim when WhatsApp cannot be used, so the operator can retry', async () => {
    const outside = deps(readyOrder(), { sendResult: 'outside_window' });
    await expectCode(
      notifyOrderCustomerManually('order-1', false, outside),
      ORDER_NOTICE_ERRORS.outsideWindow.code,
    );
    expect(outside.release).toHaveBeenCalledWith('order-1', false);

    const noChat = deps(readyOrder(), { sendResult: 'no_conversation' });
    await expectCode(
      notifyOrderCustomerManually('order-1', false, noChat),
      ORDER_NOTICE_ERRORS.noConversation.code,
    );
    expect(noChat.release).toHaveBeenCalledWith('order-1', false);

    const failing = deps(readyOrder());
    failing.send.mockRejectedValueOnce(new Error('Meta down'));
    await expectCode(
      notifyOrderCustomerManually('order-1', false, failing),
      ORDER_NOTICE_ERRORS.sendFailed.code,
    );
    expect(failing.release).toHaveBeenCalledWith('order-1', false);
  });
});
