import type { OrderPaymentStatus, Prisma } from '../../../generated/prisma/client.js';
import { prisma } from '../../../shared/db/prisma.js';
import { isTransactionConflict, isUniqueViolation } from '../../../shared/db/prisma-errors.js';
import { toCents } from '../../../shared/money/index.js';
import { findOrCreateCustomerInTransaction } from '../../customers/index.js';
import { ordersErrors } from '../orders.errors.js';
import type {
  CreatedOrder,
  NewOrder,
  OrderableCombo,
  OrderableProduct,
  OrderCreationRepository,
} from './order-creation.types.js';

const MAX_CREATION_RETRIES = 2;

type OrderWithItems = Prisma.OrderGetPayload<{
  include: {
    items: {
      include: {
        product: {
          select: { name: true };
        };
      };
    };
    combos: true;
  };
}>;

function resolveInitialPaymentStatus(order: NewOrder): OrderPaymentStatus {
  const totalPaidCents =
    order.initialPayments?.reduce((sum, payment) => sum + toCents(payment.amount), 0) ?? 0;

  if (totalPaidCents <= 0) return 'UNPAID';
  if (totalPaidCents >= toCents(order.total)) return 'PAID';

  return 'PARTIALLY_PAID';
}

async function executeCreateOrder(
  order: NewOrder,
  initialPaymentStatus: OrderPaymentStatus,
): Promise<CreatedOrder> {
  return prisma.$transaction(
    async (tx) => {
      const effectiveAt = order.recordedAt ?? new Date();
      const customer = order.customerPhone
        ? await findOrCreateCustomerInTransaction(
            tx,
            order.customerPhone,
            order.customerName,
            order.scope,
          )
        : null;
      const initialStatus = order.initialStatus;

      const created = (await tx.order.create({
        data: {
          ...(customer ? { customer: { connect: { phone: customer.phone } } } : {}),
          ...(order.createdById ? { createdBy: { connect: { id: order.createdById } } } : {}),
          ...(order.eventId ? { event: { connect: { id: order.eventId } } } : {}),
          ...(order.chatSessionId ? { chatSession: { connect: { id: order.chatSessionId } } } : {}),
          source: order.source,
          isTest: customer ? customer.isTest : order.scope.isTest,
          isBulkEntry: order.isBulkEntry ?? false,
          status: initialStatus,
          createdAt: effectiveAt,
          deliveredAt: initialStatus === 'DELIVERED' ? effectiveAt : undefined,
          paymentStatus: initialPaymentStatus,
          paidAt: initialPaymentStatus === 'PAID' ? effectiveAt : undefined,
          deliveryMethod: order.deliveryMethod,
          deliveryAddress: order.deliveryAddress,
          deliveryNotes: order.deliveryNotes,
          deliveryFee: order.deliveryFee,
          scheduledFor: order.scheduledFor,
          subtotal: order.subtotal,
          discount: order.discount,
          discountReason: order.discountReason,
          total: order.total,
          items: {
            create: order.items,
          },
          ...(order.combos.length > 0
            ? {
                combos: {
                  create: order.combos,
                },
              }
            : {}),
          statusHistory: {
            create: {
              fromStatus: null,
              toStatus: initialStatus,
              changedById: order.createdById,
            },
          },
          ...(order.discounts.length > 0
            ? {
                discounts: {
                  create: order.discounts,
                },
              }
            : {}),
          ...(order.initialPayments && order.initialPayments.length > 0
            ? {
                payments: {
                  create: order.initialPayments.map(
                    (payment) =>
                      ({
                        method: payment.method,
                        amount: payment.amount,
                        status: 'CONFIRMED',
                        confirmedById: order.createdById,
                        confirmedAt: effectiveAt,
                      }) as Prisma.PaymentUncheckedCreateWithoutOrderInput,
                  ),
                },
              }
            : {}),
        },
        include: {
          items: {
            include: {
              product: {
                select: { name: true },
              },
            },
          },
          combos: true,
        },
      })) as OrderWithItems;

      return {
        id: created.id,
        orderNumber: created.orderNumber,
        eventId: created.eventId,
        customerPhone: created.customerPhone,
        customerName: customer?.name ?? null,
        status: created.status,
        paymentStatus: created.paymentStatus,
        isTest: created.isTest,
        isBulkEntry: created.isBulkEntry,
        source: created.source,
        deliveryMethod: created.deliveryMethod,
        deliveryAddress: created.deliveryAddress,
        deliveryNotes: created.deliveryNotes,
        deliveryFee: Number(created.deliveryFee),
        scheduledFor: created.scheduledFor,
        subtotal: Number(created.subtotal),
        discount: Number(created.discount),
        discountReason: created.discountReason,
        total: Number(created.total),
        createdAt: created.createdAt,
        items: created.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          name: item.product.name,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          lineTotal: Number(item.lineTotal),
        })),
        combos: created.combos.map((combo) => ({
          id: combo.id,
          comboId: combo.comboId,
          comboName: combo.comboName,
          quantity: combo.quantity,
          unitDiscount: Number(combo.unitDiscount),
          totalDiscount: Number(combo.totalDiscount),
        })),
      };
    },
    { isolationLevel: 'ReadCommitted' },
  );
}

async function createOrderWithRetry(
  order: NewOrder,
  initialPaymentStatus: OrderPaymentStatus,
  attempt = 0,
): Promise<CreatedOrder> {
  try {
    return await executeCreateOrder(order, initialPaymentStatus);
  } catch (error) {
    const retryable = isUniqueViolation(error) || isTransactionConflict(error);
    if (!retryable) throw error;
    if (attempt >= MAX_CREATION_RETRIES) throw ordersErrors.creationConflict();

    return createOrderWithRetry(order, initialPaymentStatus, attempt + 1);
  }
}

export const orderCreationRepository: OrderCreationRepository = {
  async findProductsByIds(ids: string[]): Promise<OrderableProduct[]> {
    const products = await prisma.product.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        name: true,
        price: true,
        prepTimeMinutes: true,
        isActive: true,
        availableOnWhatsApp: true,
      },
    });

    return products.map((product) => ({
      ...product,
      price: Number(product.price),
    }));
  },

  async findCombosByIds(ids: string[]): Promise<OrderableCombo[]> {
    const combos = await prisma.combo.findMany({
      where: { id: { in: ids } },
      select: {
        id: true,
        name: true,
        discountAmount: true,
        isActive: true,
      },
    });

    return combos.map((combo) => ({
      ...combo,
      discountAmount: Number(combo.discountAmount),
    }));
  },

  async findEventById(id: string) {
    return prisma.event.findUnique({
      where: { id },
      select: { id: true, status: true },
    });
  },

  async createOrder(order: NewOrder): Promise<CreatedOrder> {
    const initialPaymentStatus = resolveInitialPaymentStatus(order);

    return createOrderWithRetry(order, initialPaymentStatus);
  },
};
