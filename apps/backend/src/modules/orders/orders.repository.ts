import { Prisma } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import type { OrderDetailRecord, OrdersRepository } from './orders.types.js';

export function createOrdersRepository(): OrdersRepository {
  return {
    async listOrders(input) {
      const where: Prisma.OrderWhereInput = {
        isTest: input.isTest,
        ...(input.statuses ? { status: { in: input.statuses } } : {}),
        ...(input.deliveryMethod ? { deliveryMethod: input.deliveryMethod } : {}),
        ...(input.scheduledFrom || input.scheduledTo
          ? {
              scheduledFor: {
                ...(input.scheduledFrom ? { gte: input.scheduledFrom } : {}),
                ...(input.scheduledTo ? { lte: input.scheduledTo } : {}),
              },
            }
          : {}),
      };

      if (input.search) {
        const digits = input.search.replace(/\D/g, '');
        const searchConditions: Prisma.OrderWhereInput[] = [
          { customerPhone: { contains: digits } },
        ];
        const orderNumber = Number(digits);
        if (Number.isSafeInteger(orderNumber)) searchConditions.push({ orderNumber });
        where.OR = searchConditions;
      }

      const [items, total] = await Promise.all([
        prisma.order.findMany({
          where,
          select: {
            id: true,
            orderNumber: true,
            status: true,
            deliveryMethod: true,
            scheduledFor: true,
            createdAt: true,
            readyAt: true,
            readyNotifiedAt: true,
            subtotal: true,
            total: true,
            deliveryFee: true,
            customer: { select: { phone: true, name: true } },
          },
          orderBy: [{ scheduledFor: 'asc' }, { id: 'asc' }],
          skip: input.skip,
          take: input.take,
        }),
        prisma.order.count({ where }),
      ]);

      return { items, total };
    },
    async findOrderById(id, isTest, includeFinancials) {
      const order = await prisma.order.findFirst({
        where: { id, isTest },
        select: {
          id: true,
          orderNumber: true,
          status: true,
          deliveryMethod: true,
          scheduledFor: true,
          createdAt: true,
          readyAt: true,
          readyNotifiedAt: true,
          deliveryAddress: true,
          deliveryNotes: true,
          subtotal: true,
          total: true,
          deliveryFee: true,
          customer: { select: { phone: true, name: true } },
          items: {
            select: {
              id: true,
              productId: true,
              quantity: true,
              unitPrice: true,
              lineTotal: true,
              product: { select: { name: true } },
            },
          },
          statusHistory: {
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
            select: {
              id: true,
              fromStatus: true,
              toStatus: true,
              reason: true,
              createdAt: true,
              changedBy: { select: { id: true, name: true } },
            },
          },
          payments: {
            orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
            select: {
              id: true,
              method: true,
              status: true,
              amount: true,
              reference: true,
              createdAt: true,
              confirmedAt: true,
              confirmedBy: { select: { id: true, name: true } },
            },
          },
        },
      });

      if (!order) return null;

      const detail: OrderDetailRecord = {
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        deliveryMethod: order.deliveryMethod,
        scheduledFor: order.scheduledFor,
        createdAt: order.createdAt,
        readyAt: order.readyAt,
        readyNotifiedAt: order.readyNotifiedAt,
        deliveryAddress: order.deliveryAddress,
        deliveryNotes: order.deliveryNotes,
        customer: order.customer,
        items: order.items.map((item) => ({
          id: item.id,
          productId: item.productId,
          productName: item.product.name,
          quantity: item.quantity,
          ...(includeFinancials
            ? { unitPrice: Number(item.unitPrice), lineTotal: Number(item.lineTotal) }
            : {}),
        })),
        statusHistory: order.statusHistory,
      };

      if (includeFinancials) {
        detail.subtotal = Number(order.subtotal);
        detail.total = Number(order.total);
        detail.deliveryFee = Number(order.deliveryFee);
        detail.payments = order.payments.map((payment) => ({
          id: payment.id,
          method: payment.method,
          status: payment.status,
          amount: Number(payment.amount),
          reference: payment.reference,
          createdAt: payment.createdAt,
          confirmedAt: payment.confirmedAt,
          confirmedBy: payment.confirmedBy,
        }));
      }

      return detail;
    },
  };
}
