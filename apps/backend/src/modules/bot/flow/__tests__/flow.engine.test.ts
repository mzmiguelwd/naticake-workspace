import { describe, expect, it, vi } from 'vitest';

import { createLogger } from '../../../../shared/logger/create-logger.js';
import { localDateTimeToInstant } from '../../../../shared/time/business-calendar.js';
import { BOT_MESSAGES } from '../../bot.constants.js';
import { type ConversationContext, emptyContext } from '../../conversation/conversation.context.js';
import type { ChatSessionSnapshot } from '../../conversation/conversation.types.js';
import type { CreateBotOrderInput, ToolDependencies } from '../../tools/tools.types.js';
import { FLOW_IDS } from '../flow.constants.js';
import { createFlowEngine } from '../flow.engine.js';
import type { FlowInput } from '../flow.types.js';

const logger = createLogger({ level: 'silent' });
const KINDER = '11111111-1111-4111-8111-111111111111';
const SMORE = '22222222-2222-4222-8222-222222222222';
// Monday 2026-12-07 16:15 in Bogota (the time that failed with the LLM).
const NOW = localDateTimeToInstant('2026-12-07', 16 * 60 + 15);

const session: ChatSessionSnapshot = {
  id: 'session-1',
  customerPhone: '573160408273',
  customerName: 'Miguel Zuluaga',
  isTest: true,
  status: 'ACTIVE',
  context: {},
  lastCustomerMessageAt: NOW,
  expiresAt: NOW,
};

function setup(
  options: { catalogId?: string; productListFails?: boolean; privacyPolicyUrl?: string } = {},
) {
  const outbound = {
    productList: vi.fn(
      async (
        _session: ChatSessionSnapshot,
        _message: { catalogId: string; sections: { productRetailerIds: string[] }[] },
      ) => {
        if (options.productListFails) throw new Error('Products under review');
      },
    ),
    reply: vi.fn(async (_session: ChatSessionSnapshot, _text: string) => undefined),
    buttons: vi.fn(
      async (
        _session: ChatSessionSnapshot,
        _body: string,
        _buttons: { id: string; title: string }[],
      ) => undefined,
    ),
    list: vi.fn(
      async (
        _session: ChatSessionSnapshot,
        _body: string,
        _label: string,
        _sections: { title: string; rows: { id: string; title: string }[] }[],
      ) => undefined,
    ),
  };
  const tools: ToolDependencies = {
    getMenu: vi.fn(async () => [
      {
        id: KINDER,
        name: 'Kinder',
        description: null,
        price: 11000,
        prepTimeMinutes: 40,
        category: 'Galletas',
      },
      {
        id: SMORE,
        name: 'Smore',
        description: null,
        price: 11000,
        prepTimeMinutes: 40,
        category: 'Galletas',
      },
    ]),
    getSchedule: vi.fn(async () => ({
      weekly: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
        weekday,
        isOpen: weekday !== 0,
        opensAtMinute: 720,
        closesAtMinute: 1080,
      })),
      exceptions: [],
    })),
    createOrder: vi.fn(async (input: CreateBotOrderInput) => ({
      id: 'order-1',
      orderNumber: 128,
      total: 33000,
      scheduledFor: input.scheduledFor,
      deliveryMethod: input.delivery.method,
      deliveryAddress: input.delivery.address,
      items: [],
    })),
    afterOrderCreated: vi.fn(async () => ({ paymentUrl: 'https://pay.test/x', expiresAt: NOW })),
    findCustomerOrder: vi.fn(async () => null),
    requestHuman: vi.fn(async () => undefined),
  };
  const engine = createFlowEngine({
    outbound,
    catalogId: options.catalogId ?? null,
    privacyPolicyUrl: options.privacyPolicyUrl ?? null,
    tools,
    getDeliveryPolicy: async () => 'El domicilio lo pagas al recibir.',
    logger,
    now: () => NOW,
  });
  const context: ConversationContext = emptyContext();
  const tap = (replyId: string) =>
    engine(session, context, { text: null, replyId, isNewSession: false });
  const type = (text: string, extra: Partial<FlowInput> = {}) =>
    engine(session, context, { text, replyId: null, isNewSession: false, ...extra });

  return { engine, outbound, tools, context, tap, type };
}

const lastButtons = (outbound: ReturnType<typeof setup>['outbound']) =>
  (outbound.buttons.mock.calls.at(-1) as unknown as [unknown, string, { id: string }[]])[2].map(
    (b) => b.id,
  );
const lastListRows = (outbound: ReturnType<typeof setup>['outbound']) =>
  (
    outbound.list.mock.calls.at(-1) as unknown as [
      unknown,
      string,
      string,
      { rows: { id: string; title: string }[] }[],
    ]
  )[3].flatMap((section) => section.rows);

describe('guided flow', () => {
  it('greets new conversations with the main menu buttons', async () => {
    const { type, outbound } = setup();

    await expect(
      type('Hola buenas, me gustaría ordenar unas galletas', { isNewSession: true }),
    ).resolves.toBe(true);

    expect(outbound.buttons.mock.calls[0]?.[1]).toContain('Miguel');
    expect(outbound.buttons.mock.calls[0]?.[1]).not.toContain('Política de privacidad');
    expect(lastButtons(outbound)).toEqual([FLOW_IDS.order, FLOW_IDS.status, FLOW_IDS.human]);
  });

  it('links the privacy policy in the greeting when one is configured', async () => {
    const { type, tap, outbound } = setup({ privacyPolicyUrl: 'https://naticake.test/privacidad' });

    await type('Hola', { isNewSession: true });
    expect(outbound.buttons.mock.calls[0]?.[1]).toContain('https://naticake.test/privacidad');

    // Only the greeting carries it, not every return to the menu.
    await tap(FLOW_IDS.status);
    expect(outbound.buttons.mock.calls.at(-1)?.[1]).not.toContain('privacidad');
  });

  it('completes a delivery order end to end with only valid times offered', async () => {
    const { tap, type, outbound, context, tools } = setup();

    await tap(FLOW_IDS.order);
    expect(lastListRows(outbound).map((row) => row.id)).toEqual([
      `prod:${KINDER}`,
      `prod:${SMORE}`,
    ]);

    await tap(`prod:${KINDER}`);
    expect(lastButtons(outbound)).toEqual(['qty:1', 'qty:2', 'qty:3']);

    await type('2');
    expect(context.cart).toEqual([{ productId: KINDER, quantity: 2 }]);
    expect(context.flow.step).toBe('cart_review');

    await tap(FLOW_IDS.cartContinue);
    // The fee is announced before choosing, in the summary and with the final total.
    expect(outbound.buttons.mock.calls.at(-1)?.[1]).toContain('El domicilio lo pagas al recibir.');
    await tap('method:DELIVERY');
    expect(context.flow.step).toBe('awaiting_address');

    await type('Calle 18a #50-97, Unidad Oasis del Limonar, Torre 8 apto 301');
    const days = lastListRows(outbound);
    expect(days[0]).toMatchObject({ id: 'day:2026-12-07' });
    expect(days[0]?.title).toContain('Hoy');

    await tap('day:2026-12-07');
    // 16:15 + 40 min prep → 17:00 and 17:30 only.
    expect(lastListRows(outbound).map((row) => row.id)).toEqual(['time:17:00', 'time:17:30']);

    await tap('time:17:30');
    expect(context.flow.step).toBe('confirming');
    expect(outbound.buttons.mock.calls.at(-1)?.[1]).toContain('no incluye el domicilio');
    expect(context.delivery).toMatchObject({
      method: 'DELIVERY',
      address: expect.stringContaining('Calle 18a'),
    });

    await tap(FLOW_IDS.confirmYes);
    expect(tools.createOrder).toHaveBeenCalledTimes(1);
    expect(outbound.reply.mock.calls.at(-1)?.[1]).toContain('#128');
    expect(outbound.reply.mock.calls.at(-1)?.[1]).toContain('https://pay.test/x');
    expect(outbound.reply.mock.calls.at(-1)?.[1]).toContain('no incluye el domicilio');
    expect(context.flow.step).toBe('idle');
  });

  it('supports pickup without asking for an address', async () => {
    const { tap, type, context, outbound } = setup();
    await tap(`prod:${SMORE}`);
    await tap('qty:1');
    await tap(FLOW_IDS.cartContinue);
    await tap('method:PICKUP');

    expect(context.flow).toMatchObject({ step: 'choosing_day', method: 'PICKUP' });
    expect(lastListRows(outbound).length).toBeGreaterThan(0);
    void type;
  });

  it('sends the bank transfer instructions when there is no payment link', async () => {
    const { tap, tools, outbound } = setup();
    vi.mocked(tools.afterOrderCreated).mockResolvedValueOnce({
      paymentUrl: null,
      expiresAt: null,
      transferInstructions: 'Nequi 300 000 0000 a nombre de Natalia',
      paymentDueAt: NOW,
    });

    await tap(`prod:${SMORE}`);
    await tap('qty:1');
    await tap(FLOW_IDS.cartContinue);
    await tap('method:PICKUP');
    await tap('day:2026-12-07');
    await tap('time:17:30');
    await tap(FLOW_IDS.confirmYes);

    const reply = String(outbound.reply.mock.calls.at(-1)?.[1]);
    expect(reply).toContain('Nequi 300 000 0000 a nombre de Natalia');
    expect(reply).toContain('comprobante');
    // Pickup orders say nothing about the delivery fee.
    expect(reply).not.toContain('domicilio');
  });

  it('rejects incomplete addresses and invalid quantities politely', async () => {
    const { tap, type, context } = setup();
    await tap(`prod:${SMORE}`);

    await expect(type('muchas')).resolves.toBe(false); // free text → LLM fallback
    await type('99');
    expect(context.cart).toEqual([]);

    await type('3');
    await tap(FLOW_IDS.cartContinue);
    await tap('method:DELIVERY');
    await type('Cra 5');
    expect(context.flow.step).toBe('awaiting_address');
  });

  it('cancels and clears the order', async () => {
    const { tap, context } = setup();
    await tap(`prod:${SMORE}`);
    await tap('qty:2');
    await tap(FLOW_IDS.cartContinue);
    await tap('method:PICKUP');
    await tap('day:2026-12-08');
    await tap('time:15:00');
    await tap(FLOW_IDS.confirmCancel);

    expect(context.cart).toEqual([]);
    expect(context.delivery).toBeNull();
    expect(context.flow.step).toBe('idle');
  });

  it('hands over to a human from the main menu', async () => {
    const { tap, tools, outbound } = setup();
    await tap(FLOW_IDS.human);

    expect(tools.requestHuman).toHaveBeenCalledWith('session-1');
    expect(outbound.reply).toHaveBeenCalledWith(session, BOT_MESSAGES.handoff);
  });

  it('leaves unexpected free text to the LLM fallback', async () => {
    const { type } = setup();
    await expect(type('¿Las galletas tienen nueces?')).resolves.toBe(false);
  });
});

describe('guided flow with the WhatsApp catalog', () => {
  it('offers the native cart and turns the submitted order into the cart', async () => {
    const { tap, engine, outbound, context } = setup({ catalogId: '123' });

    await tap(FLOW_IDS.order);
    expect(outbound.productList).toHaveBeenCalledTimes(1);
    expect(outbound.productList.mock.calls[0]?.[1].sections[0]?.productRetailerIds).toEqual([
      KINDER,
      SMORE,
    ]);
    expect(outbound.list).not.toHaveBeenCalled();

    await engine(session, context, {
      text: null,
      replyId: null,
      isNewSession: false,
      order: {
        catalogId: '123',
        items: [
          { productRetailerId: KINDER, quantity: 3 },
          { productRetailerId: SMORE, quantity: 2 },
          { productRetailerId: 'deleted-product', quantity: 1 },
        ],
      },
    });

    expect(context.cart).toEqual([
      { productId: KINDER, quantity: 3 },
      { productId: SMORE, quantity: 2 },
    ]);
    expect(context.flow.step).toBe('cart_review');
    expect(outbound.buttons.mock.calls.at(-1)?.[1]).toContain('quité 1 producto');
  });

  it('falls back to the list message when the catalog cannot be sent', async () => {
    const { tap, outbound } = setup({ catalogId: '123', productListFails: true });

    await tap(FLOW_IDS.order);
    expect(outbound.list).toHaveBeenCalledTimes(1);
  });
});
