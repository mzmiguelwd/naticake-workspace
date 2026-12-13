import { getWhatsAppMenu } from '../../catalog/index.js';
import { orderCreationService } from '../../orders/index.js';
import { settingsService } from '../../settings/index.js';
import { botRepository } from '../conversation/conversation.repository.js';
import type { ToolDependencies } from './tools.types.js';

/** Real implementations of what the bot tools need. */
export const baseToolDependencies: Omit<ToolDependencies, 'afterOrderCreated'> = {
  async getMenu() {
    // Products sold only at the store never reach the bot, so it cannot offer or sell them.
    const products = await getWhatsAppMenu();
    return products.map((product) => ({
      id: product.id,
      name: product.name,
      description: product.description,
      price: product.price,
      prepTimeMinutes: product.prepTimeMinutes,
      category: product.category.name,
    }));
  },

  getSchedule: () => settingsService.getSchedule(),

  async createOrder(input, session) {
    // Same service and rules as the POS; only the source and the actor differ (RF-HU23-2).
    const order = await orderCreationService.create(
      {
        customerPhone: session.customerPhone,
        customerName: session.customerName ?? undefined,
        items: input.items,
        deliveryMethod: input.delivery.method,
        deliveryAddress: input.delivery.address ?? undefined,
        deliveryNotes: input.delivery.notes ?? undefined,
        // Delivery is paid to the driver on arrival (third-party apps), never charged here.
        deliveryFee: input.delivery.method === 'DELIVERY' ? 0 : undefined,
        scheduledFor: input.scheduledFor.toISOString(),
      },
      { createdById: null, source: 'WHATSAPP', chatSessionId: session.id },
      { isTest: session.isTest },
    );

    return {
      id: order.id,
      orderNumber: order.orderNumber,
      total: order.total,
      scheduledFor: order.scheduledFor,
      deliveryMethod: order.deliveryMethod,
      deliveryAddress: order.deliveryAddress,
      items: order.items.map((item) => ({
        name: item.name,
        quantity: item.quantity,
        lineTotal: item.lineTotal,
      })),
    };
  },

  findCustomerOrder: (phone, isTest, orderNumber) =>
    botRepository.findCustomerOrder(phone, isTest, orderNumber),

  requestHuman: (sessionId) => botRepository.setHandoff(sessionId),
};
