import { usePolling } from '../../hooks/usePolling';
import { transferPaymentsApi } from './transfer-payments.api';
import { PROOFS_MESSAGES, PROOFS_POLL_MS } from './transfer-payments.constants';

/** Proofs waiting for review, refreshed every 30 s; `enabled` false never calls the API. */
export function usePendingProofs(enabled: boolean) {
  return usePolling(
    enabled ? transferPaymentsApi.listPending : null,
    PROOFS_POLL_MS,
    PROOFS_MESSAGES.loadFailed,
  );
}
