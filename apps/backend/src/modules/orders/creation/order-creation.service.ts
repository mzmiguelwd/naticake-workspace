import type { DataScope } from '../../../shared/context/index.js';
import { httpErrors } from '../../../shared/errors/app-error.js';
import { logger } from '../../../shared/logger/index.js';
import { fromCents, toCents } from '../../../shared/money/index.js';
import { DAY_MS, MINUTE_MS } from '../../../shared/time/time.constants.js';
import { orderEvents } from '../index.js';
import {
  MAX_QUANTITY_PER_PRODUCT,
  MAX_SCHEDULE_DAYS,
  MAX_TOTAL_QUANTITY,
  ORDER_EVENTS,
  ORDERS_LOG_MESSAGES,
} from '../orders.constants.js';
import { ordersErrors } from '../orders.errors.js';
import { type CreateOrderInput, createOrderSchema } from './order-creation.schemas.js';
import type {
  CreatedOrder,
  NewOrder,
  OrderCreationActor,
  OrderCreationRepository,
} from './order-creation.types.js';

const MAX_BACKDATE_DAYS = 365;

function fieldError(field: string, message: string) {
  return httpErrors.unprocessable('INVALID_ORDER', message, { field });
}

function mergeItems(items: { productId: string; quantity: number }[]) {
  const quantities = new Map<string, number>();

  for (const item of items) {
    const quantity = (quantities.get(item.productId) ?? 0) + item.quantity;

    if (quantity > MAX_QUANTITY_PER_PRODUCT) {
      throw fieldError('items', `La cantidad máxima por producto es ${MAX_QUANTITY_PER_PRODUCT}.`);
    }

    quantities.set(item.productId, quantity);
  }

  const merged = [...quantities].map(([productId, quantity]) => ({ productId, quantity }));

  if (merged.reduce((total, item) => total + item.quantity, 0) > MAX_TOTAL_QUANTITY) {
    throw fieldError('items', `La cantidad total máxima es ${MAX_TOTAL_QUANTITY}.`);
  }

  return merged;
}

function mergeCombos(combos: { comboId: string; quantity: number }[]) {
  const quantities = new Map<string, number>();

  for (const combo of combos) {
    const quantity = (quantities.get(combo.comboId) ?? 0) + combo.quantity;

    if (quantity > MAX_QUANTITY_PER_PRODUCT) {
      throw fieldError('combos', `La cantidad máxima por combo es ${MAX_QUANTITY_PER_PRODUCT}.`);
    }

    quantities.set(combo.comboId, quantity);
  }

  return [...quantities].map(([comboId, quantity]) => ({ comboId, quantity }));
}

async function validateActiveEvent(
  repository: OrderCreationRepository,
  eventId: string | undefined,
): Promise<void> {
  if (!eventId) return;

  const event = await repository.findEventById(eventId);
  if (event?.status !== 'ACTIVE') {
    throw fieldError('eventId', 'El evento seleccionado no existe o ya fue cerrado.');
  }
}

async function resolveOrderItems(
  repository: OrderCreationRepository,
  rawItems: { productId: string; quantity: number }[],
  source: OrderCreationActor['source'],
) {
  const items = mergeItems(rawItems);
  const products = await repository.findProductsByIds(items.map((item) => item.productId));
  const productsById = new Map(products.map((product) => [product.id, product]));

  return items.map((item) => {
    const product = productsById.get(item.productId);
    if (!product?.isActive) {
      throw fieldError('items', 'Uno o más productos no existen o no están disponibles.');
    }
    // The bot never offers these; this keeps any other path from selling them on WhatsApp.
    if (source === 'WHATSAPP' && !product.availableOnWhatsApp) {
      throw fieldError('items', 'Uno o más productos solo se venden en el local.');
    }

    return { product, quantity: item.quantity };
  });
}

async function resolveOrderCombos(
  repository: OrderCreationRepository,
  rawCombos: { comboId: string; quantity: number }[] | undefined,
) {
  if (!rawCombos?.length) return [];

  const mergedCombos = mergeCombos(rawCombos);
  const combos = await repository.findCombosByIds(mergedCombos.map((combo) => combo.comboId));
  const combosById = new Map(combos.map((combo) => [combo.id, combo]));

  return mergedCombos.map(({ comboId, quantity }) => {
    const combo = combosById.get(comboId);
    if (!combo?.isActive) {
      throw fieldError('combos', 'Uno o más combos no existen o no están disponibles.');
    }

    const unitDiscount = toCents(combo.discountAmount);
    return {
      comboId: combo.id,
      comboName: combo.name,
      quantity,
      unitDiscount: fromCents(unitDiscount),
      totalDiscount: fromCents(unitDiscount * quantity),
    };
  });
}

function validateSchedule(
  scheduledFor: Date,
  source: OrderCreationActor['source'],
  latestPreparationMinutes: number,
  now: number,
): void {
  const scheduledAt = scheduledFor.getTime();
  const latestSchedule = now + MAX_SCHEDULE_DAYS * DAY_MS;

  if (source !== 'POS') {
    const earliestAllowed = now + (latestPreparationMinutes - 2) * MINUTE_MS;
    if (scheduledAt < earliestAllowed) {
      throw fieldError(
        'scheduledFor',
        'La hora solicitada no permite completar la preparación del pedido.',
      );
    }
  }

  if (scheduledAt > latestSchedule) {
    throw fieldError(
      'scheduledFor',
      `El pedido no puede programarse con más de ${MAX_SCHEDULE_DAYS} días de anticipación.`,
    );
  }
}

function validateRecordedAt(
  recordedAt: Date | undefined,
  source: OrderCreationActor['source'],
  now: number,
): void {
  if (!recordedAt) return;

  if (source !== 'POS') {
    throw fieldError('recordedAt', 'Solo se pueden registrar fechas pasadas desde caja.');
  }

  const recordedTime = recordedAt.getTime();
  if (recordedTime > now + 2 * MINUTE_MS) {
    throw fieldError('recordedAt', 'La fecha del pedido no puede estar en el futuro.');
  }

  if (recordedTime < now - MAX_BACKDATE_DAYS * DAY_MS) {
    throw fieldError(
      'recordedAt',
      `No se pueden registrar pedidos con más de ${MAX_BACKDATE_DAYS} días de antigüedad.`,
    );
  }
}

function resolveManualDiscounts(
  input: CreateOrderInput,
): Array<{ reason: string; amount: number }> {
  if (input.discounts && input.discounts.length > 0) {
    return input.discounts.map((d) => ({
      reason: d.reason.trim(),
      amount: fromCents(toCents(d.amount)),
    }));
  }

  if (input.discount > 0 && input.discountReason) {
    return [{ reason: input.discountReason.trim(), amount: fromCents(toCents(input.discount)) }];
  }

  return [];
}

function formatDiscountReasonSummary(
  manualDiscounts: Array<{ reason: string; amount: number }>,
  orderCombos: { comboName: string; quantity: number }[],
): string | null {
  const parts: string[] = [];

  if (orderCombos.length > 0) {
    parts.push(orderCombos.map((c) => `${c.quantity}× ${c.comboName}`).join(', '));
  }

  if (manualDiscounts.length > 0) {
    parts.push(manualDiscounts.map((d) => d.reason).join(' · '));
  }

  if (parts.length === 0) return null;
  return parts.join(' · ').slice(0, 200);
}

function emitOrderCreated(created: CreatedOrder, isTest: boolean): void {
  try {
    orderEvents.emit(ORDER_EVENTS.created, {
      orderId: created.id,
      orderNumber: created.orderNumber,
      status: created.status,
      isTest,
      occurredAt: new Date(),
    });
  } catch (error) {
    logger.error({ err: error, orderId: created.id }, ORDERS_LOG_MESSAGES.eventListenerFailed);
  }
}

function buildOrderPricing(
  input: CreateOrderInput,
  orderItems: { lineTotal: number }[],
  orderCombos: { totalDiscount: number }[],
  manualDiscounts: Array<{ amount: number }>,
) {
  const deliveryFee = input.deliveryMethod === 'DELIVERY' ? toCents(input.deliveryFee ?? 0) : 0;
  const subtotal = orderItems.reduce((sum, item) => sum + toCents(item.lineTotal), 0);
  const combosDiscount = orderCombos.reduce((sum, combo) => sum + toCents(combo.totalDiscount), 0);
  const manualDiscount = manualDiscounts.reduce((sum, d) => sum + toCents(d.amount), 0);
  const discount = combosDiscount + manualDiscount;

  if (discount > subtotal) {
    throw fieldError('discount', 'El descuento no puede superar el subtotal del pedido.');
  }

  const total = subtotal - discount + deliveryFee;
  if (total <= 0) {
    throw fieldError('discount', 'El total del pedido debe ser mayor a cero.');
  }

  const initialPaidCents =
    input.initialPayments?.reduce((sum, payment) => sum + toCents(payment.amount), 0) ?? 0;

  if (initialPaidCents > total) {
    throw ordersErrors.paymentExceedsBalance();
  }

  return { deliveryFee, subtotal, discount, total };
}

export function createOrderCreationService(repository: OrderCreationRepository) {
  return {
    async create(
      body: unknown,
      actor: OrderCreationActor,
      scope: DataScope,
    ): Promise<CreatedOrder> {
      const input = createOrderSchema.parse(body);

      await validateActiveEvent(repository, input.eventId);
      const resolvedItems = await resolveOrderItems(repository, input.items, actor.source);

      const now = Date.now();
      const latestPreparationMinutes = Math.max(
        ...resolvedItems.map((item) => item.product.prepTimeMinutes),
      );

      validateSchedule(input.scheduledFor, actor.source, latestPreparationMinutes, now);
      validateRecordedAt(input.recordedAt, actor.source, now);

      const orderItems = resolvedItems.map(({ product, quantity }) => {
        const unitPrice = toCents(product.price);
        return {
          productId: product.id,
          quantity,
          unitPrice: fromCents(unitPrice),
          lineTotal: fromCents(unitPrice * quantity),
        };
      });

      const orderCombos = await resolveOrderCombos(repository, input.combos);
      const manualDiscounts = resolveManualDiscounts(input);
      const { deliveryFee, subtotal, discount, total } = buildOrderPricing(
        input,
        orderItems,
        orderCombos,
        manualDiscounts,
      );

      const discountReasonSummary = formatDiscountReasonSummary(manualDiscounts, orderCombos);

      const newOrder: NewOrder = {
        customerPhone: input.customerPhone ?? null,
        customerName: input.customerName ?? null,
        eventId: input.eventId ?? null,
        createdById: actor.createdById,
        source: actor.source,
        chatSessionId: actor.chatSessionId ?? null,
        scope,
        deliveryMethod: input.deliveryMethod,
        deliveryAddress:
          input.deliveryMethod === 'DELIVERY' ? (input.deliveryAddress ?? null) : null,
        deliveryNotes: input.deliveryNotes ?? null,
        deliveryFee: fromCents(deliveryFee),
        scheduledFor: input.scheduledFor,
        recordedAt: input.recordedAt ?? null,
        subtotal: fromCents(subtotal),
        discount: fromCents(discount),
        discountReason: discount > 0 ? discountReasonSummary : null,
        total: fromCents(total),
        items: orderItems,
        combos: orderCombos,
        discounts: manualDiscounts,
        initialPayments: input.initialPayments,
        initialStatus: input.initialStatus,
        isBulkEntry: input.isBulkEntry,
      };

      const created = await repository.createOrder(newOrder);
      emitOrderCreated(created, scope.isTest);

      return created;
    },
  };
}
