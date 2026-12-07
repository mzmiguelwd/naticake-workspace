import { z } from 'zod';

import {
  type BusinessSchedule,
  findEarliestSlot,
  getLocalParts,
  isOpenAt,
  localDateTimeToInstant,
  minuteToTime,
  timeToMinute,
  upcomingDays,
} from '../../../shared/time/business-calendar.js';
import { MINUTE_MS } from '../../../shared/time/time.constants.js';
import {
  formatCop,
  formatLocalDate,
  formatLocalDateTime,
  ORDER_STATUS_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../bot.format.js';
import { priceCart } from './cart.js';
import type { BotTool, ToolContext, ToolResult } from './tools.types.js';

const DEFAULT_PREP_MINUTES = 40;
const MAX_SCHEDULE_DAYS = 30;
const MIN_ADDRESS_LENGTH = 10;
const AVAILABILITY_DAYS = 7;
const DAY_MS = 24 * 60 * MINUTE_MS;

const emptyArgs = z.object({});
type EmptyArgs = z.infer<typeof emptyArgs>;

const fail = (error: string, extra: Record<string, unknown> = {}): ToolResult => ({
  ok: false,
  error,
  ...extra,
});

/** Keeps the cart consistent with the menu and returns its current pricing. */
async function currentCart(ctx: ToolContext) {
  const menu = await ctx.deps.getMenu();
  const priced = priceCart(ctx.context.cart, menu);
  if (priced.removed.length > 0) {
    ctx.context.cart = ctx.context.cart.filter((line) => !priced.removed.includes(line.productId));
  }
  return { menu, priced };
}

function earliestSlotFor(schedule: BusinessSchedule, now: Date, prepMinutes: number): Date | null {
  return findEarliestSlot(new Date(now.getTime() + prepMinutes * MINUTE_MS), schedule);
}

// ---------------------------------------------------------------------------

const getMenuTool: BotTool<EmptyArgs> = {
  declaration: {
    name: 'get_menu',
    description:
      'Devuelve el menú vigente (solo productos activos) con id, nombre, descripción, precio y categoría. Úsala antes de recomendar o agregar productos.',
    parameters: { type: 'object', properties: {} },
  },
  argsSchema: emptyArgs,
  async execute(_args, ctx) {
    const menu = await ctx.deps.getMenu();
    if (menu.length === 0) {
      return {
        ok: true,
        products: [],
        note: 'Hoy no hay productos disponibles. Díselo al cliente con amabilidad e invítalo a escribir más tarde. No pases la conversación a un asesor por esto.',
      };
    }
    return {
      ok: true,
      products: menu.map((product) => ({
        id: product.id,
        name: product.name,
        description: product.description,
        category: product.category,
        price: formatCop(product.price),
      })),
    };
  },
};

const updateCartArgs = z.object({
  action: z.enum(['add', 'remove', 'set', 'clear']),
  productId: z.string().optional(),
  quantity: z.number().int().min(1).max(50).optional(),
});

const updateCartTool: BotTool<z.infer<typeof updateCartArgs>> = {
  declaration: {
    name: 'update_cart',
    description:
      'Modifica el carrito. add suma unidades, set fija la cantidad exacta, remove quita el producto, clear vacía el carrito. Devuelve formattedSummary, que debes copiar textualmente al cliente.',
    parameters: {
      type: 'object',
      properties: {
        action: { type: 'string', enum: ['add', 'remove', 'set', 'clear'] },
        productId: { type: 'string', description: 'id del producto según get_menu' },
        quantity: { type: 'integer', description: 'Unidades (1 a 50). Requerido para add y set.' },
      },
      required: ['action'],
    },
  },
  argsSchema: updateCartArgs,
  async execute(args, ctx) {
    if (args.action === 'clear') {
      ctx.context.cart = [];
      return { ok: true, formattedSummary: 'El carrito está vacío.' };
    }

    if (!args.productId) return fail('Falta productId.');
    const menu = await ctx.deps.getMenu();
    const product = menu.find((item) => item.id === args.productId);
    if (!product) {
      return fail('Ese producto no existe o no está disponible. Consulta get_menu.');
    }

    const existing = ctx.context.cart.find((line) => line.productId === product.id);

    if (args.action === 'remove') {
      ctx.context.cart = ctx.context.cart.filter((line) => line.productId !== product.id);
    } else {
      if (!args.quantity) return fail('Falta quantity (entero de 1 a 50).');
      const quantity =
        args.action === 'add' ? (existing?.quantity ?? 0) + args.quantity : args.quantity;
      if (quantity > 50) return fail('La cantidad máxima por producto es 50.');

      ctx.context.cart = existing
        ? ctx.context.cart.map((line) =>
            line.productId === product.id ? { ...line, quantity } : line,
          )
        : [...ctx.context.cart, { productId: product.id, quantity }];
    }

    const priced = priceCart(ctx.context.cart, menu);
    return {
      ok: true,
      subtotal: formatCop(priced.subtotal),
      formattedSummary: priced.formattedSummary,
    };
  },
};

const getAvailableTimesTool: BotTool<EmptyArgs> = {
  declaration: {
    name: 'get_available_times',
    description:
      'Devuelve el horario de atención de los próximos 7 días y la hora más temprana posible para el pedido actual (según el tiempo de preparación del carrito).',
    parameters: { type: 'object', properties: {} },
  },
  argsSchema: emptyArgs,
  async execute(_args, ctx) {
    const [schedule, { priced }] = await Promise.all([ctx.deps.getSchedule(), currentCart(ctx)]);
    const today = getLocalParts(ctx.now).date;
    const earliest = earliestSlotFor(
      schedule,
      ctx.now,
      priced.maxPrepMinutes || DEFAULT_PREP_MINUTES,
    );

    return {
      ok: true,
      days: upcomingDays(today, AVAILABILITY_DAYS, schedule).map((day) => ({
        date: day.date,
        label: formatLocalDate(day.date),
        hours:
          day.isOpen && day.opensAtMinute !== null && day.closesAtMinute !== null
            ? `${minuteToTime(day.opensAtMinute)}-${minuteToTime(day.closesAtMinute)}`
            : 'cerrado',
      })),
      earliestAvailable: earliest ? formatLocalDateTime(earliest) : null,
    };
  },
};

const setDeliveryArgs = z.object({
  method: z.enum(['PICKUP', 'DELIVERY']),
  address: z.string().trim().max(500).optional(),
  notes: z.string().trim().max(500).optional(),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date debe ser YYYY-MM-DD'),
  time: z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, 'time debe ser HH:mm (24 h)'),
});

const setDeliveryTool: BotTool<z.infer<typeof setDeliveryArgs>> = {
  declaration: {
    name: 'set_delivery',
    description:
      'Guarda cómo y cuándo recibe el cliente el pedido. method PICKUP (recoge en el local) o DELIVERY (domicilio, requiere dirección). date y time en hora de Colombia. Valida horario y tiempo de preparación; si falla, propone la hora más temprana.',
    parameters: {
      type: 'object',
      properties: {
        method: { type: 'string', enum: ['PICKUP', 'DELIVERY'] },
        address: {
          type: 'string',
          description: 'Dirección completa con barrio. Obligatoria para DELIVERY.',
        },
        notes: {
          type: 'string',
          description: 'Indicaciones opcionales (apto, punto de referencia).',
        },
        date: { type: 'string', description: 'Fecha local YYYY-MM-DD' },
        time: {
          type: 'string',
          description: 'Hora local HH:mm en formato 24 h (3 pm = 15:00, 5:30 pm = 17:30)',
        },
      },
      required: ['method', 'date', 'time'],
    },
  },
  argsSchema: setDeliveryArgs,
  async execute(args, ctx) {
    if (args.method === 'DELIVERY' && (!args.address || args.address.length < MIN_ADDRESS_LENGTH)) {
      return fail(
        'Para domicilio necesito la dirección completa (mínimo 10 caracteres, con barrio).',
      );
    }

    const [schedule, { priced }] = await Promise.all([ctx.deps.getSchedule(), currentCart(ctx)]);
    const prepMinutes = priced.maxPrepMinutes || DEFAULT_PREP_MINUTES;
    const requested = localDateTimeToInstant(args.date, timeToMinute(args.time));
    const earliest = earliestSlotFor(schedule, ctx.now, prepMinutes);
    const suggestion = earliest ? formatLocalDateTime(earliest) : null;

    if (requested.getTime() < ctx.now.getTime() + prepMinutes * MINUTE_MS) {
      return fail(`Necesitamos al menos ${prepMinutes} minutos de preparación.`, {
        earliestAvailable: suggestion,
      });
    }
    if (requested.getTime() > ctx.now.getTime() + MAX_SCHEDULE_DAYS * DAY_MS) {
      return fail(`Solo tomamos pedidos hasta ${MAX_SCHEDULE_DAYS} días adelante.`, {
        earliestAvailable: suggestion,
      });
    }
    if (!isOpenAt(requested, schedule)) {
      return fail('A esa hora el negocio está cerrado.', { earliestAvailable: suggestion });
    }

    ctx.context.delivery = {
      method: args.method,
      address: args.method === 'DELIVERY' ? (args.address ?? null) : null,
      notes: args.notes || null,
      scheduledFor: requested.toISOString(),
    };

    return {
      ok: true,
      method: args.method === 'DELIVERY' ? 'Domicilio' : 'Recoge en el local',
      address: ctx.context.delivery.address,
      scheduledFor: formatLocalDateTime(requested),
    };
  },
};

const createOrderArgs = z.object({ customerConfirmed: z.literal(true) });

const createOrderTool: BotTool<z.infer<typeof createOrderArgs>> = {
  declaration: {
    name: 'create_order',
    description:
      'Crea el pedido. Úsala SOLO después de mostrar el resumen completo (productos, total, entrega y fecha) y de que el cliente confirme explícitamente (por ejemplo "sí, confirmo").',
    parameters: {
      type: 'object',
      properties: {
        customerConfirmed: {
          type: 'boolean',
          description: 'true solo si el cliente confirmó explícitamente el resumen.',
        },
      },
      required: ['customerConfirmed'],
    },
  },
  argsSchema: createOrderArgs,
  async execute(_args, ctx) {
    // Second "sí, confirmo" after the order was created: reuse it (RF-HU23-5).
    if (ctx.context.cart.length === 0 && ctx.context.pendingOrderNumber !== null) {
      return {
        ok: true,
        alreadyCreated: true,
        orderNumber: ctx.context.pendingOrderNumber,
        message: 'El pedido ya fue creado; no se creó uno nuevo.',
      };
    }

    const { priced } = await currentCart(ctx);
    if (priced.removed.length > 0) {
      return fail('Algunos productos ya no están disponibles y se quitaron del carrito.', {
        formattedSummary: priced.formattedSummary,
      });
    }
    if (priced.lines.length === 0) return fail('El carrito está vacío.');

    const delivery = ctx.context.delivery;
    if (!delivery)
      return fail('Falta definir el método de entrega, la fecha y la hora (set_delivery).');

    const scheduledFor = new Date(delivery.scheduledFor);
    const schedule = await ctx.deps.getSchedule();
    if (
      scheduledFor.getTime() < ctx.now.getTime() + priced.maxPrepMinutes * MINUTE_MS ||
      !isOpenAt(scheduledFor, schedule)
    ) {
      ctx.context.delivery = null;
      const earliest = earliestSlotFor(schedule, ctx.now, priced.maxPrepMinutes);
      return fail('La hora elegida ya no está disponible. Pide una nueva hora con set_delivery.', {
        earliestAvailable: earliest ? formatLocalDateTime(earliest) : null,
      });
    }

    const order = await ctx.deps.createOrder(
      {
        items: priced.lines.map((line) => ({ productId: line.productId, quantity: line.quantity })),
        delivery: { method: delivery.method, address: delivery.address, notes: delivery.notes },
        scheduledFor,
      },
      ctx.session,
    );

    ctx.context.cart = [];
    ctx.context.delivery = null;
    ctx.context.pendingOrderId = order.id;
    ctx.context.pendingOrderNumber = order.orderNumber;

    const payment = await ctx.deps.afterOrderCreated(order, ctx.session);

    return {
      ok: true,
      orderNumber: order.orderNumber,
      total: formatCop(order.total),
      scheduledFor: formatLocalDateTime(order.scheduledFor),
      deliveryMethod: order.deliveryMethod === 'DELIVERY' ? 'Domicilio' : 'Recoge en el local',
      deliveryAddress: order.deliveryAddress,
      paymentUrl: payment.paymentUrl,
      paymentExpiresAt: payment.expiresAt ? formatLocalDateTime(payment.expiresAt) : null,
    };
  },
};

const orderStatusArgs = z.object({ orderNumber: z.number().int().positive().optional() });

const getOrderStatusTool: BotTool<z.infer<typeof orderStatusArgs>> = {
  declaration: {
    name: 'get_order_status',
    description:
      'Consulta el estado de un pedido del cliente que escribe. Sin orderNumber devuelve su pedido activo más reciente.',
    parameters: {
      type: 'object',
      properties: { orderNumber: { type: 'integer', description: 'Número del pedido, sin #' } },
    },
  },
  argsSchema: orderStatusArgs,
  async execute(args, ctx) {
    const order = await ctx.deps.findCustomerOrder(
      ctx.session.customerPhone,
      ctx.session.isTest,
      args.orderNumber ?? null,
    );
    if (!order) return fail('No encontré ese pedido para este número de WhatsApp.');

    return {
      ok: true,
      orderNumber: order.orderNumber,
      status: ORDER_STATUS_LABELS[order.status],
      payment: PAYMENT_STATUS_LABELS[order.paymentStatus],
      scheduledFor: formatLocalDateTime(order.scheduledFor),
      deliveryMethod: order.deliveryMethod === 'DELIVERY' ? 'Domicilio' : 'Recoge en el local',
      total: formatCop(order.total),
    };
  },
};

const requestHumanArgs = z.object({ reason: z.string().max(300).optional() });

const requestHumanTool: BotTool<z.infer<typeof requestHumanArgs>> = {
  declaration: {
    name: 'request_human',
    description:
      'Pasa la conversación a una persona del equipo y silencia el bot. Úsala SOLO si el cliente pide explícitamente hablar con una persona/asesor, presenta un reclamo, o pide algo imposible de resolver con las demás herramientas tras intentarlo. NUNCA la uses para saludar, mostrar el menú o tomar un pedido normal.',
    parameters: {
      type: 'object',
      properties: { reason: { type: 'string', description: 'Motivo breve' } },
    },
  },
  argsSchema: requestHumanArgs,
  async execute(_args, ctx) {
    await ctx.deps.requestHuman(ctx.session.id);
    return { ok: true, handoff: true };
  },
};

/** Every tool the LLM may call (RF-HT15-7). Anything else is rejected as unknown. */
export const BOT_TOOLS: Record<string, BotTool<never>> = Object.fromEntries(
  [
    getMenuTool,
    updateCartTool,
    getAvailableTimesTool,
    setDeliveryTool,
    createOrderTool,
    getOrderStatusTool,
    requestHumanTool,
  ].map((tool) => [tool.declaration.name, tool as unknown as BotTool<never>]),
);

export const HANDOFF_TOOL_NAME = requestHumanTool.declaration.name;
