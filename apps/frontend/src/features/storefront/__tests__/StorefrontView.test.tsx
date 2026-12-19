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
  fortuneNotes: ['Se vale pedir dos.'],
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

  it('shows the vitrine by category, the combos, the hours and how to order', async () => {
    vi.spyOn(storefrontApi, 'get').mockResolvedValue(DATA);
    renderView();

    expect(await screen.findByRole('heading', { level: 2, name: 'La vitrina' })).toBeTruthy();
    const cookiesTab = screen.getByRole('tab', { name: 'Galletas' });
    expect(cookiesTab.getAttribute('aria-selected')).toBe('true');
    expect(screen.getByRole('heading', { level: 4, name: 'Kinder' })).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Bebidas' }));
    expect(screen.getByRole('heading', { level: 4, name: 'Granizado' })).toBeTruthy();
    expect(screen.getByText('Solo en el local')).toBeTruthy();

    expect(screen.getByRole('heading', { level: 3, name: 'Antojo doble' })).toBeTruthy();
    expect(screen.getByText(/Abierto ahora/)).toBeTruthy();
    expect(screen.getAllByRole('link', { name: /Pide por WhatsApp/ }).length).toBeGreaterThan(0);
  });

  it('shows the hero texts, the address and only the social accounts set in Settings', async () => {
    vi.spyOn(storefrontApi, 'get').mockResolvedValue({
      ...DATA,
      page: {
        heroTitle: 'Antojos de verdad',
        heroTagline: 'Hechas a mano cada mañana.',
        heroImages: { main: '/uploads/storefront/main.jpg', left: null, right: null },
        store: {
          place: 'Kiosko Unicentro',
          detail: null,
          city: 'Cali',
          mapsUrl: 'https://www.google.com/maps/search/?api=1&query=Kiosko%20Unicentro%20Cali',
        },
        instagram: { handle: '@nati.cake', url: 'https://www.instagram.com/nati.cake/' },
        tiktok: null,
      },
    });
    renderView();

    expect(
      await screen.findByRole('heading', { level: 1, name: 'Antojos de verdad' }),
    ).toBeTruthy();
    expect(screen.getByText('Hechas a mano cada mañana.')).toBeTruthy();
    expect(screen.getByText('Kiosko Unicentro')).toBeTruthy();
    expect(screen.getAllByText('@nati.cake').length).toBeGreaterThan(0);
    expect(screen.queryByRole('link', { name: 'TikTok de NatiCake' })).toBeNull();
    expect(screen.getByRole('img', { name: 'Galletas de NatiCake' })).toBeTruthy();
  });

  it('moves between vitrine tabs with the arrow keys', async () => {
    vi.spyOn(storefrontApi, 'get').mockResolvedValue(DATA);
    renderView();

    fireEvent.keyDown(await screen.findByRole('tab', { name: 'Galletas' }), { key: 'ArrowRight' });
    expect(screen.getByRole('tab', { name: 'Bebidas' }).getAttribute('aria-selected')).toBe('true');
  });

  it('opens the sections from the top bar and closes them with Escape', async () => {
    vi.spyOn(storefrontApi, 'get').mockResolvedValue(DATA);
    renderView();

    const toggle = screen.getByRole('button', { name: 'Abrir las secciones de la página' });
    fireEvent.click(toggle);
    expect(toggle.getAttribute('aria-expanded')).toBe('true');
    expect(screen.getByRole('link', { name: 'La vitrina' }).getAttribute('href')).toBe('#vitrina');

    fireEvent.keyDown(document, { key: 'Escape' });
    expect(toggle.getAttribute('aria-expanded')).toBe('false');
  });

  it('suggests a product sold on WhatsApp from the fortune cookie', async () => {
    vi.spyOn(storefrontApi, 'get').mockResolvedValue(DATA);
    renderView();

    fireEvent.click(await screen.findByRole('button', { name: 'Abrir la galleta' }));
    const slip = screen.getByText('Hoy te toca').closest('[aria-live]');
    expect(slip?.textContent).toContain('Kinder');
    expect(slip?.textContent).toContain('Se vale pedir dos.');
    expect(screen.getByRole('button', { name: 'Abrir otra' })).toBeTruthy();
  });

  it('offers a retry when the menu cannot load', async () => {
    vi.spyOn(storefrontApi, 'get').mockRejectedValue(new Error('offline'));
    renderView();

    expect(await screen.findByRole('button', { name: 'Reintentar' })).toBeTruthy();
  });
});
