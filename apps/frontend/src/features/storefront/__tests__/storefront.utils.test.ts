import { describe, expect, it } from 'vitest';

import type { StorefrontDay, StorefrontHours } from '../storefront.types';
import {
  pickCategoryHighlight,
  describeStatus,
  formatDayHours,
  formatTime,
  pickFeatured,
  whatsappOrderUrl,
} from '../storefront.utils';

const day = (date: string, weekday: number, isOpen = true): StorefrontDay => ({
  date,
  weekday,
  isOpen,
  opensAt: isOpen ? '12:00' : null,
  closesAt: isOpen ? '18:00' : null,
  note: null,
});

// Saturday 2026-12-19, then Sunday (closed), then Monday.
const WEEK = [day('2026-12-19', 6), day('2026-12-20', 0, false), day('2026-12-21', 1)];

function hours(overrides: Partial<StorefrontHours>): StorefrontHours {
  return { isOpenNow: false, today: WEEK[0]!, week: WEEK, nextOpening: null, ...overrides };
}

describe('storefront utils', () => {
  it('formats local times in 12-hour Spanish', () => {
    expect(formatTime('18:00')).toMatch(/^6:00 p\.? ?m\.?$/);
    expect(formatTime('12:30')).toMatch(/^12:30 p\.? ?m\.?$/);
  });

  it('writes a day as a range or as closed', () => {
    expect(formatDayHours(WEEK[0]!)).toContain('–');
    expect(formatDayHours(WEEK[1]!)).toBe('Cerrado');
  });

  it('says until when it is open', () => {
    expect(describeStatus(hours({ isOpenNow: true }))).toMatch(/^Abierto ahora, hasta las 6:00/);
  });

  it('says when it opens next: today, tomorrow or a weekday', () => {
    expect(
      describeStatus(hours({ nextOpening: { date: '2026-12-19', opensAt: '12:00' } })),
    ).toMatch(/^Abrimos hoy a las 12:00/);
    expect(
      describeStatus(
        hours({ today: WEEK[1]!, nextOpening: { date: '2026-12-21', opensAt: '12:00' } }),
      ),
    ).toMatch(/^Cerrado\. Abrimos mañana a las/);
    expect(
      describeStatus(hours({ nextOpening: { date: '2026-12-21', opensAt: '12:00' } })),
    ).toMatch(/^Cerrado\. Abrimos el lunes a las/);
    expect(describeStatus(hours({}))).toBe('Cerrado por ahora');
  });

  it('opens WhatsApp with the first message written', () => {
    const url = new URL(whatsappOrderUrl());
    expect(url.hostname).toBe('wa.me');
    expect(url.searchParams.get('text')).toContain('quiero hacer un pedido');
  });

  it('features the first products that have a photo, in menu order', () => {
    const product = (id: string, imageUrl: string | null) => ({
      id,
      name: id,
      description: null,
      price: 1000,
      imageUrl,
      availableOnWhatsApp: true,
    });
    const featured = pickFeatured(
      [
        { id: 1, name: 'Galletas', products: [product('a', null), product('b', '/b.jpg')] },
        { id: 2, name: 'Bebidas', products: [product('c', '/c.jpg'), product('d', '/d.jpg')] },
      ],
      2,
    );

    expect(featured.map((item) => item.id)).toEqual(['b', 'c']);
  });

  it('represents a category by its first product with a photo', () => {
    const product = (id: string, imageUrl: string | null) => ({
      id,
      name: id,
      description: null,
      price: 1000,
      imageUrl,
      availableOnWhatsApp: true,
    });
    expect(
      pickCategoryHighlight({
        id: 1,
        name: 'Galletas',
        products: [product('a', null), product('b', 'x')],
      })?.id,
    ).toBe('b');
    expect(
      pickCategoryHighlight({ id: 1, name: 'Galletas', products: [product('a', null)] })?.id,
    ).toBe('a');
    expect(pickCategoryHighlight({ id: 1, name: 'Vacía', products: [] })).toBeUndefined();
  });
});
