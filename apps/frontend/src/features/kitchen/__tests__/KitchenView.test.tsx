// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../lib/api-error';
import { toast } from '../../../lib/toast.store';
import { kitchenApi } from '../kitchen.api';
import { KDS_MESSAGES } from '../kitchen.constants';
import type { KdsQueueItem } from '../kitchen.types';
import { KitchenView } from '../KitchenView';

vi.mock('../../auth/auth.store', () => ({
  useCan: () => true,
}));

const pendingOrder: KdsQueueItem = {
  id: 'o-1',
  orderNumber: 101,
  isTest: false,
  status: 'PENDING',
  source: 'POS',
  deliveryMethod: 'PICKUP',
  scheduledFor: '2026-11-27T20:00:00.000Z',
  readyNotifiedAt: null,
  preparationStartedAt: null,
  maxPrepTimeMinutes: 40,
  customerName: null,
  deliveryNotes: null,
  eventName: null,
  items: [{ id: 'i-1', productId: 'p-1', name: 'Galleta Choco Chips', quantity: 3 }],
};

const inPrepOrder: KdsQueueItem = {
  ...pendingOrder,
  id: 'o-2',
  orderNumber: 102,
  status: 'IN_PREPARATION',
  preparationStartedAt: '2026-11-27T19:30:00.000Z',
};

const readyOrder: KdsQueueItem = {
  ...pendingOrder,
  id: 'o-3',
  orderNumber: 103,
  status: 'READY',
  preparationStartedAt: '2026-11-27T19:00:00.000Z',
};

describe('KitchenView', () => {
  beforeEach(() => {
    toast.clearAll();
    vi.spyOn(kitchenApi, 'createStreamTicket').mockResolvedValue({
      ticket: 't-1',
      expiresInSeconds: 30,
    });
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('keeps the three columns and the filters visible when there are no orders', async () => {
    vi.spyOn(kitchenApi, 'getQueue').mockResolvedValue({ data: [] });

    render(<KitchenView />);

    expect(await screen.findByText('Sin pedidos pendientes')).toBeTruthy();
    expect(screen.getByText('Sin pedidos en preparación')).toBeTruthy();
    expect(screen.getByText('Sin pedidos listos')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Todos (0)' })).toBeTruthy();
  });

  it('renders all three columns, marks an order ready, and delivers a ready order', async () => {
    vi.spyOn(kitchenApi, 'getQueue').mockResolvedValue({
      data: [pendingOrder, inPrepOrder, readyOrder],
    });
    const transitionSpy = vi.spyOn(kitchenApi, 'transitionOrder').mockResolvedValue({});
    const toastSpy = vi.spyOn(toast, 'success');

    render(<KitchenView />);

    expect(await screen.findByText('#101')).toBeTruthy();
    expect(screen.getByText('#102')).toBeTruthy();
    expect(screen.getByText('#103')).toBeTruthy();

    fireEvent.click(screen.getByRole('button', { name: 'Marcar como listo' }));

    await waitFor(() => {
      expect(transitionSpy).toHaveBeenCalledWith('o-2', 'READY');
    });
    expect(toastSpy).toHaveBeenCalledWith('Pedido #102 listo');

    fireEvent.click(screen.getByRole('button', { name: KDS_MESSAGES.card.deliver }));

    await waitFor(() => {
      expect(transitionSpy).toHaveBeenCalledWith('o-3', 'DELIVERED');
    });
    expect(toastSpy).toHaveBeenCalledWith('Pedido #103 entregado');
    expect(screen.queryByText('#103')).toBeNull();
  });

  it('filters visible columns using the status pills', async () => {
    vi.spyOn(kitchenApi, 'getQueue').mockResolvedValue({
      data: [pendingOrder, inPrepOrder, readyOrder],
    });

    render(<KitchenView />);

    expect(await screen.findByText('#101')).toBeTruthy();

    fireEvent.click(screen.getByRole('tab', { name: 'Listos (1)' }));

    expect(screen.getByText('#103')).toBeTruthy();
    expect(screen.queryByText('#101')).toBeNull();
    expect(screen.queryByText('#102')).toBeNull();
  });

  it('shows conflict banner and refreshes on 409 STATE_CONFLICT', async () => {
    const getQueueSpy = vi
      .spyOn(kitchenApi, 'getQueue')
      .mockResolvedValue({ data: [pendingOrder] });
    vi.spyOn(kitchenApi, 'transitionOrder').mockRejectedValue(
      new ApiError('Conflicto', 409, 'STATE_CONFLICT'),
    );

    render(<KitchenView />);

    fireEvent.click(await screen.findByRole('button', { name: 'Iniciar preparación' }));

    expect(await screen.findByText('Este registro cambió mientras lo editabas')).toBeTruthy();
    expect(getQueueSpy).toHaveBeenCalledTimes(2);
  });

  it('shows later days in a collapsible section, outside the counts of today', async () => {
    const upcomingOrder: KdsQueueItem = {
      ...pendingOrder,
      id: 'o-9',
      orderNumber: 109,
      scheduledFor: new Date(Date.now() + 3 * 24 * 60 * 60_000).toISOString(),
    };
    vi.spyOn(kitchenApi, 'getQueue').mockResolvedValue({ data: [pendingOrder, upcomingOrder] });

    render(<KitchenView />);

    expect(await screen.findByText('#101')).toBeTruthy();
    expect(screen.getByRole('tab', { name: 'Todos (1)' })).toBeTruthy();
    expect(screen.getByText('Próximos días')).toBeTruthy();
    expect(screen.getByText('#109')).toBeTruthy();
  });

  it('lets the operator tell a WhatsApp customer, then shows it was done', async () => {
    const whatsappReady: KdsQueueItem = {
      ...readyOrder,
      source: 'WHATSAPP',
      deliveryMethod: 'DELIVERY',
    };
    vi.spyOn(kitchenApi, 'getQueue').mockResolvedValue({ data: [whatsappReady] });
    const notifySpy = vi
      .spyOn(kitchenApi, 'notifyCustomer')
      .mockResolvedValue({ readyNotifiedAt: '2026-11-27T19:40:00.000Z' });

    render(<KitchenView />);

    fireEvent.click(await screen.findByRole('button', { name: 'Avisar que salió' }));

    await waitFor(() => {
      expect(notifySpy).toHaveBeenCalledWith('o-3');
    });
    expect(await screen.findByTestId('customer-notified')).toBeTruthy();
    expect(screen.queryByRole('button', { name: 'Avisar que salió' })).toBeNull();
  });
});
