import type { Prisma } from '../../generated/prisma/client.js';
import { findOrCreateCustomerInTransaction } from '../customers/customers.service.js';
import { isTransactionConflict, isUniqueViolation } from '../../shared/db/prisma-errors.js';
import { prisma } from '../../shared/db/prisma.js';
import type {
  CreatedOrder,
  NewOrder,
  OrderCreationRepository,
  OrderableProduct,
} from './order-creation.types.js';
import { ordersErrors } from './orders.errors.js';

const MAX_CREATION_RETRIES = 2;

const createdOrderInclude = {
  items: {
    include: {
      product: {
        select: { name: true },
      },
    },
  },
} satisfies Prisma.OrderInclude;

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
      },
    });

    return products.map((product) => ({
      ...product,
      price: Number(product.price),
    }));
  },

  async createOrder(order: NewOrder): Promise<CreatedOrder> {
    for (let attempt = 0; attempt <= MAX_CREATION_RETRIES; attempt += 1) {
      try {
        return await prisma.$transaction(
          async (tx) => {
            const customer = await findOrCreateCustomerInTransaction(
              tx,
              order.customerPhone,
              order.customerName,
              order.scope,
            );

            const created = await tx.order.create({
              data: {
                customerPhone: customer.phone,
                createdById: order.createdById,
                source: order.source,
                isTest: customer.isTest,
                status: 'PENDING_PAYMENT',
                deliveryMethod: order.deliveryMethod,
                deliveryAddress: order.deliveryAddress,
                deliveryNotes: order.deliveryNotes,
                deliveryFee: order.deliveryFee,
                scheduledFor: order.scheduledFor,
                subtotal: order.subtotal,
                total: order.total,
                items: {
                  create: order.items,
                },
                statusHistory: {
                  create: {
                    fromStatus: null,
                    toStatus: 'PENDING_PAYMENT',
                    changedById: order.createdById,
                  },
                },
              },
              include: createdOrderInclude,
            });

            if (created.status !== 'PENDING_PAYMENT') {
              throw new Error('El pedido no fue creado con el estado inicial esperado.');
            }

            return {
              id: created.id,
              orderNumber: created.orderNumber,
              customerPhone: created.customerPhone,
              customerName: customer.name,
              status: created.status,
              isTest: created.isTest,
              source: created.source,
              deliveryMethod: created.deliveryMethod,
              deliveryAddress: created.deliveryAddress,
              deliveryNotes: created.deliveryNotes,
              deliveryFee: Number(created.deliveryFee),
              scheduledFor: created.scheduledFor,
              subtotal: Number(created.subtotal),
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
            };
          },
          {
            isolationLevel: 'ReadCommitted',
          },
        );
      } catch (error) {
        const retryable = isUniqueViolation(error) || isTransactionConflict(error);

        if (!retryable) throw error;

        if (attempt === MAX_CREATION_RETRIES) {
          throw ordersErrors.creationConflict();
        }
      }
    }

    throw ordersErrors.creationConflict();
  },
};
