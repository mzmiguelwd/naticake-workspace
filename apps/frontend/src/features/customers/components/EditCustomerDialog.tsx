import { type SubmitEvent, useState } from 'react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import type { UpdateCustomerInput } from '../customers.types';

const DEFAULT_DIAL_CODE = '57';
const MAX_DIAL_CODE_DIGITS = 4;
const COLOMBIA_LOCAL_DIGITS = 10;
const MAX_LOCAL_DIGITS = 14;
const MIN_E164_DIGITS = 7;
const MAX_E164_DIGITS = 15;
const MAX_CUSTOMER_NAME_LENGTH = 120;

type EditCustomerDialogProps = {
  currentName: string | null;
  currentPhone: string;
  isSubmitting: boolean;
  error: string | null;
  onClose: () => void;
  onConfirm: (input: UpdateCustomerInput) => void;
};

function parseInitialPhone(rawPhone: string): { dialCode: string; localNumber: string } {
  const digits = rawPhone.replace(/\D/g, '');

  if (
    digits.startsWith(DEFAULT_DIAL_CODE) &&
    digits.length === DEFAULT_DIAL_CODE.length + COLOMBIA_LOCAL_DIGITS
  ) {
    return { dialCode: DEFAULT_DIAL_CODE, localNumber: digits.slice(DEFAULT_DIAL_CODE.length) };
  }

  if (digits.startsWith('1') && digits.length === 11) {
    return { dialCode: '1', localNumber: digits.slice(1) };
  }

  return { dialCode: '', localNumber: digits };
}

function validatePhone(dialCode: string, localNumber: string): string | undefined {
  if (!localNumber) return 'Ingresa un número de teléfono.';

  if (dialCode === DEFAULT_DIAL_CODE && localNumber.length !== COLOMBIA_LOCAL_DIGITS) {
    return 'Los números de Colombia (+57) deben tener 10 dígitos.';
  }

  const totalDigits = dialCode.length + localNumber.length;
  if (totalDigits < MIN_E164_DIGITS || totalDigits > MAX_E164_DIGITS) {
    return 'Ingresa un número válido con indicativo de país (entre 7 y 15 dígitos).';
  }

  return undefined;
}

export function EditCustomerDialog({
  currentName,
  currentPhone,
  isSubmitting,
  error,
  onClose,
  onConfirm,
}: Readonly<EditCustomerDialogProps>) {
  const initialPhone = parseInitialPhone(currentPhone);

  const [name, setName] = useState(currentName ?? '');
  const [dialCode, setDialCode] = useState(initialPhone.dialCode);
  const [localNumber, setLocalNumber] = useState(initialPhone.localNumber);
  const [reason, setReason] = useState('');
  const [phoneError, setPhoneError] = useState<string | undefined>(undefined);

  const normalizedCurrentPhone = currentPhone.replace(/\D/g, '');
  const nextPhoneDigits = `${dialCode}${localNumber}`;

  const normalizedName = name.trim() || null;
  const trimmedReason = reason.trim();

  const hasNameChanged = normalizedName !== currentName;
  const hasPhoneChanged = nextPhoneDigits !== normalizedCurrentPhone;
  const hasChanges = hasNameChanged || hasPhoneChanged;

  const handleClose = () => {
    if (!isSubmitting) onClose();
  };

  const handleDialCodeChange = (rawValue: string) => {
    const nextCode = rawValue.replace(/\D/g, '').slice(0, MAX_DIAL_CODE_DIGITS);
    setDialCode(nextCode);

    if (nextCode === DEFAULT_DIAL_CODE && localNumber.length > COLOMBIA_LOCAL_DIGITS) {
      setLocalNumber(localNumber.slice(0, COLOMBIA_LOCAL_DIGITS));
    }

    if (phoneError) setPhoneError(undefined);
  };

  const handleLocalNumberChange = (rawValue: string) => {
    const maxDigits = dialCode === DEFAULT_DIAL_CODE ? COLOMBIA_LOCAL_DIGITS : MAX_LOCAL_DIGITS;
    const onlyNumbers = rawValue.replace(/\D/g, '').slice(0, maxDigits);
    setLocalNumber(onlyNumbers);

    if (phoneError) setPhoneError(undefined);
  };

  const handleSubmit = (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!hasChanges || isSubmitting) return;

    if (hasPhoneChanged) {
      const validationError = validatePhone(dialCode, localNumber);
      if (validationError) {
        setPhoneError(validationError);
        return;
      }
    }

    const payload: UpdateCustomerInput = {};
    if (hasNameChanged) payload.name = normalizedName;
    if (hasPhoneChanged) payload.phone = nextPhoneDigits;
    if (trimmedReason) payload.reason = trimmedReason;

    onConfirm(payload);
  };

  return (
    <Dialog title="Editar cliente" size="md" onClose={handleClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        {error && <InlineAlert message={error} />}

        <FormField id="edit-customer-name" label="Nombre">
          {(aria) => (
            <input
              id="edit-customer-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={MAX_CUSTOMER_NAME_LENGTH}
              placeholder="Ej. María Gómez"
              disabled={isSubmitting}
              className={FORM_CONTROL_CLASS}
              {...aria}
            />
          )}
        </FormField>

        <FormField
          id="edit-customer-phone"
          label="Teléfono *"
          error={phoneError}
          hint={
            hasPhoneChanged
              ? 'El nuevo número se actualizará automáticamente en todos sus pedidos asociados.'
              : undefined
          }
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
                  aria-label="Indicativo de país"
                  maxLength={MAX_DIAL_CODE_DIGITS}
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
                placeholder={dialCode === DEFAULT_DIAL_CODE ? '300 123 4567' : 'Número local'}
                disabled={isSubmitting}
                className="min-w-0 flex-1 bg-transparent px-3 py-2.5 text-base tabular-nums text-on-surface focus:outline-none disabled:cursor-not-allowed disabled:opacity-60 lg:text-sm"
                {...aria}
              />
            </div>
          )}
        </FormField>

        <FormField id="edit-customer-reason" label="Motivo del cambio (opcional)">
          {(aria) => (
            <input
              id="edit-customer-reason"
              type="text"
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              maxLength={300}
              placeholder="Ej. Corrección de dígito en caja"
              disabled={isSubmitting}
              className={FORM_CONTROL_CLASS}
              {...aria}
            />
          )}
        </FormField>

        <div className="flex flex-col-reverse gap-2 pt-2 sm:flex-row sm:justify-end">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            Cancelar
          </Button>
          <Button
            type="submit"
            variant="primary"
            disabled={!hasChanges || !localNumber || isSubmitting}
          >
            {isSubmitting ? 'Guardando...' : 'Guardar cambios'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
