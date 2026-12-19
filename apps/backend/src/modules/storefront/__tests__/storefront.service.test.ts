import { describe, expect, it } from 'vitest';

import type { BusinessSchedule } from '../../../shared/time/business-calendar.js';
import type { ProductDto } from '../../catalog/index.js';
import {
  createStorefrontService,
  describeHours,
  describePage,
  groupByCategory,
} from '../storefront.service.js';

// Monday to Saturday 12:00-18:00, Sunday closed.
const SCHEDULE: BusinessSchedule = {
  weekly: [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
    weekday,
    isOpen: weekday !== 0,
    opensAtMinute: 720,
    closesAtMinute: 1080,
  })),
  exceptions: [],
};

// 2026-12-14 is a Monday. Bogota is UTC-5.
const MONDAY_10AM = new Date('2026-12-14T15:00:00.000Z');
const MONDAY_3PM = new Date('2026-12-14T20:00:00.000Z');
const SATURDAY_7PM = new Date('2026-12-20T00:00:00.000Z'); // Sat 2026-12-19 19:00 local

function product(overrides: Partial<ProductDto>): ProductDto {
  return {
    id: 'p',
    name: 'Galleta',
    description: null,
    price: 11000,
    imageUrl: null,
    prepTimeMinutes: 40,
    isActive: true,
    availableOnWhatsApp: true,
    categoryId: 1,
    category: { id: 1, name: 'Galletas', sortOrder: 0 },
    createdAt: new Date(),
    updatedAt: new Date(),
    ...overrides,
  } as ProductDto;
}

describe('groupByCategory', () => {
  it('keeps the catalog order and exposes only public fields', () => {
    const categories = groupByCategory([
      product({ id: 'kinder', name: 'Kinder' }),
      product({
        id: 'granizado',
        name: 'Granizado',
        categoryId: 2,
        category: { id: 2, name: 'Bebidas', sortOrder: 1 } as ProductDto['category'],
        availableOnWhatsApp: false,
      }),
      product({ id: 'smore', name: 'Smore' }),
    ]);

    expect(categories.map((category) => category.name)).toEqual(['Galletas', 'Bebidas']);
    expect(categories[0]?.products.map((item) => item.id)).toEqual(['kinder', 'smore']);
    expect(categories[1]?.products[0]).toEqual({
      id: 'granizado',
      name: 'Granizado',
      description: null,
      price: 11000,
      imageUrl: null,
      availableOnWhatsApp: false,
    });
  });
});

describe('describeHours', () => {
  it('says it is open during opening hours, with no next opening', () => {
    const hours = describeHours(SCHEDULE, MONDAY_3PM);

    expect(hours.isOpenNow).toBe(true);
    expect(hours.today).toMatchObject({ date: '2026-12-14', opensAt: '12:00', closesAt: '18:00' });
    expect(hours.week).toHaveLength(7);
    expect(hours.nextOpening).toBeNull();
  });

  it('points to later today before opening', () => {
    const hours = describeHours(SCHEDULE, MONDAY_10AM);

    expect(hours.isOpenNow).toBe(false);
    expect(hours.nextOpening).toEqual({ date: '2026-12-14', opensAt: '12:00' });
  });

  it('skips a closed Sunday after closing on Saturday', () => {
    const hours = describeHours(SCHEDULE, SATURDAY_7PM);

    expect(hours.isOpenNow).toBe(false);
    expect(hours.week[1]).toMatchObject({ date: '2026-12-20', isOpen: false, opensAt: null });
    expect(hours.nextOpening).toEqual({ date: '2026-12-21', opensAt: '12:00' });
  });

  it('applies a special day written by the Admin', () => {
    const hours = describeHours(
      {
        ...SCHEDULE,
        exceptions: [
          {
            date: '2026-12-14',
            isOpen: false,
            opensAtMinute: null,
            closesAtMinute: null,
            note: 'Inventario',
          },
        ],
      },
      MONDAY_10AM,
    );

    expect(hours.today).toMatchObject({ isOpen: false, note: 'Inventario' });
    expect(hours.nextOpening).toEqual({ date: '2026-12-15', opensAt: '12:00' });
  });
});

const PAGE_SETTINGS = {
  fortuneNotes: ['Se vale pedir dos.'],
  heroTitle: 'Caigamos en la tentación',
  heroTagline: 'Galletas artesanales en Cali.',
  heroMainImageUrl: '/uploads/storefront/main.jpg',
  heroLeftImageUrl: null,
  heroRightImageUrl: null,
  storePlace: 'Centro Comercial Jardín Plaza',
  storePlaceDetail: 'Plazoleta de H&M',
  storeCity: 'Cali, Valle del Cauca',
  instagramHandle: 'naticake___',
  tiktokHandle: null,
};

describe('describePage', () => {
  it('builds the hero, the map link and hides a blank social account', () => {
    const page = describePage(PAGE_SETTINGS);

    expect(page.heroImages).toEqual({
      main: '/uploads/storefront/main.jpg',
      left: null,
      right: null,
    });
    expect(page.store.mapsUrl).toBe(
      'https://www.google.com/maps/search/?api=1&query=Centro%20Comercial%20Jard%C3%ADn%20Plaza%20Cali%2C%20Valle%20del%20Cauca',
    );
    expect(page.instagram).toEqual({
      handle: '@naticake___',
      url: 'https://www.instagram.com/naticake___/',
    });
    expect(page.tiktok).toBeNull();
  });
});

describe('storefront service', () => {
  it('answers the menu, the combos without internal fields and the hours', async () => {
    const service = createStorefrontService({
      getMenu: async () => [product({ id: 'kinder', name: 'Kinder' })],
      getActiveCombos: async () => [
        {
          id: 'c1',
          name: 'Galleta + granizado',
          description: 'Ahorra en tu antojo',
          discountAmount: 2000,
          isActive: true,
          createdAt: '2026-12-01T00:00:00.000Z',
          updatedAt: '2026-12-01T00:00:00.000Z',
        },
      ],
      getSchedule: async () => SCHEDULE,
      getPageSettings: async () => PAGE_SETTINGS,
      now: () => MONDAY_3PM,
    });

    const view = await service.getView();

    expect(view.categories).toHaveLength(1);
    expect(view.fortuneNotes).toEqual(['Se vale pedir dos.']);
    expect(view.page.heroTitle).toBe('Caigamos en la tentación');
    expect(view.combos).toEqual([
      {
        id: 'c1',
        name: 'Galleta + granizado',
        description: 'Ahorra en tu antojo',
        discountAmount: 2000,
      },
    ]);
    expect(view.hours.isOpenNow).toBe(true);
  });
});
