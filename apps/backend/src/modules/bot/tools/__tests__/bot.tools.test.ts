import { describe, expect, it, vi } from 'vitest';

import { localDateTimeToInstant } from '../../../../shared/time/business-calendar.js';
import { emptyContext } from '../../conversation/conversation.context.js';
import type { ChatSessionSnapshot } from '../../conversation/conversation.types.js';
import { BOT_TOOLS } from '../bot.tools.js';
import type { CreateBotOrderInput, ToolContext, ToolDependencies } from '../tools.types.js';

const COOKIE = '11111111-1111-4111-8111-111111111111';
const BROWNIE = '22222222-2222-4222-8222-222222222222';

// Monday 2026-12-07 13:00 in Bogota; open Monday-Saturday 12:00-18:00.
const NOW = localDateTimeToInstant('2026-12-07', 13 * 60);

const session: ChatSessionSnapshot = {
  id: 'session-1',
  customerPhone: '573001234567',
  customerName: 'Laura',
  isTest: true,
  status: 'ACTIVE',
  context: {},
  lastCustomerMessageAt: NOW,
  expiresAt: NOW,
};

function buildDeps(overrides: Partial<ToolDependencies> = {}): ToolDependencies {
  return {
    getMenu: vi.fn(async () => [
      {
        id: COOKIE,
        name: 'Galleta red velvet',
        description: null,
        price: 8000,
        prepTimeMinutes: 40,
        category: 'Galletas',
      },
      {
        id: BROWNIE,
        name: 'Brownie',
        description: null,
        price: 6500.5,
        prepTimeMinutes: 60,
        category: 'Postres',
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
      total: 16000,
      scheduledFor: input.scheduledFor,
      deliveryMethod: input.delivery.method,
      deliveryAddress: input.delivery.address,
      items: [],
    })),
    afterOrderCreated: vi.fn(async () => ({ paymentUrl: 'https://pay.test/abc', expiresAt: NOW })),
    findCustomerOrder: vi.fn(async () => null),
    requestHuman: vi.fn(async () => undefined),
    ...overrides,
  };
}

function buildCtx(deps = buildDeps()): ToolContext {
  return { session, context: emptyContext(), now: NOW, deps };
}

const run = (name: string, args: unknown, ctx: ToolContext) => {
  const tool = BOT_TOOLS[name];
  if (!tool) throw new Error(`missing tool ${name}`);
  return tool.execute(tool.argsSchema.parse(args) as never, ctx);
};

describe('get_menu', () => {
  it('tells the model how to answer when nothing is on the menu', async () => {
    const ctx = buildCtx(buildDeps({ getMenu: vi.fn(async () => []) }));
    const result = await run('get_menu', {}, ctx);

    expect(result).toMatchObject({ ok: true, products: [] });
    expect(result.note).toContain('No pases la conversación a un asesor');
  });
});

describe('update_cart', () => {
  it('adds products and returns a server-computed summary in COP', async () => {
    const ctx = buildCtx();
    await run('update_cart', { action: 'add', productId: COOKIE, quantity: 2 }, ctx);
    const result = await run(
      'update_cart',
      { action: 'add', productId: BROWNIE, quantity: 1 },
      ctx,
    );

    expect(ctx.context.cart).toEqual([
      { productId: COOKIE, quantity: 2 },
      { productId: BROWNIE, quantity: 1 },
    ]);
    // 2 × 8.000 + 6.500,50 computed in cents
    expect(result.formattedSummary).toContain('2 × Galleta red velvet');
    expect(result.subtotal).toBe('$22.501');
  });

  it('accumulates with add and replaces with set', async () => {
    const ctx = buildCtx();
    await run('update_cart', { action: 'add', productId: COOKIE, quantity: 2 }, ctx);
    await run('update_cart', { action: 'add', productId: COOKIE, quantity: 1 }, ctx);
    expect(ctx.context.cart[0]?.quantity).toBe(3);

    await run('update_cart', { action: 'set', productId: COOKIE, quantity: 1 }, ctx);
    expect(ctx.context.cart[0]?.quantity).toBe(1);
  });

  it('rejects products that are not on the menu', async () => {
    const ctx = buildCtx();
    const result = await run(
      'update_cart',
      { action: 'add', productId: 'invented', quantity: 1 },
      ctx,
    );

    expect(result.ok).toBe(false);
    expect(ctx.context.cart).toEqual([]);
  });

  it('removes and clears', async () => {
    const ctx = buildCtx();
    await run('update_cart', { action: 'add', productId: COOKIE, quantity: 2 }, ctx);
    await run('update_cart', { action: 'remove', productId: COOKIE }, ctx);
    expect(ctx.context.cart).toEqual([]);

    await run('update_cart', { action: 'add', productId: COOKIE, quantity: 2 }, ctx);
    await run('update_cart', { action: 'clear' }, ctx);
    expect(ctx.context.cart).toEqual([]);
  });
});

describe('set_delivery', () => {
  it('stores a pickup inside business hours', async () => {
    const ctx = buildCtx();
    const result = await run(
      'set_delivery',
      { method: 'PICKUP', date: '2026-12-08', time: '15:00' },
      ctx,
    );

    expect(result.ok).toBe(true);
    expect(ctx.context.delivery).toMatchObject({
      method: 'PICKUP',
      address: null,
      scheduledFor: localDateTimeToInstant('2026-12-08', 15 * 60).toISOString(),
    });
  });

  it('requires a full address for delivery', async () => {
    const ctx = buildCtx();
    const result = await run(
      'set_delivery',
      { method: 'DELIVERY', address: 'Cra 5', date: '2026-12-08', time: '15:00' },
      ctx,
    );

    expect(result.ok).toBe(false);
    expect(ctx.context.delivery).toBeNull();
  });

  it('rejects times without enough preparation and proposes the earliest slot', async () => {
    const ctx = buildCtx();
    await run('update_cart', { action: 'add', productId: BROWNIE, quantity: 1 }, ctx); // 60 min prep
    const result = await run(
      'set_delivery',
      { method: 'PICKUP', date: '2026-12-07', time: '13:30' },
      ctx,
    );

    expect(result.ok).toBe(false);
    expect(result.earliestAvailable).toMatch(/2:00/);
  });

  it('rejects closed days (Sunday)', async () => {
    const ctx = buildCtx();
    const result = await run(
      'set_delivery',
      { method: 'PICKUP', date: '2026-12-13', time: '15:00' },
      ctx,
    );

    expect(result).toMatchObject({ ok: false, error: 'A esa hora el negocio está cerrado.' });
  });

  it('rejects malformed dates through the schema', () => {
    expect(
      BOT_TOOLS.set_delivery?.argsSchema.safeParse({
        method: 'PICKUP',
        date: 'mañana',
        time: '3pm',
      }).success,
    ).toBe(false);
  });
});

describe('create_order', () => {
  async function readyCtx(deps = buildDeps()) {
    const ctx = buildCtx(deps);
    await run('update_cart', { action: 'add', productId: COOKIE, quantity: 2 }, ctx);
    await run(
      'set_delivery',
      {
        method: 'DELIVERY',
        address: 'Calle 5 # 38-20, San Fernando',
        date: '2026-12-08',
        time: '15:00',
      },
      ctx,
    );
    return ctx;
  }

  it('creates the order, clears the cart and returns the payment link', async () => {
    const deps = buildDeps();
    const ctx = await readyCtx(deps);
    const result = await run('create_order', { customerConfirmed: true }, ctx);

    expect(deps.createOrder).toHaveBeenCalledWith(
      {
        items: [{ productId: COOKIE, quantity: 2 }],
        delivery: { method: 'DELIVERY', address: 'Calle 5 # 38-20, San Fernando', notes: null },
        scheduledFor: localDateTimeToInstant('2026-12-08', 15 * 60),
      },
      session,
    );
    expect(result).toMatchObject({
      ok: true,
      orderNumber: 128,
      total: '$16.000',
      paymentUrl: 'https://pay.test/abc',
      transferInstructions: null,
      proofDueAt: null,
    });
    expect(ctx.context).toMatchObject({ cart: [], delivery: null, pendingOrderNumber: 128 });
  });

  it('returns the transfer instructions and the proof deadline when there is no link', async () => {
    const deps = buildDeps();
    vi.mocked(deps.afterOrderCreated).mockResolvedValueOnce({
      paymentUrl: null,
      expiresAt: null,
      transferInstructions: 'Nequi 300 000 0000',
      paymentDueAt: NOW,
    });
    const ctx = await readyCtx(deps);

    const result = await run('create_order', { customerConfirmed: true }, ctx);

    expect(result).toMatchObject({
      paymentUrl: null,
      transferInstructions: 'Nequi 300 000 0000',
      proofDueAt: expect.any(String),
    });
  });

  it('does not create a second order on a repeated confirmation', async () => {
    const deps = buildDeps();
    const ctx = await readyCtx(deps);
    await run('create_order', { customerConfirmed: true }, ctx);
    const second = await run('create_order', { customerConfirmed: true }, ctx);

    expect(deps.createOrder).toHaveBeenCalledTimes(1);
    expect(second).toMatchObject({ ok: true, alreadyCreated: true, orderNumber: 128 });
  });

  it('refuses without delivery data', async () => {
    const ctx = buildCtx();
    await run('update_cart', { action: 'add', productId: COOKIE, quantity: 1 }, ctx);

    expect(await run('create_order', { customerConfirmed: true }, ctx)).toMatchObject({
      ok: false,
    });
  });

  it('requires explicit confirmation in its arguments', () => {
    expect(BOT_TOOLS.create_order?.argsSchema.safeParse({ customerConfirmed: false }).success).toBe(
      false,
    );
  });

  it('aborts when a product left the menu and removes it from the cart', async () => {
    const deps = buildDeps();
    const ctx = await readyCtx(deps);
    vi.mocked(deps.getMenu).mockResolvedValue([]);

    const result = await run('create_order', { customerConfirmed: true }, ctx);

    expect(result.ok).toBe(false);
    expect(deps.createOrder).not.toHaveBeenCalled();
    expect(ctx.context.cart).toEqual([]);
  });
});

describe('get_order_status and request_human', () => {
  it('looks up orders only for the sender phone and test scope', async () => {
    const deps = buildDeps({
      findCustomerOrder: vi.fn(async () => ({
        orderNumber: 105,
        status: 'IN_PREPARATION' as const,
        paymentStatus: 'PAID' as const,
        scheduledFor: NOW,
        deliveryMethod: 'PICKUP' as const,
        total: 16000,
      })),
    });
    const result = await run('get_order_status', { orderNumber: 105 }, buildCtx(deps));

    expect(deps.findCustomerOrder).toHaveBeenCalledWith('573001234567', true, 105);
    expect(result).toMatchObject({ ok: true, status: 'En preparación 👩‍🍳', payment: 'Pagado' });
  });

  it('reports not found for orders of other customers', async () => {
    expect(await run('get_order_status', { orderNumber: 999 }, buildCtx())).toMatchObject({
      ok: false,
    });
  });

  it('hands the session over to a human', async () => {
    const deps = buildDeps();
    await run('request_human', { reason: 'Reclamo' }, buildCtx(deps));

    expect(deps.requestHuman).toHaveBeenCalledWith('session-1');
  });
});
