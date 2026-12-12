import { jsonRequest, request, requestBlob } from '../../lib/http';
import { TRANSFER_PAYMENTS_PATH } from './transfer-payments.constants';
import type { ConfirmProofInput, PendingProof } from './transfer-payments.types';

const proofPath = (id: string) => `${TRANSFER_PAYMENTS_PATH}/${encodeURIComponent(id)}`;

export const transferPaymentsApi = {
  listPending: () => request<PendingProof[]>(TRANSFER_PAYMENTS_PATH),

  /** The image or PDF, downloaded with the session (the API never exposes it by URL). */
  proofFile: (id: string) => requestBlob(`${proofPath(id)}/proof`),

  confirm: (id: string, input: ConfirmProofInput) =>
    request<void>(`${proofPath(id)}/confirm`, jsonRequest('POST', input)),

  reject: (id: string, reason: string) =>
    request<void>(`${proofPath(id)}/reject`, jsonRequest('POST', { reason })),
};
