import { useState, type SubmitEvent } from 'react';
import { X } from 'lucide-react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { UI_MESSAGES } from '../../../components/ui/ui.messages';
import { apiErrorMessage } from '../../../lib/api-error';
import { toast } from '../../../lib/toast.store';
import { transferPaymentsApi } from '../transfer-payments.api';
import {
  PROOF_LIMITS,
  PROOFS_MESSAGES as M,
  REJECT_REASON_SUGGESTIONS,
} from '../transfer-payments.constants';
import type { PendingProof } from '../transfer-payments.types';
import { isValidRejectReason } from '../transfer-payments.utils';

interface RejectProofDialogProps {
  proof: PendingProof;
  orderLabel: string;
  onClose: () => void;
  onDone: () => void;
}

/** The reason goes to the customer by WhatsApp, with a fresh window to send another proof. */
export function RejectProofDialog({
  proof,
  orderLabel,
  onClose,
  onDone,
}: Readonly<RejectProofDialogProps>) {
  const [reason, setReason] = useState('');
  const [touched, setTouched] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const isValid = isValidRejectReason(reason);

  const handleClose = () => {
    if (!submitting) onClose();
  };

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setTouched(true);
    if (!isValid) return;
    setSubmitting(true);
    setError(null);
    try {
      await transferPaymentsApi.reject(proof.id, reason.trim());
      toast.success(M.rejected(orderLabel));
      onDone();
    } catch (err) {
      setError(apiErrorMessage(err, M.rejectFailed));
      setSubmitting(false);
    }
  };

  return (
    <Dialog title={M.rejectTitle(orderLabel)} onClose={handleClose}>
      <form
        noValidate
        onSubmit={(event) => void handleSubmit(event)}
        className="flex flex-col gap-4"
      >
        <p className="text-sm leading-relaxed text-on-surface-variant">{M.rejectHint}</p>

        <div className="flex flex-wrap gap-2">
          {REJECT_REASON_SUGGESTIONS.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              disabled={submitting}
              onClick={() => setReason(suggestion)}
              className={`rounded-full border px-3 py-1.5 text-left text-xs font-semibold transition-colors ${
                reason === suggestion
                  ? 'border-primary bg-primary/10 text-primary'
                  : 'border-surface-variant/40 text-on-surface-variant hover:bg-surface-container-low'
              }`}
            >
              {suggestion}
            </button>
          ))}
        </div>

        <FormField
          id="reject-reason"
          label={M.reason}
          error={touched && !isValid ? M.reasonInvalid : undefined}
        >
          {(aria) => (
            <textarea
              id="reject-reason"
              rows={3}
              maxLength={PROOF_LIMITS.rejectReasonMax}
              value={reason}
              disabled={submitting}
              onChange={(event) => setReason(event.target.value)}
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
            variant="danger"
            icon={X}
            isLoading={submitting}
            loadingText={M.rejecting}
          >
            {M.reject}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
