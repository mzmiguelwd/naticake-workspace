import { ApiError } from '../../lib/api-error';
import {
  CANCEL_REASON_MAX_LENGTH,
  CANCEL_REASON_MIN_LENGTH,
  FINAL_STATUSES,
  MAX_ORDER_NUMBER,
  ORDER_NUMBER_PATTERN,
  ORDERS_ERROR_CODES,
  ORDERS_MESSAGES,
} from './orders.constants';
import { ordersApi } from './orders.api';
import type { CancellationContext, OrderStatus } from './orders.types';
import { HTTP_STATUS } from '../../lib/http-status';

export interface CancellationState {
  searchNumber: string;
  busy: boolean;
  order: CancellationContext | null;
  dialog: boolean;
  message: string;
  uncertain: boolean;
}

const INITIAL_STATE: CancellationState = {
  searchNumber: '',
  busy: false,
  order: null,
  dialog: false,
  message: '',
  uncertain: false,
};

export const isFinalStatus = (status: OrderStatus): boolean => FINAL_STATUSES.includes(status);

export function validateCancellation(
  reason: string,
  refund: boolean,
  requiresRefund: boolean,
): string | null {
  const length = reason.trim().length;
  if (length < CANCEL_REASON_MIN_LENGTH || length > CANCEL_REASON_MAX_LENGTH) {
    return ORDERS_MESSAGES.reasonLength;
  }
  if (requiresRefund && !refund) return ORDERS_MESSAGES.refundRequired;

  return null;
}

const isValidOrderNumber = (value: string): boolean =>
  ORDER_NUMBER_PATTERN.test(value) && Number(value) <= MAX_ORDER_NUMBER;

function errorMessage(error: unknown): string {
  if (!(error instanceof ApiError)) return ORDERS_MESSAGES.network;

  switch (error.code) {
    case ORDERS_ERROR_CODES.unauthorized:
      return ORDERS_MESSAGES.sessionExpired;
    case ORDERS_ERROR_CODES.forbidden:
      return ORDERS_MESSAGES.forbidden;
    case ORDERS_ERROR_CODES.orderNotFound:
      return ORDERS_MESSAGES.notFound;
    case ORDERS_ERROR_CODES.stateConflict:
      return ORDERS_MESSAGES.conflict;
    default:
      return error.message;
  }
}

/** A network failure or a 5xx may have committed the cancellation: the result is unknown. */
const isUncertain = (error: unknown): boolean =>
  !(error instanceof ApiError) || error.status >= HTTP_STATUS.serverError;

const DEFAULT_CANCELLATION_API = {
  lookup: ordersApi.getCancellationContext,
  cancel: ordersApi.cancel,
};

// A synchronous lock prevents duplicate requests before React has rendered the busy state.
export function createCancellationFlow(
  changed: (state: CancellationState) => void,
  api = DEFAULT_CANCELLATION_API,
) {
  let state: CancellationState = INITIAL_STATE;

  const update = (patch: Partial<CancellationState>) => {
    state = { ...state, ...patch };
    changed(state);
  };

  return {
    snapshot: () => state,

    changeNumber(value: string) {
      // Keep the visible search and selected identity together, including before React renders.
      if (state.busy || value === state.searchNumber) return;
      update({ searchNumber: value, order: null, dialog: false, message: '' });
    },

    open() {
      if (!state.busy && state.order && !state.uncertain && !isFinalStatus(state.order.status)) {
        update({ dialog: true, message: '' });
      }
    },

    close() {
      if (!state.busy) update({ dialog: false });
    },

    async lookup(value = state.searchNumber) {
      if (state.busy) return;
      update({ searchNumber: value });

      if (!isValidOrderNumber(value)) {
        update({ message: ORDERS_MESSAGES.invalidOrderNumber, order: null, dialog: false });
        return;
      }

      update({ busy: true, order: null, dialog: false, message: '' });
      try {
        const order = await api.lookup(Number(value));
        update({
          order,
          uncertain: false,
          message: order.status === 'CANCELLED' ? ORDERS_MESSAGES.alreadyCancelled : '',
        });
      } catch (error) {
        update({ message: errorMessage(error) });
      } finally {
        update({ busy: false });
      }
    },

    async cancel(reason: string, refund: boolean) {
      if (state.busy || !state.dialog || !state.order || state.uncertain) return;

      const validation = validateCancellation(
        reason,
        refund,
        state.order.requiresRefundConfirmation,
      );
      if (validation) {
        update({ message: validation });
        return;
      }

      update({ busy: true, message: '' });
      try {
        await api.cancel(state.order.id, { reason: reason.trim(), refundConfirmed: refund });
        update({
          order: { ...state.order, status: 'CANCELLED', requiresRefundConfirmation: false },
          dialog: false,
          message: ORDERS_MESSAGES.cancelled,
        });
      } catch (error) {
        // Every failed submission needs a fresh read; a 5xx or network error may have committed.
        update({
          order: null,
          dialog: false,
          uncertain: isUncertain(error),
          message: `${errorMessage(error)}. ${ORDERS_MESSAGES.checkBeforeRetry}`,
        });
      } finally {
        update({ busy: false });
      }
    },
  };
}
