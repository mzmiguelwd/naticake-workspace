import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('../order-payments.repository.js', () => ({
  recordOrderPayments: vi.fn(),
  confirmOrderTransfer: vi.fn(),
  rejectTransferProof: vi.fn(),
  submitTransferProof: vi.fn(),
  setPaymentDue: vi.fn(),
  claimPaymentReminder: vi.fn(),
}));

import * as orderPaymentsRepository from '../order-payments.repository.js';
import {
  confirmOrderTransfer,
  recordOrderPayments,
  rejectTransferProof,
} from '../order-payments.service.js';
import type { RecordedOrderPaymentsDto } from '../order-payments.types.js';

const input = {
  orderId: '7c9e6679-7425-40de-944b-e07fc1f90ae7',
  payments: [{ method: 'CASH' as const, amount: 25000 }],
  confirmedById: 'user-1',
  scope: { isTest: false },
};

const recordedDto: RecordedOrderPaymentsDto = {
  id: input.orderId,
  orderNumber: 10,
  status: 'PENDING',
  paymentStatus: 'PARTIALLY_PAID',
  isTest: false,
  total: 50000,
  paidAmount: 25000,
  balance: 25000,
  paidAt: null,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('recordOrderPayments', () => {
  it('returns the recorded payment summary on success', async () => {
    vi.mocked(orderPaymentsRepository.recordOrderPayments).mockResolvedValue({
      status: 'recorded',
      data: recordedDto,
    });

    await expect(recordOrderPayments(input)).resolves.toEqual(recordedDto);
  });

  it.each([
    ['not_found', 404, 'ORDER_NOT_FOUND'],
    ['cancelled', 422, 'ORDER_CANCELLED_NO_PAYMENT'],
    ['already_paid', 422, 'ORDER_ALREADY_PAID'],
    ['exceeds_balance', 422, 'PAYMENT_EXCEEDS_BALANCE'],
    ['state_conflict', 409, 'STATE_CONFLICT'],
  ] as const)('maps repository %s to HTTP %d %s', async (repoStatus, status, code) => {
    vi.mocked(orderPaymentsRepository.recordOrderPayments).mockResolvedValue({
      status: repoStatus,
    });

    await expect(recordOrderPayments(input)).rejects.toMatchObject({ status, code });
  });
});

describe('confirmOrderTransfer', () => {
  const confirm = {
    orderId: input.orderId,
    amount: 33000,
    reviewedById: 'user-1',
    scope: { isTest: false },
  };

  it('marks the other waiting proofs of a paid order as duplicates', async () => {
    vi.mocked(orderPaymentsRepository.confirmOrderTransfer).mockResolvedValue({
      status: 'confirmed',
      orderId: input.orderId,
      orderNumber: 10,
      isFullyPaid: true,
      balance: 0,
    });

    await expect(confirmOrderTransfer(confirm)).resolves.toMatchObject({ isFullyPaid: true });
    expect(orderPaymentsRepository.confirmOrderTransfer).toHaveBeenCalledWith({
      ...confirm,
      duplicateReason: 'El pedido ya quedó pagado con otro comprobante.',
    });
  });

  it.each([
    ['not_found', 404, 'ORDER_NOT_FOUND'],
    ['cancelled', 422, 'ORDER_CANCELLED_NO_PAYMENT'],
    ['exceeds_balance', 422, 'PAYMENT_EXCEEDS_BALANCE'],
    ['state_conflict', 409, 'STATE_CONFLICT'],
  ] as const)('turns %s into a %i error', async (status, httpStatus, code) => {
    vi.mocked(orderPaymentsRepository.confirmOrderTransfer).mockResolvedValue({ status });

    await expect(confirmOrderTransfer(confirm)).rejects.toMatchObject({ status: httpStatus, code });
  });
});

describe('rejectTransferProof', () => {
  it('refuses a proof someone else already reviewed', async () => {
    vi.mocked(orderPaymentsRepository.rejectTransferProof).mockResolvedValue({
      status: 'already_reviewed',
    });

    await expect(
      rejectTransferProof({
        paymentId: '0b7c2d43-3a1e-4bb6-9d51-6a3a9c2a0c11',
        reason: 'Monto distinto',
        newDueAt: new Date(),
        scope: { isTest: false },
      }),
    ).rejects.toMatchObject({ status: 409, code: 'PAYMENT_ALREADY_REVIEWED' });
  });
});
