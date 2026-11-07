import { cancelOrder, fetchCancellationContext, OrdersApiError } from './orders.api';
import type { CancellationContext } from './orders.types';
export interface CancellationState {
  searchNumber: string;
  busy: boolean;
  order: CancellationContext | null;
  dialog: boolean;
  message: string;
  uncertain: boolean;
}
export function validateCancellation(
  reason: string,
  refund: boolean,
  requiresRefund: boolean,
): string | null {
  if (reason.trim().length < 5 || reason.trim().length > 200)
    return 'El motivo debe tener entre 5 y 200 caracteres';
  if (requiresRefund && !refund) return 'Confirma la devolución externa antes de continuar';
  return null;
}
function errorMessage(error: unknown): string {
  if (!(error instanceof OrdersApiError))
    return 'No hay conexión o no se recibió una respuesta válida';
  if (error.status === 401) return 'La sesión ha vencido. Inicia sesión nuevamente';
  if (error.status === 403) return 'No tienes permiso para cancelar pedidos';
  if (error.status === 404) return 'Pedido no encontrado';
  if (error.status === 409) return 'El pedido o sus pagos cambiaron. Consulta nuevamente';
  return error.message;
}
// A synchronous lock prevents duplicate requests before React has rendered the busy state.
export function createCancellationFlow(
  changed: (state: CancellationState) => void,
  api = { lookup: fetchCancellationContext, cancel: cancelOrder },
) {
  let state: CancellationState = {
    searchNumber: '',
    busy: false,
    order: null,
    dialog: false,
    message: '',
    uncertain: false,
  };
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
      if (
        !state.busy &&
        state.order &&
        !state.uncertain &&
        !['DELIVERED', 'CANCELLED'].includes(state.order.status)
      )
        update({ dialog: true, message: '' });
    },
    close() {
      if (!state.busy) update({ dialog: false });
    },
    async lookup(value = state.searchNumber) {
      if (state.busy) return;
      update({ searchNumber: value });
      if (!/^[1-9]\d*$/.test(value) || Number(value) > 2147483647) {
        update({ message: 'Introduce un número de pedido válido', order: null, dialog: false });
        return;
      }
      update({ busy: true, order: null, dialog: false, message: '' });
      try {
        const order = await api.lookup(Number(value));
        update({
          order,
          uncertain: false,
          message: order.status === 'CANCELLED' ? 'El pedido ya está cancelado' : '',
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
          message: 'Pedido cancelado correctamente',
        });
      } catch (error) {
        // All failed submissions require a fresh read; 5xx/network may have committed.
        update({
          order: null,
          dialog: false,
          uncertain: !(error instanceof OrdersApiError) || error.status >= 500,
          message: `${errorMessage(error)}. Consulta el pedido antes de intentar otra cancelación`,
        });
      } finally {
        update({ busy: false });
      }
    },
  };
}
