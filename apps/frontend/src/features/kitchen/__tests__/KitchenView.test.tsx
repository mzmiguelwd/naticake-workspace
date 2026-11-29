// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../lib/api-error';
import { toast } from '../../../lib/toast.store';
import { kitchenApi } from '../kitchen.api';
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
  deliveryMethod: 'PICKUP',
  scheduledFor: '2026-11-27T20:00:00.000Z',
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

  it('renders empty state when queue has no active orders', async () => {
    vi.spyOn(kitchenApi, 'getQueue').mockResolvedValue({ data: [] });

    render(<KitchenView />);

    expect(await screen.findByText('No hay pedidos por preparar')).toBeTruthy();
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

    fireEvent.click(screen.getByRole('button', { name: 'Listo' }));

    await waitFor(() => {
      expect(transitionSpy).toHaveBeenCalledWith('o-2', 'READY');
    });
    expect(toastSpy).toHaveBeenCalledWith('Pedido #102 listo');

    fireEvent.click(screen.getByRole('button', { name: 'Marcar entregado' }));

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
});
