import { renderToStaticMarkup } from 'react-dom/server';
import { describe, expect, it, vi } from 'vitest';
import { CancelOrderDialog } from './CancelOrderDialog';
import type { CancellationContext } from '../orders.types';
const order: CancellationContext = {
  id: 'id',
  orderNumber: 12,
  status: 'PAID',
  requiresRefundConfirmation: true,
};
describe('HU-12 dialog markup', () => {
  it('shows identification, required reason and external refund declaration', () => {
    const html = renderToStaticMarkup(
      <CancelOrderDialog order={order} busy={false} onCancel={vi.fn()} onClose={vi.fn()} />,
    );
    expect(html).toContain('Cancelar pedido #12');
    expect(html).toContain('Estado consultado: Pagado');
    expect(html).toContain('textarea');
    expect(html).toContain('maxLength="200"');
    expect(html).toContain('type="checkbox"');
    expect(html).toContain('no transfiere dinero');
    expect(html).toContain('ya realicé la devolución externa');
    expect(html).toContain('disabled=""');
  });
  it('does not require a refund when no confirmed payments exist', () => {
    const html = renderToStaticMarkup(
      <CancelOrderDialog
        order={{ ...order, requiresRefundConfirmation: false }}
        busy={false}
        onCancel={vi.fn()}
        onClose={vi.fn()}
      />,
    );
    expect(html).not.toContain('type="checkbox"');
  });
  it('communicates the pending state and disables controls', () => {
    const html = renderToStaticMarkup(
      <CancelOrderDialog order={order} busy onCancel={vi.fn()} onClose={vi.fn()} />,
    );
    expect(html).toContain('aria-busy="true"');
    expect(html).toContain('Procesando');
    expect(html).toContain('disabled=""');
  });
});
