import { isValidElement, type ReactElement, type ReactNode } from 'react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { cancelOrder, fetchCancellationContext } from '../../orders/orders.api';
import { CancelOrderPanel } from './CancelOrderPanel';

// Exercise the actual panel handlers and coordinator without adding a DOM dependency.
// Only hook storage is emulated; API calls are doubles and the flow is not mocked.
const hooks = vi.hoisted(() => ({ values: [] as unknown[], cursor: 0 }));
vi.mock('react', async (original) => ({
  ...(await original<typeof import('react')>()),
  useState: (initial: unknown) => {
    const slot = hooks.cursor++;
    if (!(slot in hooks.values))
      hooks.values[slot] = typeof initial === 'function' ? initial() : initial;
    return [
      hooks.values[slot],
      (next: unknown) => {
        hooks.values[slot] = next;
      },
    ];
  },
  useRef: () => ({ current: null }),
}));
vi.mock('../../auth/auth.store', () => ({ useCan: () => true }));
vi.mock('../../orders/orders.api', async (original) => ({
  ...(await original<typeof import('../../orders/orders.api')>()),
  fetchCancellationContext: vi.fn(),
  cancelOrder: vi.fn(),
}));

type PanelElement = ReactElement<{
  children?: ReactNode;
  value?: string;
  disabled?: boolean;
  onChange?: (event: { target: { value: string } }) => void;
  onSubmit?: (event: { preventDefault: () => void }) => void;
  onClick?: () => void;
}>;
function elements(node: ReactNode): PanelElement[] {
  if (Array.isArray(node)) return node.flatMap(elements);
  if (!isValidElement(node)) return [];
  const element = node as PanelElement;
  return [element, ...elements(element.props.children)];
}
function renderPanel() {
  hooks.cursor = 0;
  return elements(CancelOrderPanel());
}
function input(tree = renderPanel()) {
  return tree.find((element) => element.type === 'input')!;
}
function submit() {
  renderPanel().find((element) => element.type === 'form')!.props.onSubmit!({
    preventDefault: vi.fn(),
  });
}
function cancelButton(tree = renderPanel()) {
  return tree.find(
    (element) => element.type === 'button' && element.props.children === 'Cancelar este pedido',
  );
}
const settle = async () => {
  await Promise.resolve();
  await Promise.resolve();
};

beforeEach(() => {
  hooks.values = [];
  hooks.cursor = 0;
  vi.clearAllMocks();
  vi.mocked(fetchCancellationContext).mockImplementation(async (orderNumber) => ({
    id: `order-${orderNumber}`,
    orderNumber,
    status: 'PAID',
    requiresRefundConfirmation: false,
  }));
});

describe('HU-12 panel search and coordinator integration', () => {
  it('invalidates the actual input selection and requires a new query before cancellation', async () => {
    input().props.onChange!({ target: { value: '1042' } });
    submit();
    expect(input().props.disabled).toBe(true);
    await settle();
    expect(fetchCancellationContext).toHaveBeenCalledExactlyOnceWith(1042);
    expect(cancelButton()).toBeDefined();
    const staleOpen = cancelButton()!.props.onClick!;

    input().props.onChange!({ target: { value: '1050' } });
    expect(input().props.value).toBe('1050');
    expect(cancelButton()).toBeUndefined();
    staleOpen();
    // Even a retained handler cannot open a dialog for the invalidated identity.
    expect(
      renderPanel().some(
        (element) =>
          typeof element.type === 'function' && element.type.name === 'CancelOrderDialog',
      ),
    ).toBe(false);
    expect(cancelOrder).not.toHaveBeenCalled();

    submit();
    await settle();
    expect(fetchCancellationContext).toHaveBeenLastCalledWith(1050);
    cancelButton()!.props.onClick!();
    const dialog = renderPanel().find(
      (element) => typeof element.type === 'function' && element.type.name === 'CancelOrderDialog',
    );
    expect(dialog?.props).toMatchObject({ order: { id: 'order-1050', orderNumber: 1050 } });
  });
  it('keeps the field locked and suppresses duplicate submissions during lookup', async () => {
    let finish!: (context: Awaited<ReturnType<typeof fetchCancellationContext>>) => void;
    vi.mocked(fetchCancellationContext).mockImplementation(
      () =>
        new Promise((resolve) => {
          finish = resolve;
        }),
    );
    input().props.onChange!({ target: { value: '1042' } });
    submit();
    input().props.onChange!({ target: { value: '1050' } });
    submit();
    expect(input().props).toMatchObject({ value: '1042', disabled: true });
    expect(fetchCancellationContext).toHaveBeenCalledOnce();
    finish({
      id: 'order-1042',
      orderNumber: 1042,
      status: 'PAID',
      requiresRefundConfirmation: false,
    });
    await settle();
    expect(input().props.disabled).toBe(false);
    expect(cancelButton()).toBeDefined();
  });
});
