// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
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
    const openButtons = screen.getAllByRole('button', { name: 'Ver categoría' });
    expect(openButtons).toHaveLength(2);
    openButtons.forEach((button) => fireEvent.click(button));
    expect(
      screen.getAllByRole('button', { name: 'Ocultar' })[0]?.getAttribute('aria-expanded'),
    ).toBe('true');
    expect(screen.getByRole('heading', { level: 3, name: 'Kinder' })).toBeTruthy();
    expect(screen.getByText('Solo en el local')).toBeTruthy();
    expect(screen.getByRole('heading', { level: 3, name: 'Antojo doble' })).toBeTruthy();
    expect(screen.getByText(/Abierto ahora/)).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Pide por WhatsApp/ }).length).toBeGreaterThan(0);
  });

  it('opens the sections menu from the header and closes it with Escape', async () => {
    vi.spyOn(storefrontApi, 'get').mockResolvedValue(DATA);
    renderView();

    const toggle = screen.getByRole('button', { name: 'Abrir el menú de la página' });
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: 'Combos' }).getAttribute('href')).toBe('#combos');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('breaks a cookie open to tell what it has inside', async () => {
    const withPhoto = {
      ...DATA,
      categories: [
        {
          ...DATA.categories[0]!,
          products: [
            { ...DATA.categories[0]!.products[0]!, imageUrl: 'https://img.test/kinder.jpg' },
          ],
        },
      ],
    };
    vi.spyOn(storefrontApi, 'get').mockResolvedValue(withPhoto);
    renderView();

    const cookie = await screen.findByRole('button', { name: 'Partir Kinder' });
    fireEvent.click(cookie);
    expect(cookie.getAttribute('aria-pressed')).toBe('true');
    expect(screen.getByText('Rellena de chocolate', { selector: '[aria-live] p' })).toBeTruthy();
  });

  it('offers a retry when the menu cannot load', async () => {
    vi.spyOn(storefrontApi, 'get').mockRejectedValue(new Error('offline'));
    renderView();

    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeTruthy();
  });
});
