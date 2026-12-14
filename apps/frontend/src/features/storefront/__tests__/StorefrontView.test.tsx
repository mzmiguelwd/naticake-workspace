// @vitest-environment jsdom
import { cleanup, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';

import { storefrontApi } from '../storefront.api';
import type { StorefrontData } from '../storefront.types';
import { StorefrontView } from '../StorefrontView';

const DATA: StorefrontData = {
  categories: [
    {
      id: 1,
      name: 'Galletas',
      products: [
        {
          id: 'kinder',
          name: 'Kinder',
          description: 'Rellena de chocolate',
          price: 11000,
          imageUrl: null,
          availableOnWhatsApp: true,
        },
      ],
    },
    {
      id: 2,
      name: 'Bebidas',
      products: [
        {
          id: 'granizado',
          name: 'Granizado',
          description: null,
          price: 9000,
          imageUrl: null,
          availableOnWhatsApp: false,
        },
      ],
    },
  ],
  combos: [{ id: 'c1', name: 'Antojo doble', description: null, discountAmount: 2000 }],
  hours: {
    isOpenNow: true,
    today: {
      date: '2026-12-14',
      weekday: 1,
      isOpen: true,
      opensAt: '12:00',
      closesAt: '18:00',
      note: null,
    },
    week: [
      {
        date: '2026-12-14',
        weekday: 1,
        isOpen: true,
        opensAt: '12:00',
        closesAt: '18:00',
        note: null,
      },
    ],
    nextOpening: null,
  },
};

function renderView() {
  return render(
    <MemoryRouter>
      <StorefrontView />
    </MemoryRouter>,
  );
}

describe('StorefrontView', () => {
  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('shows the menu by category, the combos, the hours and how to order', async () => {
    vi.spyOn(storefrontApi, 'get').mockResolvedValue(DATA);
    renderView();

    expect(await screen.findByRole('heading', { level: 2, name: 'Galletas' })).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Kinder' })).toBeTruthy();
    expect(screen.getByText('Solo en el local')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Antojo doble' })).toBeTruthy();
    expect(screen.getByText(/Abierto ahora/)).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Pide por WhatsApp/ }).length).toBeGreaterThan(0);
  });

  it('offers a retry when the menu cannot load', async () => {
    vi.spyOn(storefrontApi, 'get').mockRejectedValue(new Error('offline'));
    renderView();

    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeTruthy();
  });
});
