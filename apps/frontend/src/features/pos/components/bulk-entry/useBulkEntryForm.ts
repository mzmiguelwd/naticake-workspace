import { type SubmitEvent, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import { toApiError } from '../../../../hooks/useRequest';
import { toast } from '../../../../lib/toast.store';
import { formatLocalDateTimeInput } from '../../../../utils/date';
import type { MenuProduct } from '../../../catalog/catalog.types';
import { useCombos } from '../../../combos/combos.hooks';
import { useEvents } from '../../../events/events.hooks';
import { ordersApi } from '../../../orders/orders.api';
import { POS_TAB_PARAM } from '../../pos.constants';
import { BULK_ENTRY_MESSAGES as M } from './bulk-entry.constants';
import { useBulkEntryStore } from './bulk-entry.store';
import {
  buildBulkOrderInput,
  buildEventOptions,
  bulkPayments,
  computeBulkTotals,
  selectBulkItems,
  validateBulkSubmission,
  validatePastRecordedAt,
} from './bulk-entry.utils';

/** State and submit of the Manual tab. The draft lives in a persisted store (survives tabs). */
export function useBulkEntryForm(products: MenuProduct[]) {
  const navigate = useNavigate();
  const { events: activeEvents } = useEvents(true);
  const { combos: activeCombos } = useCombos(true);
  const draft = useBulkEntryStore();

  const [isUnpaid, setIsUnpaid] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { setSelectedEventId } = draft;
  // Keep the selected event valid: fall back to the first active one.
  useEffect(() => {
    if (activeEvents.length === 0) return;
    const current = useBulkEntryStore.getState().selectedEventId;
    if (!activeEvents.some((item) => item.id === current)) setSelectedEventId(activeEvents[0].id);
  }, [activeEvents, setSelectedEventId]);

  const eventOptions = useMemo(() => buildEventOptions(activeEvents), [activeEvents]);
  const selection = useMemo(
    () => selectBulkItems(products, draft.quantities, activeCombos, draft.comboQuantities),
    [products, draft.quantities, activeCombos, draft.comboQuantities],
  );
  const totals = computeBulkTotals(selection, draft.discounts);
  const isPastDate = Boolean(draft.recordedAt);
  const hasDraft =
    totals.units > 0 ||
    selection.combos.length > 0 ||
    draft.recordedAt !== '' ||
    draft.discounts.length > 0 ||
    draft.notes !== '' ||
    draft.payments.length > 0;

  const reset = () => {
    draft.resetDraft();
    setIsUnpaid(false);
    setSubmitError(null);
  };

  const toggleDateMode = (past: boolean) => {
    setSubmitError(null);
    draft.setRecordedAt(past ? draft.recordedAt || formatLocalDateTimeInput(new Date()) : '');
  };

  const submit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitError(null);

    const dateError = isPastDate ? validatePastRecordedAt(draft.recordedAt) : null;
    const payments = bulkPayments(draft.payments, totals.total, isUnpaid);
    const totalPaid = isUnpaid ? totals.total : payments.reduce((sum, p) => sum + p.amount, 0);
    const error =
      dateError ??
      validateBulkSubmission({
        itemCount: selection.items.length,
        safeDiscount: totals.discount,
        subtotal: totals.subtotal,
        discountReason: totals.discountReason,
        total: totals.total,
        totalPaid,
      });
    if (error) {
      setSubmitError(error);
      return;
    }

    setIsSubmitting(true);
    try {
      const created = await ordersApi.create(
        buildBulkOrderInput({
          selection,
          eventId: draft.selectedEventId,
          notes: draft.notes,
          discounts: draft.discounts,
          recordedAt: draft.recordedAt,
          payments,
        }),
      );
      reset();
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
      toast.success(M.created(created.orderNumber), {
        action: {
          label: M.viewOrders,
          onClick: () => {
            void navigate(`/pos?${POS_TAB_PARAM}=orders`, { replace: true });
            window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
          },
        },
      });
    } catch (err: unknown) {
      setSubmitError(toApiError(err, M.createFailed).message);
    } finally {
      setIsSubmitting(false);
    }
  };

  return {
    draft,
    activeCombos,
    eventOptions,
    selection,
    totals,
    isPastDate,
    hasDraft,
    isUnpaid,
    setIsUnpaid,
    isSubmitting,
    submitError,
    toggleDateMode,
    reset,
    submit,
  };
}
