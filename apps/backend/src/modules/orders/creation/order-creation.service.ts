import type { DataScope } from '../../../shared/context/index.js';
import { httpErrors } from '../../../shared/errors/app-error.js';
import { MAX_QUANTITY_PER_PRODUCT } from '../orders.constants.js';
import { createOrderSchema } from './order-creation.schemas.js';
import type {
  CreatedOrder,
  NewOrder,
  OrderCreationActor,
  OrderCreationRepository,
} from './order-creation.types.js';

const MAX_SCHEDULE_DAYS = 30;
const MINUTE_MS = 60_000;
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

      const unavailable = items.filter((item) => {
        const product = productsById.get(item.productId);
        return !product?.isActive;
      });

      if (unavailable.length > 0) {
        throw fieldError('items', 'Uno o más productos no existen o no están disponibles.');
      }

      const now = Date.now();
      const latestPreparationMinutes = Math.max(
        ...items.map((item) => productsById.get(item.productId)!.prepTimeMinutes),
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

      const orderItems = items.map((item) => {
        const product = productsById.get(item.productId)!;
        const unitPrice = toCents(product.price);

        return {
          productId: item.productId,
          quantity: item.quantity,
          unitPrice: fromCents(unitPrice),
          lineTotal: fromCents(unitPrice * item.quantity),
        };
      });

      const subtotal = orderItems.reduce((sum, item) => sum + toCents(item.lineTotal), 0);
      const total = subtotal + deliveryFee;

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
        total: fromCents(total),
        items: orderItems,
        initialPayments: input.initialPayments,
        initialStatus: input.initialStatus,
      };

      return repository.createOrder(newOrder);
    },
  };
}
