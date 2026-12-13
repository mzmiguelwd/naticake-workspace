import { beforeEach, describe, expect, it, vi } from 'vitest';

import { createOrderCreationService } from '../order-creation.service.js';
import type {
  CreatedOrder,
  OrderableProduct,
  OrderCreationRepository,
} from '../order-creation.types.js';

const PRODUCT_A = '11111111-1111-4111-8111-111111111111';
const PRODUCT_B = '22222222-2222-4222-8222-222222222222';
const EVENT_ID = '33333333-3333-4333-8333-333333333333';

const futureIso = (hoursFromNow = 2) =>
  new Date(Date.now() + hoursFromNow * 60 * 60 * 1000).toISOString();

const productA: OrderableProduct = {
  id: PRODUCT_A,
  name: 'Torta de zanahoria',
  price: 50000,
  prepTimeMinutes: 40,
  isActive: true,
  availableOnWhatsApp: true,
};

const productB: OrderableProduct = {
  id: PRODUCT_B,
  name: 'Cheesecake',
  price: 30000,
  prepTimeMinutes: 20,
  isActive: true,
  availableOnWhatsApp: true,
};

const sampleCreatedOrder: CreatedOrder = {
  id: '44444444-4444-4444-8444-444444444444',
  orderNumber: 1,
  eventId: null,
  customerPhone: null,
  customerName: null,
  combos: [],
  status: 'PENDING',
  paymentStatus: 'UNPAID',
  isTest: false,
  isBulkEntry: false,
  source: 'POS',
  deliveryMethod: 'PICKUP',
  deliveryAddress: null,
  deliveryNotes: null,
  deliveryFee: 0,
  scheduledFor: new Date(),
  subtotal: 100000,
  total: 100000,
  createdAt: new Date(),
  items: [],
};

function createRepository(): OrderCreationRepository {
  return {
    findCombosByIds: vi.fn().mockResolvedValue([]),
    findProductsByIds: vi.fn().mockResolvedValue([productA, productB]),
    findEventById: vi.fn().mockResolvedValue({ id: EVENT_ID, status: 'ACTIVE' }),
    createOrder: vi.fn().mockResolvedValue(sampleCreatedOrder),
  };
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe('orderCreationService.create', () => {
  it('merges duplicate product items and computes subtotal and total in cents', async () => {
    const repository = createRepository();
    const service = createOrderCreationService(repository);

    await service.create(
      {
        items: [
          { productId: PRODUCT_A, quantity: 1 },
          { productId: PRODUCT_A, quantity: 2 },
        ],
        deliveryMethod: 'DELIVERY',
        customerPhone: '573001234567',
        deliveryAddress: 'Calle 5 # 10-20, Cali',
        deliveryFee: 8500,
        scheduledFor: futureIso(2),
      },
      { createdById: 'user-1', source: 'POS' },
      { isTest: false },
    );

    expect(repository.createOrder).toHaveBeenCalledWith(
      expect.objectContaining({
        subtotal: 150000,
        deliveryFee: 8500,
        total: 158500,
        items: [
          {
            productId: PRODUCT_A,
            quantity: 3,
            unitPrice: 50000,
            lineTotal: 150000,
          },
        ],
      }),
    );
  });

  it('rejects when an event does not exist or is closed', async () => {
    const repository = createRepository();
    vi.mocked(repository.findEventById).mockResolvedValue({ id: EVENT_ID, status: 'CLOSED' });
    const service = createOrderCreationService(repository);

    await expect(
      service.create(
        {
          eventId: EVENT_ID,
          items: [{ productId: PRODUCT_A, quantity: 1 }],
          deliveryMethod: 'PICKUP',
          scheduledFor: futureIso(2),
        },
        { createdById: 'user-1', source: 'POS' },
        { isTest: false },
      ),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_ORDER' });

    expect(repository.createOrder).not.toHaveBeenCalled();
  });

  it('rejects when a product is inactive or missing', async () => {
    const repository = createRepository();
    vi.mocked(repository.findProductsByIds).mockResolvedValue([{ ...productA, isActive: false }]);
    const service = createOrderCreationService(repository);

    await expect(
      service.create(
        {
          items: [{ productId: PRODUCT_A, quantity: 1 }],
          deliveryMethod: 'PICKUP',
          scheduledFor: futureIso(2),
        },
        { createdById: 'user-1', source: 'POS' },
        { isTest: false },
      ),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_ORDER' });
  });

  it('rejects initialPayments whose sum exceeds the order total', async () => {
    const repository = createRepository();
    const service = createOrderCreationService(repository);

    await expect(
      service.create(
        {
          items: [{ productId: PRODUCT_A, quantity: 1 }],
          deliveryMethod: 'PICKUP',
          scheduledFor: futureIso(2),
          initialPayments: [
            { method: 'CASH', amount: 30000 },
            { method: 'CARD', amount: 25000 },
          ],
        },
        { createdById: 'user-1', source: 'POS' },
        { isTest: false },
      ),
    ).rejects.toMatchObject({ status: 422, code: 'PAYMENT_EXCEEDS_BALANCE' });

    expect(repository.createOrder).not.toHaveBeenCalled();
  });

  it('keeps products sold only at the store out of WhatsApp orders, not out of the POS', async () => {
    const repository = createRepository();
    vi.mocked(repository.findProductsByIds).mockResolvedValue([
      { ...productA, availableOnWhatsApp: false },
    ]);
    const service = createOrderCreationService(repository);
    const input = {
      items: [{ productId: PRODUCT_A, quantity: 1 }],
      deliveryMethod: 'PICKUP' as const,
      scheduledFor: futureIso(2),
    };

    await expect(
      service.create(input, { createdById: null, source: 'WHATSAPP' }, { isTest: false }),
    ).rejects.toMatchObject({
      status: 422,
      code: 'INVALID_ORDER',
      message: 'Uno o más productos solo se venden en el local.',
      details: { field: 'items' },
    });
    expect(repository.createOrder).not.toHaveBeenCalled();

    await service.create(input, { createdById: 'user-1', source: 'POS' }, { isTest: false });
    expect(repository.createOrder).toHaveBeenCalledOnce();
  });

  it('enforces minimum preparation time for non-POS sources', async () => {
    const repository = createRepository();
    const service = createOrderCreationService(repository);

    await expect(
      service.create(
        {
          items: [{ productId: PRODUCT_A, quantity: 1 }],
          deliveryMethod: 'PICKUP',
          scheduledFor: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
        },
        { createdById: null, source: 'WHATSAPP' },
        { isTest: false },
      ),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_ORDER' });
  });

  it('rejects orders scheduled more than 30 days in advance', async () => {
    const repository = createRepository();
    const service = createOrderCreationService(repository);

    await expect(
      service.create(
        {
          items: [{ productId: PRODUCT_A, quantity: 1 }],
          deliveryMethod: 'PICKUP',
          scheduledFor: futureIso(31 * 24),
        },
        { createdById: 'user-1', source: 'POS' },
        { isTest: false },
      ),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_ORDER' });
  });
});
