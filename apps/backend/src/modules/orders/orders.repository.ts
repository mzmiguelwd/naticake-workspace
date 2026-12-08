import type {
  OrderAuditAction,
  OrderPaymentStatus,
  PaymentMethod,
  Prisma,
} from '../../generated/prisma/client.js';
import type { DataScope } from '../../shared/context/index.js';
import { prisma } from '../../shared/db/prisma.js';
import { isForeignKeyViolation, isTransactionConflict } from '../../shared/db/prisma-errors.js';
import { findOrCreateCustomerInTransaction } from '../customers/index.js';
import type { UpdateOrderInput } from './editing/order-editing.schemas.js';
import { MIN_DELIVERY_ADDRESS_LENGTH } from './orders.constants.js';
import { ordersErrors } from './orders.errors.js';
import type {
  CancellationContextDto,
  OrderSnapshot,
  OrderStatusTimestampField,
  TransitionCommand,
  TransitionResult,
} from './orders.types.js';

const snapshotSelect = {
  id: true,
  orderNumber: true,
  status: true,
} satisfies Prisma.OrderSelect;

const transitionedSelect = {
  ...snapshotSelect,
  paymentStatus: true,
  isTest: true,
  paidAt: true,
  preparationStartedAt: true,
  readyAt: true,
  deliveredAt: true,
  cancelledAt: true,
} satisfies Prisma.OrderSelect;

/** An order of the other mode is reported as missing. */
export function findOrderForTransition(
  id: string,
  scope: DataScope,
): Promise<OrderSnapshot | null> {
  return prisma.order.findFirst({
    where: { id, isTest: scope.isTest },
    select: snapshotSelect,
  });
}

export async function findCancellationContext(
  orderNumber: number,
  scope: DataScope,
): Promise<CancellationContextDto | null> {
  const order = await prisma.order.findFirst({
    where: { orderNumber, isTest: scope.isTest },
    select: {
      ...snapshotSelect,
      payments: { where: { status: 'CONFIRMED' }, select: { id: true }, take: 1 },
    },
  });
  if (!order) return null;

  const { payments, ...snapshot } = order;

  return { ...snapshot, requiresRefundConfirmation: payments.length > 0 };
}

/** Prisma cannot type a computed timestamp key, so the cast is limited to these columns. */
const timestamp = (field: OrderStatusTimestampField | null, at: Date) =>
  field
    ? ({ [field]: at } as Pick<Prisma.OrderUpdateManyMutationInput, OrderStatusTimestampField>)
    : {};

async function applyTransition(
  tx: Prisma.TransactionClient,
  command: TransitionCommand,
): Promise<TransitionResult> {
  // Only an order still in `from` can move; anything else lost the race.
  const current = await tx.order.findFirst({
    where: { id: command.id, isTest: command.scope.isTest, status: command.from },
    select: { id: true },
  });
  if (!current) return { status: 'state_conflict' };

  const hasConfirmedPayments =
    command.to === 'CANCELLED' &&
    (await tx.payment.count({ where: { orderId: command.id, status: 'CONFIRMED' } })) > 0;
  if (hasConfirmedPayments && !command.refundConfirmed) return { status: 'refund_required' };

  const at = new Date();
  const updated = await tx.order.updateMany({
    where: { id: command.id, isTest: command.scope.isTest, status: command.from },
    data: {
      status: command.to,
      ...(hasConfirmedPayments ? { paymentStatus: 'UNPAID' } : {}),
      ...timestamp(command.timestampField, at),
    },
  });
  if (updated.count === 0) return { status: 'state_conflict' };

  if (hasConfirmedPayments) {
    await tx.payment.updateMany({
      where: { orderId: command.id, status: 'CONFIRMED' },
      data: { status: 'REFUNDED' },
    });
  }

  await tx.orderStatusHistory.create({
    data: {
      orderId: command.id,
      fromStatus: command.from,
      toStatus: command.to,
      reason: command.reason,
      changedById: command.changedById,
      createdAt: at,
    },
  });

  const order = await tx.order.findUniqueOrThrow({
    where: { id: command.id },
    select: transitionedSelect,
  });

  return { status: 'transitioned', order };
}

/**
 * The only place that writes `Order.status`. State, timestamp, refund and history
 * are written in one serializable transaction: a failure in any step rolls everything back.
 */
export async function transitionOrder(command: TransitionCommand): Promise<TransitionResult> {
  try {
    return await prisma.$transaction((tx) => applyTransition(tx, command), {
      isolationLevel: 'Serializable',
    });
  } catch (error) {
    if (isTransactionConflict(error)) return { status: 'state_conflict' };

    throw error;
  }
}

export async function updateOrderPaymentStateInTx(
  tx: Prisma.TransactionClient,
  orderId: string,
  paymentStatus: OrderPaymentStatus,
  paidAt: Date | null,
): Promise<void> {
  await tx.order.update({
    where: { id: orderId },
    data: {
      paymentStatus,
      ...(paidAt ? { paidAt } : {}),
    },
  });
}

const toCents = (value: number): number => Math.round(value * 100);

type AuditDiff = Record<string, { from: unknown; to: unknown }>;

export interface UpdateOrderCommand {
  orderId: string;
  input: UpdateOrderInput;
  editedById: string;
  scope: DataScope;
}

function resolvePaymentStatus(total: number, paidAmount: number): OrderPaymentStatus {
  const paidCents = toCents(paidAmount);
  if (paidCents <= 0) return 'UNPAID';
  if (paidCents >= toCents(total)) return 'PAID';

  return 'PARTIALLY_PAID';
}

function resolveDeliveryText(
  method: 'PICKUP' | 'DELIVERY',
  incoming: string | null | undefined,
  current: string | null,
): string | null {
  if (method === 'PICKUP') return null;

  return incoming !== undefined ? incoming : current;
}

type EditableOrder = Prisma.OrderGetPayload<{
  include: {
    items: { include: { product: { select: { name: true } } } };
    payments: {
      where: { status: 'CONFIRMED' };
      select: { id: true; amount: true; method: true };
      orderBy: { createdAt: 'desc' };
    };
  };
}>;

type ResolvedLogistics = {
  deliveryMethod: 'PICKUP' | 'DELIVERY';
  customerPhone: string | null;
  deliveryAddress: string | null;
  deliveryNotes: string | null;
  deliveryFee: number;
  scheduledFor: Date;
  eventId: string | null;
};

type NewOrderItemData = {
  productId: string;
  quantity: number;
  unitPrice: number;
  lineTotal: number;
};

function resolveLogistics(current: EditableOrder, input: UpdateOrderInput): ResolvedLogistics {
  const deliveryMethod = input.deliveryMethod ?? current.deliveryMethod;
  const customerPhone =
    input.customerPhone !== undefined ? input.customerPhone : current.customerPhone;
  const deliveryAddress = resolveDeliveryText(
    deliveryMethod,
    input.deliveryAddress,
    current.deliveryAddress,
  );
  const deliveryNotes = resolveDeliveryText(
    deliveryMethod,
    input.deliveryNotes,
    current.deliveryNotes,
  );
  const deliveryFee =
    deliveryMethod === 'PICKUP' ? 0 : (input.deliveryFee ?? Number(current.deliveryFee));
  const scheduledFor = input.scheduledFor ?? current.scheduledFor;
  const eventId = input.eventId !== undefined ? input.eventId : current.eventId;

  if (deliveryMethod === 'DELIVERY') {
    if (!customerPhone) {
      throw ordersErrors.invalidOrderEdit(
        'El teléfono del cliente es obligatorio para envíos a domicilio.',
      );
    }
    if (!deliveryAddress || deliveryAddress.length < MIN_DELIVERY_ADDRESS_LENGTH) {
      throw ordersErrors.invalidOrderEdit(
        `La dirección debe tener al menos ${MIN_DELIVERY_ADDRESS_LENGTH} caracteres.`,
      );
    }
  }

  return {
    deliveryMethod,
    customerPhone,
    deliveryAddress,
    deliveryNotes,
    deliveryFee,
    scheduledFor,
    eventId,
  };
}

async function resolveUpdatedItems(
  tx: Prisma.TransactionClient,
  inputItems: UpdateOrderInput['items'],
  currentSubtotal: number,
): Promise<{ itemsToCreate: NewOrderItemData[] | null; subtotal: number }> {
  if (!inputItems) {
    return { itemsToCreate: null, subtotal: currentSubtotal };
  }

  const productIds = [...new Set(inputItems.map((item) => item.productId))];
  const products = await tx.product.findMany({
    where: { id: { in: productIds }, isActive: true },
    select: { id: true, price: true },
  });

  const productMap = new Map(products.map((p) => [p.id, Number(p.price)]));
  if (productMap.size !== productIds.length) {
    throw ordersErrors.invalidOrderEdit('Uno o más productos no existen o están inactivos.');
  }

  const itemsToCreate = inputItems.map((item) => {
    const unitPrice = productMap.get(item.productId);
    if (unitPrice === undefined) {
      throw ordersErrors.invalidOrderEdit('Uno o más productos no existen o están inactivos.');
    }
    const lineTotal = Number((unitPrice * item.quantity).toFixed(2));
    return { productId: item.productId, quantity: item.quantity, unitPrice, lineTotal };
  });

  const subtotal = Number(itemsToCreate.reduce((sum, item) => sum + item.lineTotal, 0).toFixed(2));

  return { itemsToCreate, subtotal };
}

function buildOrderAuditDiff(
  current: EditableOrder,
  logistics: ResolvedLogistics,
  itemsToCreate: NewOrderItemData[] | null,
  nextTotal: number,
): AuditDiff {
  const changes: AuditDiff = {};

  if (logistics.customerPhone !== current.customerPhone) {
    changes.customerPhone = { from: current.customerPhone, to: logistics.customerPhone };
  }
  if (logistics.deliveryMethod !== current.deliveryMethod) {
    changes.deliveryMethod = { from: current.deliveryMethod, to: logistics.deliveryMethod };
  }
  if (logistics.deliveryAddress !== current.deliveryAddress) {
    changes.deliveryAddress = { from: current.deliveryAddress, to: logistics.deliveryAddress };
  }
  if (logistics.deliveryNotes !== current.deliveryNotes) {
    changes.deliveryNotes = { from: current.deliveryNotes, to: logistics.deliveryNotes };
  }
  if (toCents(logistics.deliveryFee) !== toCents(Number(current.deliveryFee))) {
    changes.deliveryFee = { from: Number(current.deliveryFee), to: logistics.deliveryFee };
  }
  if (logistics.scheduledFor.getTime() !== current.scheduledFor.getTime()) {
    changes.scheduledFor = {
      from: current.scheduledFor.toISOString(),
      to: logistics.scheduledFor.toISOString(),
    };
  }
  if (logistics.eventId !== current.eventId) {
    changes.eventId = { from: current.eventId, to: logistics.eventId };
  }
  if (itemsToCreate) {
    changes.items = {
      from: current.items.map((i) => ({
        productId: i.productId,
        name: i.product.name,
        quantity: i.quantity,
      })),
      to: itemsToCreate.map((i) => ({ productId: i.productId, quantity: i.quantity })),
    };
  }
  if (toCents(nextTotal) !== toCents(Number(current.total))) {
    changes.total = { from: Number(current.total), to: nextTotal };
  }

  return changes;
}

function resolveUpdatedPricing(
  current: { discount: unknown; discountReason: string | null },
  input: { discount?: number; discountReason?: string | null },
  subtotal: number,
  deliveryFee: number,
) {
  const currentDiscount = Number(current.discount);
  const nextDiscount = input.discount ?? currentDiscount;

  if (toCents(nextDiscount) > toCents(subtotal)) {
    throw ordersErrors.invalidOrderEdit('El descuento no puede superar el subtotal del pedido.');
  }

  let nextDiscountReason: string | null = null;
  if (nextDiscount > 0) {
    nextDiscountReason =
      input.discountReason !== undefined ? input.discountReason : current.discountReason;
  }

  const nextTotal = Number((subtotal - nextDiscount + deliveryFee).toFixed(2));

  if (toCents(nextTotal) <= 0) {
    throw ordersErrors.invalidOrderEdit('El total del pedido debe ser mayor a cero.');
  }

  return { currentDiscount, nextDiscount, nextDiscountReason, nextTotal };
}

async function applyPartialRefundInTx(
  tx: Prisma.TransactionClient,
  params: {
    orderId: string;
    confirmedPayments: EditableOrder['payments'];
    refundAmount: number;
    refundMethod: PaymentMethod;
    editedById: string;
  },
): Promise<void> {
  let remainingCents = toCents(params.refundAmount);
  const idsToDelete: string[] = [];
  let partialUpdate: { id: string; nextAmount: number } | null = null;

  for (const payment of params.confirmedPayments) {
    if (remainingCents <= 0) break;

    const paymentCents = toCents(Number(payment.amount));

    if (paymentCents <= remainingCents) {
      idsToDelete.push(payment.id);
      remainingCents -= paymentCents;
    } else {
      partialUpdate = {
        id: payment.id,
        nextAmount: Number(((paymentCents - remainingCents) / 100).toFixed(2)),
      };
      remainingCents = 0;
    }
  }

  if (idsToDelete.length > 0) {
    await tx.payment.deleteMany({ where: { id: { in: idsToDelete } } });
  }

  if (partialUpdate) {
    await tx.payment.update({
      where: { id: partialUpdate.id },
      data: { amount: partialUpdate.nextAmount },
    });
  }

  await tx.payment.create({
    data: {
      orderId: params.orderId,
      method: params.refundMethod,
      amount: params.refundAmount,
      status: 'REFUNDED',
      reference: 'Devolución por ajuste de pedido',
      confirmedAt: new Date(),
      confirmedById: params.editedById,
    },
  });
}

/** Updates logistics, customer, and/or items atomically without touching Order.status. */
export async function updateOrder({ orderId, input, editedById, scope }: UpdateOrderCommand) {
  try {
    return await prisma.$transaction(
      async (tx) => {
        const current = await tx.order.findFirst({
          where: { id: orderId, isTest: scope.isTest },
          include: {
            items: { include: { product: { select: { name: true } } } },
            payments: {
              where: { status: 'CONFIRMED' },
              select: { id: true, amount: true, method: true },
              orderBy: { createdAt: 'desc' },
            },
          },
        });

        if (!current) throw ordersErrors.orderNotFound();
        if (current.status === 'CANCELLED') throw ordersErrors.orderNotEditable();

        const logistics = resolveLogistics(current, input);

        if (
          logistics.customerPhone &&
          (input.customerPhone !== undefined || input.customerName !== undefined)
        ) {
          await findOrCreateCustomerInTransaction(
            tx,
            logistics.customerPhone,
            input.customerName ?? undefined,
            scope,
          );
        }

        const { itemsToCreate, subtotal } = await resolveUpdatedItems(
          tx,
          input.items,
          Number(current.subtotal),
        );

        const { currentDiscount, nextDiscount, nextDiscountReason, nextTotal } =
          resolveUpdatedPricing(current, input, subtotal, logistics.deliveryFee);

        const paidAmount = current.payments.reduce((sum, p) => sum + Number(p.amount), 0);
        const refundCents = toCents(paidAmount) - toCents(nextTotal);
        let effectivePaidAmount = paidAmount;
        let refundRecord: { amount: number; method: string } | null = null;

        if (refundCents > 0) {
          if (!input.refundConfirmed || !input.refundMethod) {
            throw ordersErrors.totalBelowPaidAmount();
          }

          const refundAmount = Number((refundCents / 100).toFixed(2));
          await applyPartialRefundInTx(tx, {
            orderId: current.id,
            confirmedPayments: current.payments,
            refundAmount,
            refundMethod: input.refundMethod,
            editedById,
          });
          effectivePaidAmount = nextTotal;
          refundRecord = { amount: refundAmount, method: input.refundMethod };
        }

        const nextPaymentStatus = resolvePaymentStatus(nextTotal, effectivePaidAmount);
        const nextPaidAt = nextPaymentStatus === 'PAID' ? (current.paidAt ?? new Date()) : null;
        const changes = buildOrderAuditDiff(current, logistics, itemsToCreate, nextTotal);

        if (toCents(nextDiscount) !== toCents(currentDiscount)) {
          changes.discount = { from: currentDiscount, to: nextDiscount };
        }
        if (nextDiscountReason !== current.discountReason) {
          changes.discountReason = { from: current.discountReason, to: nextDiscountReason };
        }
        if (refundRecord) {
          changes.refund = { from: null, to: refundRecord };
        }

        const updated = await tx.order.update({
          where: { id: current.id },
          data: {
            ...logistics,
            subtotal,
            discount: nextDiscount,
            discountReason: nextDiscountReason,
            total: nextTotal,
            paymentStatus: nextPaymentStatus,
            paidAt: nextPaidAt,
            ...(itemsToCreate ? { items: { deleteMany: {}, create: itemsToCreate } } : {}),
          },
          include: {
            items: { include: { product: { select: { name: true } } } },
          },
        });

        if (Object.keys(changes).length > 0) {
          const action: OrderAuditAction =
            itemsToCreate || changes.deliveryFee || changes.discount
              ? 'ITEMS_UPDATED'
              : 'DETAILS_UPDATED';

          await tx.orderAuditLog.create({
            data: {
              orderId: current.id,
              action,
              reason: input.reason ?? null,
              changes: changes as Prisma.InputJsonValue,
              changedById: editedById,
            },
          });
        }

        return updated;
      },
      { isolationLevel: 'Serializable' },
    );
  } catch (error) {
    if (isTransactionConflict(error)) throw ordersErrors.stateConflict();
    if (isForeignKeyViolation(error)) {
      throw ordersErrors.invalidOrderEdit('El evento seleccionado no existe.');
    }

    throw error;
  }
}

/**
 * Records that the customer was told their READY order is ready / on its way. Only succeeds once
 * and only while the order is READY, so two simultaneous taps send a single message.
 */
export async function claimReadyNotice(orderId: string, scope: DataScope): Promise<Date | null> {
  const now = new Date();
  const { count } = await prisma.order.updateMany({
    where: { id: orderId, isTest: scope.isTest, status: 'READY', readyNotifiedAt: null },
    data: { readyNotifiedAt: now },
  });
  return count === 1 ? now : null;
}

/** Undoes claimReadyNotice when the message could not be sent. */
export async function releaseReadyNotice(orderId: string, scope: DataScope): Promise<void> {
  await prisma.order.updateMany({
    where: { id: orderId, isTest: scope.isTest },
    data: { readyNotifiedAt: null },
  });
}
