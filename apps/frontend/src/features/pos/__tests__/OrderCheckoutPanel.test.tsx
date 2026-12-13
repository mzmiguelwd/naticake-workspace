// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { ApiError } from '../../../lib/api-error';
import { ordersApi } from '../../orders/orders.api';
import type { CreatedOrder } from '../../orders/orders.types';
import {
  ORDER_FORM_MESSAGES,
  ORDER_FORM_SECTIONS,
} from '../../orders/order-form/order-form.constants';
import { OrderCheckoutPanel } from '../components/checkout/OrderCheckoutPanel';
import { CHECKOUT_MESSAGES } from '../pos.constants';

vi.mock('../../customers/customers.hooks', () => ({
  useCustomerSearch: () => ({
    data: null,
    error: null,
    isLoading: false,
    retry: vi.fn(),
    search: '',
    setSearch: vi.fn(),
    page: 1,
    setPage: vi.fn(),
    isSearching: false,
  }),
}));

vi.mock('../../events/events.hooks', () => ({
  useEvents: () => ({ events: [], loading: false, error: null }),
}));

vi.mock('../../combos/combos.hooks', () => ({
  useCombos: () => ({ combos: [], isLoading: false, error: null }),
}));

const ITEMS = [{ productId: 'p-1', name: 'Galleta Choco Chips', quantity: 2, prepTimeMinutes: 20 }];
const SUBTOTAL = 16000;

function renderPanel() {
  const onOrderCreated = vi.fn();
  render(<OrderCheckoutPanel items={ITEMS} subtotal={SUBTOTAL} onOrderCreated={onOrderCreated} />);
  return { onOrderCreated };
}

/** The collapsible header of a form section (its name also holds the summary). */
const sectionButton = (title: string) => {
  const button = screen
    .getAllByRole('button')
    .find((item) => item.hasAttribute('aria-expanded') && item.textContent?.startsWith(title));
  if (!button) throw new Error(`Section ${title} not found`);
  return button;
};

const submitButton = () => screen.getByRole('button', { name: /^Confirmar pedido/ });

describe('OrderCheckoutPanel', () => {
  beforeEach(() => {
    // jsdom has no layout: focusing the first error scrolls to it.
    Element.prototype.scrollIntoView = vi.fn();
  });

  afterEach(() => {
    cleanup();
    vi.restoreAllMocks();
  });

  it('sends a counter sale with the cart and hands back the created order', async () => {
    const created = { id: 'o-1', orderNumber: 105 } as CreatedOrder;
    const create = vi.spyOn(ordersApi, 'create').mockResolvedValue(created);
    const { onOrderCreated } = renderPanel();

    fireEvent.click(submitButton());

    await waitFor(() => expect(onOrderCreated).toHaveBeenCalledWith(created));
    expect(create).toHaveBeenCalledTimes(1);
    expect(create.mock.calls[0][0]).toMatchObject({
      items: [{ productId: 'p-1', quantity: 2 }],
      deliveryMethod: 'PICKUP',
    });
  });

  it('blocks a delivery without phone and address, and opens the customer section', async () => {
    const create = vi.spyOn(ordersApi, 'create');
    renderPanel();

    fireEvent.click(sectionButton(ORDER_FORM_SECTIONS.delivery));
    fireEvent.click(screen.getByRole('button', { name: ORDER_FORM_MESSAGES.delivery.delivery }));
    fireEvent.click(submitButton());

    expect(await screen.findByText(ORDER_FORM_MESSAGES.validation.phoneRequired)).toBeTruthy();
    expect(sectionButton(ORDER_FORM_SECTIONS.customer).getAttribute('aria-expanded')).toBe('true');
    expect(create).not.toHaveBeenCalled();
  });

  it('focuses the delivery fee when it is the only thing missing', async () => {
    const create = vi.spyOn(ordersApi, 'create');
    renderPanel();

    fireEvent.click(sectionButton(ORDER_FORM_SECTIONS.customer));
    fireEvent.change(document.getElementById('order-phone') as HTMLInputElement, {
      target: { value: '3001234567' },
    });
    fireEvent.click(sectionButton(ORDER_FORM_SECTIONS.delivery));
    fireEvent.click(screen.getByRole('button', { name: ORDER_FORM_MESSAGES.delivery.delivery }));
    fireEvent.change(document.getElementById('delivery-address') as HTMLTextAreaElement, {
      target: { value: 'Calle 5 # 38-25, San Fernando' },
    });
    fireEvent.click(submitButton());

    expect(await screen.findByText(ORDER_FORM_MESSAGES.validation.feeRequired)).toBeTruthy();
    await waitFor(() => expect(document.activeElement?.id).toBe('delivery-fee'));
    expect(create).not.toHaveBeenCalled();
  });

  it('accepts a free delivery (fee 0)', async () => {
    const create = vi
      .spyOn(ordersApi, 'create')
      .mockResolvedValue({ id: 'o-2', orderNumber: 106 } as CreatedOrder);
    renderPanel();

    fireEvent.click(sectionButton(ORDER_FORM_SECTIONS.customer));
    fireEvent.change(document.getElementById('order-phone') as HTMLInputElement, {
      target: { value: '3001234567' },
    });
    fireEvent.click(sectionButton(ORDER_FORM_SECTIONS.delivery));
    fireEvent.click(screen.getByRole('button', { name: ORDER_FORM_MESSAGES.delivery.delivery }));
    fireEvent.change(document.getElementById('delivery-address') as HTMLTextAreaElement, {
      target: { value: 'Calle 5 # 38-25, San Fernando' },
    });
    fireEvent.change(document.getElementById('delivery-fee') as HTMLInputElement, {
      target: { value: '0' },
    });
    fireEvent.click(submitButton());

    await waitFor(() => expect(create).toHaveBeenCalledTimes(1));
    expect(create.mock.calls[0][0]).toMatchObject({ deliveryMethod: 'DELIVERY', deliveryFee: 0 });
  });

  it('shows the API message when the order cannot be created', async () => {
    vi.spyOn(ordersApi, 'create').mockRejectedValue(
      new ApiError('Un producto ya no está disponible.', 409),
    );
    const { onOrderCreated } = renderPanel();

    fireEvent.click(submitButton());

    expect(await screen.findByText('Un producto ya no está disponible.')).toBeTruthy();
    expect(onOrderCreated).not.toHaveBeenCalled();
    expect(submitButton().hasAttribute('disabled')).toBe(false);
  });

  it('labels the submit button with the total', () => {
    renderPanel();
    expect(submitButton().textContent).toContain(CHECKOUT_MESSAGES.submit('').trim());
  });
});
