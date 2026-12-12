// @vitest-environment jsdom
import { cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';

import { transferPaymentsApi } from '../transfer-payments.api';
import { ConfirmProofDialog } from '../components/ConfirmProofDialog';
import { PROOFS_MESSAGES } from '../transfer-payments.constants';
import type { PendingProof } from '../transfer-payments.types';

const proof: PendingProof = {
  id: 'pay-1',
  amount: 33000,
  createdAt: '2026-12-12T15:00:00.000Z',
  order: {
    id: 'order-1',
    orderNumber: 128,
    isTest: false,
    status: 'PENDING',
    paymentStatus: 'UNPAID',
    total: 33000,
    balance: 33000,
    scheduledFor: '2026-12-12T22:00:00.000Z',
    deliveryMethod: 'DELIVERY',
    customerName: 'Laura',
    customerPhone: null,
  },
};

beforeAll(() => {
  // jsdom has no <dialog> modal support: open it as the browser would, so its content is visible.
  HTMLDialogElement.prototype.showModal = function showModal(this: HTMLDialogElement) {
    this.setAttribute('open', '');
  };
  HTMLDialogElement.prototype.close = function close(this: HTMLDialogElement) {
    this.removeAttribute('open');
  };
});

afterEach(() => {
  cleanup();
  vi.restoreAllMocks();
});

function renderDialog() {
  const onDone = vi.fn();
  render(<ConfirmProofDialog proof={proof} orderLabel="#128" onClose={vi.fn()} onDone={onDone} />);
  return { onDone, amount: screen.getByLabelText(PROOFS_MESSAGES.amount) };
}

const confirmButton = () =>
  screen.getByRole<HTMLButtonElement>('button', { name: PROOFS_MESSAGES.confirm });

describe('ConfirmProofDialog', () => {
  it('confirms the claimed amount by default, with the reference when given', async () => {
    const confirm = vi.spyOn(transferPaymentsApi, 'confirm').mockResolvedValue(undefined);
    const { onDone } = renderDialog();

    fireEvent.change(screen.getByLabelText(PROOFS_MESSAGES.reference), {
      target: { value: ' 778899 ' },
    });
    fireEvent.click(confirmButton());

    await waitFor(() => expect(onDone).toHaveBeenCalled());
    expect(confirm).toHaveBeenCalledWith('pay-1', { amount: 33000, reference: '778899' });
  });

  it('lets staff confirm less than claimed, but never more than the balance', async () => {
    const confirm = vi.spyOn(transferPaymentsApi, 'confirm').mockResolvedValue(undefined);
    const { amount } = renderDialog();

    fireEvent.change(amount, { target: { value: '40.000' } });
    expect(confirmButton().disabled).toBe(true);

    fireEvent.change(amount, { target: { value: '20.000' } });
    fireEvent.click(confirmButton());

    await waitFor(() =>
      expect(confirm).toHaveBeenCalledWith('pay-1', { amount: 20000, reference: undefined }),
    );
  });
});
