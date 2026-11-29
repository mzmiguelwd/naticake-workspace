import type { DataScope } from '../../shared/context/index.js';
import { prisma } from '../../shared/db/prisma.js';
import { KDS_ACTIVE_STATUSES } from './kds.constants.js';
import type { KdsQueueItem } from './kds.types.js';

const KDS_ORDER_SELECT = {
  id: true,
  orderNumber: true,
  isTest: true,
  status: true,
  deliveryMethod: true,
  deliveryNotes: true,
  scheduledFor: true,
  preparationStartedAt: true,
  customer: {
    select: { name: true },
  },
  event: {
    select: { name: true },
  },
  items: {
    select: {
      id: true,
      productId: true,
      quantity: true,
      product: {
        select: {
          name: true,
          prepTimeMinutes: true,
        },
      },
    },
    orderBy: { id: 'asc' as const },
  },
} as const;

type RawKdsOrder = {
  id: string;
  orderNumber: number;
  isTest: boolean;
  status: KdsQueueItem['status'];
  deliveryMethod: KdsQueueItem['deliveryMethod'];
  deliveryNotes: string | null;
  scheduledFor: Date;
  preparationStartedAt: Date | null;
  customer: { name: string | null } | null;
  event: { name: string } | null;
  items: Array<{
    id: string;
    productId: string;
    quantity: number;
    product: { name: string; prepTimeMinutes: number };
  }>;
};

function toKdsQueueItem(order: RawKdsOrder): KdsQueueItem {
  const maxPrepTimeMinutes = order.items.reduce(
    (max, item) => Math.max(max, item.product.prepTimeMinutes),
    0,
  );

  return {
    id: order.id,
    orderNumber: order.orderNumber,
    isTest: order.isTest,
    status: order.status,
    deliveryMethod: order.deliveryMethod,
    scheduledFor: order.scheduledFor.toISOString(),
    preparationStartedAt: order.preparationStartedAt?.toISOString() ?? null,
    maxPrepTimeMinutes,
    customerName: order.customer?.name ?? null,
    deliveryNotes: order.deliveryNotes,
    eventName: order.event?.name ?? null,
    items: order.items.map((item) => ({
      id: item.id,
      productId: item.productId,
      name: item.product.name,
      quantity: item.quantity,
    })),
  };
}

export class KdsRepository {
  async findActiveQueue(scope: DataScope): Promise<KdsQueueItem[]> {
    const orders = await prisma.order.findMany({
      where: {
        isTest: scope.isTest,
        status: { in: [...KDS_ACTIVE_STATUSES] },
      },
      select: KDS_ORDER_SELECT,
      orderBy: [{ scheduledFor: 'asc' }, { createdAt: 'asc' }],
    });

    return orders.map(toKdsQueueItem);
  }

  async findQueueItemById(orderId: string, scope: DataScope): Promise<KdsQueueItem | null> {
    const order = await prisma.order.findFirst({
      where: { id: orderId, isTest: scope.isTest },
      select: KDS_ORDER_SELECT,
    });

    return order ? toKdsQueueItem(order) : null;
  }
}

export const kdsRepository = new KdsRepository();
