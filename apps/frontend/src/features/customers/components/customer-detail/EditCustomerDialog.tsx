import { type SubmitEvent, useState } from 'react';

import { Button } from '../../../../components/ui/Button';
import { Dialog } from '../../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../../components/ui/FormField';
import { InlineAlert } from '../../../../components/ui/InlineAlert';
import {
  CUSTOMER_NAME_MAX_LENGTH,
  CUSTOMER_PHONE_RULES as R,
  CUSTOMER_REASON_MAX_LENGTH,
  EDIT_CUSTOMER_MESSAGES,
} from '../../customers.constants';
import type { UpdateCustomerInput } from '../../customers.types';
import {
  buildCustomerUpdate,
  parseCustomerPhone,
  validateCustomerPhone,
} from '../../customers.utils';

const M = EDIT_CUSTOMER_MESSAGES;
const DEFAULT_DIAL_CODE = R.defaultDialCode;

type EditCustomerDialogProps = {
  currentName: string | null;
  currentPhone: string;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (input: UpdateCustomerInput) => void;
};

/** Name, phone (country code + local number) and an optional reason for the change. */
export function EditCustomerDialog({
  currentName,
  currentPhone,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: Readonly<EditCustomerDialogProps>) {
  const initialPhone = parseCustomerPhone(currentPhone);

  const [name, setName] = useState(currentName ?? '');
  const [dialCode, setDialCode] = useState(initialPhone.dialCode);
  const [localNumber, setLocalNumber] = useState(initialPhone.localNumber);
  const [reason, setReason] = useState('');
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);

  const update = buildCustomerUpdate({
    currentName,
    currentPhone,
    name,
    dialCode,
    localNumber,
    reason,
  });
  const hasPhoneChanged = update?.phone !== undefined;

  const handleClose = () => {
    if (!isSubmitting) onClose();
  };

  const handleDialCodeChange = (rawValue: string) => {
    const nextCode = rawValue.replace(/\D/g, '').slice(0, R.maxDialCodeDigits);
    setDialCode(nextCode);

    if (nextCode === DEFAULT_DIAL_CODE && localNumber.length > R.colombiaLocalDigits) {
      setLocalNumber(localNumber.slice(0, R.colombiaLocalDigits));
    }

    if (phoneError) setPhoneError(undefined);
  };

  const handleLocalNumberChange = (rawValue: string) => {
    const maxDigits = dialCode === DEFAULT_DIAL_CODE ? R.colombiaLocalDigits : R.maxLocalDigits;
    const onlyNumbers = rawValue.replace(/\D/g, '').slice(0, maxDigits);
    setLocalNumber(onlyNumbers);

    if (phoneError) setPhoneError(undefined);
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!update || isSubmitting) return;

    if (hasPhoneChanged) {
      const validationError = validateCustomerPhone(dialCode, localNumber);
      if (validationError) {
        setPhoneError(validationError);
        return;
      }
    }

    onConfirm(update);
  };

  return (
    <Dialog title={M.title} size="md" onClose={handleClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <InlineAlert message={error} />}

        <FormField id="edit-customer-name" label={M.name}>
          {(aria) => (
            <input
              id="edit-customer-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={CUSTOMER_NAME_MAX_LENGTH}
              placeholder={M.namePlaceholder}
              disabled={isSubmitting}
              className={FORM_CONTROL_CLASS}
              {...aria}
            />
          )}
        </FormField>

        <FormField
          id="edit-customer-phone"
          label={M.phone}
          error={phoneError}
          hint={hasPhoneChanged ? M.phoneChangedHint : undefined}
        >
          {(aria) => (
            <div className="flex overflow-hidden rounded-xl border border-surface-variant/40 bg-surface-container-lowest shadow-sm focus-within:border-primary focus-within:ring-1 focus-within:ring-primary">
              <div className="flex items-center border-r border-surface-variant/30 bg-surface-container-high/50 pl-2.5 pr-1">
                <span
                  aria-hidden="true"
                  className="select-none text-sm font-bold text-on-surface-variant/70"
                >
                  +
                </span>
                <input
                  type="tel"
                  inputMode="numeric"
                  aria-label={M.dialCodeLabel}
                  maxLength={R.maxDialCodeDigits}
                  value={dialCode}
                  onChange={(e) => handleDialCodeChange(e.target.value)}
                  placeholder={DEFAULT_DIAL_CODE}
                  disabled={isSubmitting}
                  className="w-9 bg-transparent py-2.5 text-base font-bold text-on-surface focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 lg:text-sm"
                />
              </div>

              <input
                id="edit-customer-phone"
                type="tel"
                inputMode="numeric"
                required
                value={localNumber}
                onChange={(e) => handleLocalNumberChange(e.target.value)}
                placeholder={
                  dialCode === DEFAULT_DIAL_CODE ? M.colombianPlaceholder : M.localNumberPlaceholder
                }
                disabled={isSubmitting}
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base tabular-nums text-on-surface focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 lg:text-sm"
                {...aria}
              />
            </div>
          )}
        </FormField>

        <FormField id="edit-customer-reason" label={M.reason}>
          {(aria) => (
            <input
              id="edit-customer-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={CUSTOMER_REASON_MAX_LENGTH}
              placeholder={M.reasonPlaceholder}
              disabled={isSubmitting}
              className={FORM_CONTROL_CLASS}
              {...aria}
            />
          )}
        </FormField>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            {M.cancel}
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!update || !localNumber || isSubmitting}
          >
            {isSubmitting ? M.saving : M.save}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
