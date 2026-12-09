import type { Logger } from 'pino';

import {
  addDaysToLocalDate,
  type BusinessSchedule,
  getLocalParts,
  minuteToTime,
  timeToMinute,
} from '../../../shared/time/business-calendar.js';
import type { CatalogOrder, ListSection, ProductListSection } from '../../whatsapp/index.js';
import { BOT_MESSAGES } from '../bot.constants.js';
import {
  formatCop,
  formatLocalDateTime,
  formatMinute12h,
  formatShortLocalDate,
} from '../bot.format.js';
import type { ConversationContext, FlowState } from '../conversation/conversation.context.js';
import type { BotOutbound } from '../conversation/conversation.outbound.js';
import type { ChatSessionSnapshot } from '../conversation/conversation.types.js';
import { BOT_TOOLS } from '../tools/bot.tools.js';
import { priceCart } from '../tools/cart.js';
import type { ToolContext, ToolDependencies, ToolResult } from '../tools/tools.types.js';
import { availableDays, availableSlots } from './slots.js';

const DEFAULT_PREP_MINUTES = 40;
const MAX_LIST_ROWS = 10;
const MAX_QUANTITY = 50;
const MIN_ADDRESS_LENGTH = 10;

/** Typed words that always bring the main menu back. */
const MENU_KEYWORDS = /^\s*(hola|holi|buenas|buenos|buen día|menu|menú|inicio|empezar|opciones)\b/i;
const CANCEL_KEYWORDS = /^\s*(cancelar|salir)\s*$/i;

export const FLOW_IDS = {
  order: 'menu:order',
  status: 'menu:status',
  human: 'menu:human',
  cartMore: 'cart:more',
  cartContinue: 'cart:continue',
  cartClear: 'cart:clear',
  confirmYes: 'confirm:yes',
  confirmEdit: 'confirm:edit',
  confirmCancel: 'confirm:cancel',
} as const;

const idle = (): FlowState => ({
  step: 'idle',
  productId: null,
  method: null,
  address: null,
  day: null,
});

export interface FlowInput {
  text: string | null;
  replyId: string | null;
  /** Cart submitted from the WhatsApp catalog. */
  order?: CatalogOrder | null;
  isNewSession: boolean;
}

export interface FlowEngineDeps {
  outbound: Pick<BotOutbound, 'reply' | 'buttons' | 'list'> &
    Partial<Pick<BotOutbound, 'productList'>>;
  /** Meta catalog linked to the number: products are offered with the native cart. */
  catalogId?: string | null;
  tools: ToolDependencies;
  getDeliveryPolicy(): Promise<string>;
  logger: Logger;
  now?: () => Date;
}

/**
 * Guided ordering flow with WhatsApp buttons and lists: deterministic, instant and free of
 * LLM tokens. Returns false when a typed message is outside the flow (LLM fallback).
 * It reuses the bot tools, so every business rule is the same as in the LLM path.
 */
export function createFlowEngine(deps: FlowEngineDeps) {
  const now = deps.now ?? (() => new Date());

  return async function handle(
    session: ChatSessionSnapshot,
    context: ConversationContext,
    input: FlowInput,
  ): Promise<boolean> {
    const ctx: ToolContext = { session, context, now: now(), deps: deps.tools };
    const flow = context.flow;
    const send = {
      text: (body: string) => deps.outbound.reply(session, body),
      buttons: (body: string, buttons: { id: string; title: string }[]) =>
        deps.outbound.buttons(session, body, buttons),
      list: (body: string, label: string, sections: ListSection[]) =>
        deps.outbound.list(session, body, label, sections),
    };
    const MAX_CATALOG_ITEMS = 30;
    const runTool = (name: string, args: unknown): Promise<ToolResult> => {
      const tool = BOT_TOOLS[name];
      if (!tool) throw new Error(`Unknown tool ${name}`);
      return tool.execute(tool.argsSchema.parse(args) as never, ctx);
    };
    const firstName = session.customerName?.split(/\s+/)[0];

    // -- Steps ---------------------------------------------------------------

    async function mainMenu(greeting: boolean, prefix?: string) {
      context.flow = idle();
      const hello = greeting
        ? `¡Hola${firstName ? `, ${firstName}` : ''}! 👋 Bienvenido a *Naticake* 🍪\n\n`
        : '';
      await send.buttons(`${prefix ? `${prefix}\n\n` : ''}${hello}¿Qué quieres hacer?`, [
        { id: FLOW_IDS.order, title: '🍪 Hacer pedido' },
        { id: FLOW_IDS.status, title: '📦 Mi pedido' },
        { id: FLOW_IDS.human, title: '💬 Hablar con alguien' },
      ]);
    }

    /** Native cart: true when the catalog message was sent. */
    async function showCatalog(
      menu: Awaited<ReturnType<ToolDependencies['getMenu']>>,
    ): Promise<boolean> {
      if (!deps.catalogId || !deps.outbound.productList) return false;

      const sections: ProductListSection[] = [
        ...new Set(menu.map((product) => product.category)),
      ].map((category) => ({
        title: category,
        productRetailerIds: menu
          .filter((product) => product.category === category)
          .map((product) => product.id),
      }));
      try {
        await deps.outbound.productList(session, {
          catalogId: deps.catalogId,
          header: 'Menú Naticake 🍪',
          body: 'Toca *Ver artículos*, agrega lo que quieras con + y − y envía tu carrito 🛒',
          footer:
            menu.length > MAX_CATALOG_ITEMS ? 'Mostrando los primeros 30 productos' : undefined,
          sections,
        });
        context.flow = { ...flow, step: 'choosing_product', productId: null };
        return true;
      } catch (error) {
        // e.g. products still under Meta review: fall back to the list message.
        deps.logger.warn({ err: error }, 'Catalog message failed, falling back to list');
        return false;
      }
    }

    /** Replaces the cart with the one submitted from the WhatsApp catalog. */
    async function receiveCatalogOrder(order: CatalogOrder) {
      const menu = await deps.tools.getMenu();
      const byId = new Map(menu.map((product) => [product.id, product]));
      const valid = order.items.filter(
        (item) => byId.has(item.productRetailerId) && item.quantity > 0,
      );
      const unavailable = order.items.length - valid.length;

      if (valid.length === 0) {
        await send.text('Los productos de tu carrito ya no están disponibles 😔');
        await showProducts();
        return;
      }

      context.cart = valid.map((item) => ({
        productId: item.productRetailerId,
        quantity: Math.min(item.quantity, MAX_QUANTITY),
      }));
      await showCart(
        unavailable > 0
          ? `Recibí tu carrito 🛒 (quité ${unavailable} producto(s) que ya no están disponibles)`
          : 'Recibí tu carrito 🛒',
      );
    }

    async function showProducts(categoryName?: string) {
      const menu = await deps.tools.getMenu();
      if (menu.length === 0) {
        context.flow = idle();
        await send.text('Hoy no tenemos productos disponibles 😔 Escríbenos más tarde, por favor.');
        return;
      }
      if (!categoryName && (await showCatalog(menu))) return;

      const categories = [...new Set(menu.map((product) => product.category))];

      // More products than a list can hold: choose a category first.
      if (!categoryName && menu.length > MAX_LIST_ROWS && categories.length > 1) {
        context.flow = { ...flow, step: 'choosing_product', productId: null };
        await send.list('¿Qué te provoca hoy? Elige una categoría 👇', 'Ver categorías', [
          {
            title: 'Categorías',
            rows: categories.slice(0, MAX_LIST_ROWS).map((name) => ({
              id: `cat:${name}`,
              title: name,
              description: `${menu.filter((product) => product.category === name).length} productos`,
            })),
          },
        ]);
        return;
      }

      const visible = categoryName
        ? menu.filter((product) => product.category === categoryName)
        : menu;
      context.flow = { ...flow, step: 'choosing_product', productId: null };
      await send.list(
        'Este es nuestro menú 🍪 Elige un producto 👇',
        'Ver productos',
        [...new Set(visible.map((product) => product.category))].map((category) => ({
          title: category,
          rows: visible
            .filter((product) => product.category === category)
            .map((product) => ({
              id: `prod:${product.id}`,
              title: product.name,
              description: [formatCop(product.price), product.description]
                .filter(Boolean)
                .join(' · '),
            })),
        })),
      );
    }

    async function askQuantity(productId: string) {
      const product = (await deps.tools.getMenu()).find((item) => item.id === productId);
      if (!product) {
        await showProducts();
        return;
      }
      context.flow = { ...flow, step: 'choosing_quantity', productId };
      await send.buttons(
        `*${product.name}* — ${formatCop(product.price)}\n\n¿Cuántas quieres? Toca una opción o escribe el número (máx. ${MAX_QUANTITY}).`,
        [1, 2, 3].map((quantity) => ({ id: `qty:${quantity}`, title: String(quantity) })),
      );
    }

    async function showCart(prefix?: string) {
      const priced = priceCart(context.cart, await deps.tools.getMenu());
      if (priced.lines.length === 0) {
        await showProducts();
        return;
      }
      context.flow = { ...flow, step: 'cart_review', productId: null };
      await send.buttons(
        `${prefix ? `${prefix}\n\n` : ''}🛒 *Tu pedido*\n${priced.formattedSummary}`,
        [
          { id: FLOW_IDS.cartMore, title: '➕ Agregar más' },
          { id: FLOW_IDS.cartContinue, title: '✅ Continuar' },
          { id: FLOW_IDS.cartClear, title: '🗑️ Vaciar' },
        ],
      );
    }

    async function addToCart(quantity: number) {
      const productId = flow.productId;
      if (!productId) {
        await showProducts();
        return;
      }
      const result = await runTool('update_cart', { action: 'add', productId, quantity });
      if (!result.ok) {
        await send.text(String(result.error));
        await showProducts();
        return;
      }
      await showCart('¡Agregado! ✅');
    }

    async function askMethod() {
      context.flow = { ...flow, step: 'choosing_method', productId: null };
      await send.buttons(
        `¿Cómo quieres recibir tu pedido?\n\n_${await deps.getDeliveryPolicy()}_`,
        [
          { id: 'method:DELIVERY', title: '🏠 Domicilio' },
          { id: 'method:PICKUP', title: '🛍️ Recoger en local' },
        ],
      );
    }

    async function askAddress(hint?: string) {
      context.flow = { ...flow, step: 'awaiting_address', method: 'DELIVERY' };
      await send.text(
        `${hint ? `${hint}\n\n` : ''}📍 Escribe tu *dirección completa* con barrio (y torre/apartamento si aplica).`,
      );
    }

    const prepMinutes = async () =>
      priceCart(context.cart, await deps.tools.getMenu()).maxPrepMinutes || DEFAULT_PREP_MINUTES;

    async function showDays(prefix?: string) {
      const schedule: BusinessSchedule = await deps.tools.getSchedule();
      const days = availableDays(schedule, ctx.now, await prepMinutes());
      if (days.length === 0) {
        context.flow = idle();
        await send.text(
          'No tenemos horarios disponibles en los próximos días 😔 Escríbenos más tarde.',
        );
        return;
      }

      const today = getLocalParts(ctx.now).date;
      const tomorrow = addDaysToLocalDate(today, 1);
      context.flow = { ...context.flow, step: 'choosing_day', day: null };
      await send.list(`${prefix ? `${prefix}\n\n` : ''}📅 ¿Qué día lo quieres?`, 'Elegir día', [
        {
          title: 'Días disponibles',
          rows: days.map((day) => ({
            id: `day:${day.date}`,
            title:
              day.date === today
                ? `Hoy · ${formatShortLocalDate(day.date)}`
                : day.date === tomorrow
                  ? `Mañana · ${formatShortLocalDate(day.date)}`
                  : formatShortLocalDate(day.date),
            description: `Desde las ${formatMinute12h(day.firstSlotMinute)}`,
          })),
        },
      ]);
    }

    async function showTimes(date: string) {
      const slots = availableSlots(
        date,
        await deps.tools.getSchedule(),
        ctx.now,
        await prepMinutes(),
      );
      if (slots.length === 0) {
        await showDays('Ese día ya no tiene horarios disponibles.');
        return;
      }
      context.flow = { ...context.flow, step: 'choosing_time', day: date };
      await send.list(`🕐 ¿A qué hora? (${formatShortLocalDate(date)})`, 'Elegir hora', [
        {
          title: 'Horas disponibles',
          rows: slots.map((minute) => ({
            id: `time:${minuteToTime(minute)}`,
            title: formatMinute12h(minute),
          })),
        },
      ]);
    }

    async function chooseTime(time: string) {
      const { method, address, day } = context.flow;
      if (!method || !day) {
        await askMethod();
        return;
      }
      const result = await runTool('set_delivery', {
        method,
        ...(method === 'DELIVERY' && address ? { address } : {}),
        date: day,
        time,
      });
      if (!result.ok) {
        await showDays(`${String(result.error)} Elige otra opción, por favor.`);
        return;
      }
      await showSummary();
    }

    async function showSummary() {
      const priced = priceCart(context.cart, await deps.tools.getMenu());
      const delivery = context.delivery;
      if (!delivery || priced.lines.length === 0) {
        await showCart();
        return;
      }
      context.flow = { ...context.flow, step: 'confirming' };
      const lines = [
        '🧾 *Resumen de tu pedido*',
        priced.formattedSummary,
        '',
        delivery.method === 'DELIVERY'
          ? `🏠 *Domicilio:* ${delivery.address ?? ''}`
          : '🛍️ *Recoges en el local*',
        `📅 *Fecha:* ${formatLocalDateTime(new Date(delivery.scheduledFor))}`,
        delivery.method === 'DELIVERY' ? `\n_${await deps.getDeliveryPolicy()}_` : null,
        '',
        '¿Confirmamos?',
      ].filter((line) => line !== null);
      await send.buttons(lines.join('\n'), [
        { id: FLOW_IDS.confirmYes, title: '✅ Confirmar' },
        { id: FLOW_IDS.confirmEdit, title: '✏️ Cambiar' },
        { id: FLOW_IDS.confirmCancel, title: '❌ Cancelar' },
      ]);
    }

    async function confirmOrder() {
      const result = await runTool('create_order', { customerConfirmed: true });
      if (!result.ok) {
        if (result.earliestAvailable !== undefined) {
          await showDays(String(result.error));
          return;
        }
        await send.text(String(result.error));
        await showCart();
        return;
      }

      context.flow = idle();
      const payment = result.paymentUrl
        ? `\n\n💳 *Paga aquí:* ${String(result.paymentUrl)}\n_El link vence ${String(result.paymentExpiresAt)}._ Cuando se confirme el pago, tu pedido pasa a preparación.`
        : '\n\nEn un momento te enviamos cómo pagar 🙌';
      await send.text(
        result.alreadyCreated
          ? `Tu pedido *#${String(result.orderNumber)}* ya está registrado ✅`
          : `🎉 ¡Pedido *#${String(result.orderNumber)}* registrado!\nTotal: *${String(result.total)}*${payment}`,
      );
    }

    async function cancelOrder() {
      context.cart = [];
      context.delivery = null;
      await mainMenu(false, 'Listo, cancelé el pedido 👌');
    }

    async function orderStatus() {
      const result = await runTool('get_order_status', {});
      await mainMenu(
        false,
        result.ok
          ? `📦 *Pedido #${String(result.orderNumber)}*\nEstado: ${String(result.status)}\nPago: ${String(result.payment)}\nEntrega: ${String(result.deliveryMethod)} · ${String(result.scheduledFor)}`
          : 'No encontré pedidos activos para este número 🤔',
      );
    }

    async function handOff() {
      await runTool('request_human', { reason: 'El cliente pidió hablar con una persona' });
      context.flow = idle();
      await send.text(BOT_MESSAGES.handoff);
    }

    /** Repeats the prompt of the current step after an unexpected message. */
    async function reprompt() {
      const prefix = 'No te entendí 🙈 Usa las opciones, por favor 👇';
      switch (context.flow.step) {
        case 'choosing_quantity':
          if (context.flow.productId) return askQuantity(context.flow.productId);
          return showProducts();
        case 'choosing_product':
          return showProducts();
        case 'cart_review':
          return showCart(prefix);
        case 'choosing_method':
          return askMethod();
        case 'awaiting_address':
          return askAddress();
        case 'choosing_day':
          return showDays(prefix);
        case 'choosing_time':
          return context.flow.day ? showTimes(context.flow.day) : showDays(prefix);
        case 'confirming':
          return showSummary();
        case 'idle':
          return mainMenu(false, prefix);
      }
    }

    // -- Routing -------------------------------------------------------------

    if (input.order) {
      await receiveCatalogOrder(input.order);
      return true;
    }

    if (input.replyId) {
      const [rawKind, value = ''] = input.replyId.split(/:(.*)/s);
      const kind = rawKind ?? '';
      switch (kind) {
        case 'reprompt':
          await reprompt();
          return true;
        case 'menu':
          if (value === 'show') {
            await mainMenu(false);
            return true;
          }
          if (value === 'order') await (context.cart.length ? showCart() : showProducts());
          else if (value === 'status') await orderStatus();
          else if (value === 'human') await handOff();
          else await mainMenu(false);
          return true;
        case 'cat':
          await showProducts(value);
          return true;
        case 'prod':
          await askQuantity(value);
          return true;
        case 'qty':
          await addToCart(Number(value));
          return true;
        case 'cart':
          if (value === 'more') {
            if (deps.catalogId) {
              await send.text(
                'Agrega o cambia productos en el carrito y vuelve a enviarlo 🛒 (reemplaza al anterior).',
              );
            }
            await showProducts();
          } else if (value === 'continue') await askMethod();
          else {
            context.cart = [];
            await mainMenu(false, 'Vacié tu carrito 🗑️');
          }
          return true;
        case 'method':
          if (value === 'DELIVERY') await askAddress();
          else {
            context.flow = { ...context.flow, method: 'PICKUP', address: null };
            await showDays();
          }
          return true;
        case 'day':
          await showTimes(value);
          return true;
        case 'time':
          if (!/^\d{2}:\d{2}$/.test(value) || timeToMinute(value) >= 24 * 60) await reprompt();
          else await chooseTime(value);
          return true;
        case 'confirm':
          if (value === 'yes') await confirmOrder();
          else if (value === 'edit') await showCart('Cambiemos lo que necesites ✏️');
          else await cancelOrder();
          return true;
        default:
          deps.logger.warn({ replyId: input.replyId }, 'Unknown flow reply id');
          await reprompt();
          return true;
      }
    }

    const text = input.text?.trim() ?? '';

    if (CANCEL_KEYWORDS.test(text) && context.flow.step !== 'idle') {
      await cancelOrder();
      return true;
    }
    if (MENU_KEYWORDS.test(text) || (input.isNewSession && context.flow.step === 'idle')) {
      await mainMenu(true);
      return true;
    }
    if (context.flow.step === 'choosing_quantity') {
      const quantity = Number.parseInt(text, 10);
      if (
        Number.isInteger(quantity) &&
        quantity >= 1 &&
        quantity <= MAX_QUANTITY &&
        /^\s*\d+\s*$/.test(text)
      ) {
        await addToCart(quantity);
        return true;
      }
    }
    if (context.flow.step === 'awaiting_address') {
      if (text.length >= MIN_ADDRESS_LENGTH) {
        context.flow = { ...context.flow, method: 'DELIVERY', address: text };
        await showDays(`Dirección guardada: _${text}_ ✅`);
      } else {
        await askAddress('Esa dirección parece incompleta.');
      }
      return true;
    }

    // Free text outside the flow: let the LLM answer (or reprompt if there is none).
    return false;
  };
}

export type FlowEngine = ReturnType<typeof createFlowEngine>;

/** Synthetic reply ids used by the runtime (not shown to customers). */
export const INTERNAL_FLOW_IDS = {
  /** Repeat the current step's options after an unexpected message. */
  reprompt: 'reprompt:current',
  /** Show the main menu buttons (after an LLM answer outside any flow). */
  showMenu: 'menu:show',
} as const;
