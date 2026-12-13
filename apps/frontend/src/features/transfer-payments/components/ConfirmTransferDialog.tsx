import { useState, type SubmitEvent } from 'react';
import { Check } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { UI_MESSAGES } from '../../../components/ui/ui.messages';
import { apiErrorMessage } from '../../../lib/api-error';
import { toast } from '../../../lib/toast.store';
import { formatAmount as formatNumber } from '../../../utils/currency';
import { formatAmount } from '../../orders/orders.utils';
import { transferPaymentsApi } from '../transfer-payments.api';
import { PROOF_LIMITS, TRANSFERS_MESSAGES as M } from '../transfer-payments.constants';
import type { TransferOrder } from '../transfer-payments.types';
import { parseConfirmAmount } from '../transfer-payments.utils';

interface ConfirmTransferDialogProps {
  order: TransferOrder;
  orderLabel: string;
  onClose: () => void;
  onDone: () => void;
}

/** Staff confirm the money they saw in the bank: the balance by default, or less (partial). */
export function ConfirmTransferDialog({
  order,
  orderLabel,
  onClose,
  onDone,
}: Readonly<ConfirmTransferDialogProps>) {
  const balance = order.balance;
  // Shown with thousands separators, as people read COP; the parser accepts either form.
  const [amountText, setAmountText] = useState(
    formatNumber(Math.min(order.proofs[0]?.amount ?? balance, balance)),
  );
  const [reference, setReference] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const amount = parseConfirmAmount(amountText, balance);

  const handleClose = () => {
    if (!submitting) onClose();
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (amount === null) return;
    setSubmitting(true);
    setError(null);
    try {
      await transferPaymentsApi.confirm(order.orderId, {
        amount,
        reference: reference.trim() || undefined,
      });
      toast.success(M.confirmed(orderLabel));
      onDone();
    } catch (err) {
      setError(apiErrorMessage(err, M.confirmFailed));
      setSubmitting(false);
    }
  };

  return (
    <Dialog title={M.confirmTitle(orderLabel)} onClose={handleClose}>
      <form
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-4"
      >
        <p className="text-sm leading-relaxed text-on-surface-variant">{M.confirmCheck}</p>
        <p className="rounded-xl bg-surface-container-low px-3.5 py-2.5 text-sm font-bold tabular-nums text-on-surface">
          {M.orderBalance(formatAmount(balance))}
        </p>

        <FormField
          id="proof-amount"
          label={M.amount}
          error={amount === null ? M.amountInvalid(formatAmount(balance)) : undefined}
        >
          {(aria) => (
            <input
              id="proof-amount"
              inputMode="decimal"
              autoComplete="off"
              value={amountText}
              disabled={submitting}
              onChange={(event) => setAmountText(event.target.value)}
              className={`${FORM_CONTROL_CLASS} tabular-nums`}
              {...aria}
            />
          )}
        </FormField>

        <FormField id="proof-reference" label={M.reference}>
          {(aria) => (
            <input
              id="proof-reference"
              autoComplete="off"
              maxLength={PROOF_LIMITS.referenceMax}
              value={reference}
              placeholder={M.referencePlaceholder}
              disabled={submitting}
              onChange={(event) => setReference(event.target.value)}
              className={FORM_CONTROL_CLASS}
              {...aria}
            />
          )}
        </FormField>

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button variant="secondary" onClick={handleClose} disabled={submitting}>
            {UI_MESSAGES.cancel}
          </Button>
          <Button
            type="submit"
            icon={Check}
            disabled={amount === null}
            isLoading={submitting}
            loadingText={M.confirming}
          >
            {M.confirm}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
