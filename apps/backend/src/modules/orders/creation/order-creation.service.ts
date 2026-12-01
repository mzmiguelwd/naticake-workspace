import type { DataScope } from '../../../shared/context/index.js';
import { httpErrors } from '../../../shared/errors/app-error.js';
import { logger } from '../../../shared/logger/index.js';
import { MINUTE_MS } from '../../../shared/time/time.constants.js';
import { orderEvents } from '../index.js';
import {
  MAX_QUANTITY_PER_PRODUCT,
  ORDER_EVENTS,
  ORDERS_LOG_MESSAGES,
} from '../orders.constants.js';
import { ordersErrors } from '../orders.errors.js';
import { createOrderSchema } from './order-creation.schemas.js';
import type {
  CreatedOrder,
  NewOrder,
  OrderCreationActor,
  OrderCreationRepository,
} from './order-creation.types.js';

const MAX_SCHEDULE_DAYS = 30;
const DAY_MS = 24 * 60 * MINUTE_MS;
const MAX_TOTAL_QUANTITY = 100;

function fieldError(field: string, message: string) {
  return httpErrors.unprocessable('INVALID_ORDER', message, { field });
}

function toCents(amount: number): number {
  return Math.round(amount * 100);
}

function fromCents(amount: number): number {
  return amount / 100;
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

function formatCombosDiscountReason(
  orderCombos: { comboName: string; quantity: number }[],
): string | null {
  if (orderCombos.length === 0) return null;

  return orderCombos
    .map((combo) => `${combo.quantity}× ${combo.comboName}`)
    .join(', ')
    .slice(0, 200);
}

export function createOrderCreationService(repository: OrderCreationRepository) {
  return {
    async create(
      body: unknown,
      actor: OrderCreationActor,
      scope: DataScope,
    ): Promise<CreatedOrder> {
      const input = createOrderSchema.parse(body);

      if (input.eventId) {
        const event = await repository.findEventById(input.eventId);

        if (event?.status !== 'ACTIVE') {
          throw fieldError('eventId', 'El evento seleccionado no existe o ya fue cerrado.');
        }
      }

      const items = mergeItems(input.items);

      const products = await repository.findProductsByIds(items.map((item) => item.productId));
      const productsById = new Map(products.map((product) => [product.id, product]));

      const resolvedItems = items.map((item) => {
        const product = productsById.get(item.productId);
        if (!product?.isActive) {
          throw fieldError('items', 'Uno o más productos no existen o no están disponibles.');
        }

        return { product, quantity: item.quantity };
      });

      const now = Date.now();
      const latestPreparationMinutes = Math.max(
        ...resolvedItems.map((item) => item.product.prepTimeMinutes),
      );

      const scheduledAt = input.scheduledFor.getTime();
      const latestSchedule = now + MAX_SCHEDULE_DAYS * DAY_MS;

      if (actor.source !== 'POS') {
        const earliestSchedule = now + latestPreparationMinutes * MINUTE_MS;
        const earliestAllowed = earliestSchedule - 2 * MINUTE_MS;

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

      const deliveryFee = input.deliveryMethod === 'DELIVERY' ? toCents(input.deliveryFee ?? 0) : 0;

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

      const subtotal = orderItems.reduce((sum, item) => sum + toCents(item.lineTotal), 0);
      const combosDiscount = orderCombos.reduce(
        (sum, combo) => sum + toCents(combo.totalDiscount),
        0,
      );
      const manualDiscount = toCents(input.discount);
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

      const autoCombosReason = formatCombosDiscountReason(orderCombos);

      const newOrder: NewOrder = {
        customerPhone: input.customerPhone ?? null,
        customerName: input.customerName ?? null,
        eventId: input.eventId ?? null,
        createdById: actor.createdById,
        source: actor.source,
        scope,
        deliveryMethod: input.deliveryMethod,
        deliveryAddress:
          input.deliveryMethod === 'DELIVERY' ? (input.deliveryAddress ?? null) : null,
        deliveryNotes: input.deliveryNotes ?? null,
        deliveryFee: fromCents(deliveryFee),
        scheduledFor: input.scheduledFor,
        subtotal: fromCents(subtotal),
        discount: fromCents(discount),
        discountReason: discount > 0 ? (input.discountReason ?? autoCombosReason) : null,
        total: fromCents(total),
        items: orderItems,
        combos: orderCombos,
        initialPayments: input.initialPayments,
        initialStatus: input.initialStatus,
        isBulkEntry: input.isBulkEntry,
      };

      const created = await repository.createOrder(newOrder);

      try {
        orderEvents.emit(ORDER_EVENTS.created, {
          orderId: created.id,
          orderNumber: created.orderNumber,
          status: created.status,
          isTest: scope.isTest,
          occurredAt: new Date(),
        });
      } catch (error) {
        logger.error({ err: error, orderId: created.id }, ORDERS_LOG_MESSAGES.eventListenerFailed);
      }

      return created;
    },
  };
}
