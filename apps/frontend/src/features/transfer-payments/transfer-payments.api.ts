import { jsonRequest, request, requestBlob } from '../../lib/http';
import { TRANSFER_PAYMENTS_PATH } from './transfer-payments.constants';
import type { ConfirmTransferInput, TransferOrder } from './transfer-payments.types';

const encode = encodeURIComponent;

export const transferPaymentsApi = {
  /** Open WhatsApp orders of the chat's customer that still owe money, with their proofs. */
  listForSession: (sessionId: string) =>
    request<TransferOrder[]>(`${TRANSFER_PAYMENTS_PATH}?sessionId=${encode(sessionId)}`),

  /** The proof, fetched from WhatsApp with the session (the app keeps no copy). */
  proofFile: (paymentId: string) =>
    requestBlob(`${TRANSFER_PAYMENTS_PATH}/${encode(paymentId)}/proof`),

  confirm: (orderId: string, input: ConfirmTransferInput) =>
    request<void>(
      `${TRANSFER_PAYMENTS_PATH}/orders/${encode(orderId)}/confirm`,
      jsonRequest('POST', input),
    ),

  reject: (paymentId: string, reason: string) =>
    request<void>(
      `${TRANSFER_PAYMENTS_PATH}/${encode(paymentId)}/reject`,
      jsonRequest('POST', { reason }),
    ),
};
