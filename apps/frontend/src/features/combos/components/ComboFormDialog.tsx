import { useState, type SubmitEvent } from 'react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../hooks/useRequest';
import { apiErrorSummary } from '../../../lib/api-error';
import { combosApi } from '../combos.api';
import { COMBO_LIMITS, COMBOS_MESSAGES } from '../combos.constants';
import type { ComboItem } from '../combos.types';
import { buildComboPayload, validateCombo } from '../combos.utils';
import { CURRENCY_SYMBOL } from '../../../utils/currency';

const M = COMBOS_MESSAGES.form;

interface ComboFormDialogProps {
  combo: ComboItem | null;
  onClose: () => void;
  onSaved: () => void;
}

/** Create or edit a combo: name, discount, description and whether caja offers it. */
export function ComboFormDialog({ combo, onClose, onSaved }: Readonly<ComboFormDialogProps>) {
  const isEditing = combo !== null;

  const [name, setName] = useState(combo?.name ?? '');
  const [description, setDescription] = useState(combo?.description ?? '');
  const [discountAmount, setDiscountAmount] = useState(combo ? String(combo.discountAmount) : '');
  const [isActive, setIsActive] = useState(combo?.isActive ?? true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setError(null);

    const values = { name, description, discountAmount, isActive };
    const validationError = validateCombo(values);
    if (validationError) {
      setError(validationError);
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = buildComboPayload(values);

      if (isEditing) {
        await combosApi.update(combo.id, payload);
      } else {
        await combosApi.create(payload);
      }

      onSaved();
      onClose();
    } catch (err: unknown) {
      setError(apiErrorSummary(toApiError(err, M.saveFailed)));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) onClose();
  };

  return (
    <Dialog title={isEditing ? M.editTitle : M.createTitle} onClose={handleClose}>
      <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <FormField id="combo-name" label={M.name}>
          {(aria) => (
            <input
              id="combo-name"
              type="text"
              required
              maxLength={COMBO_LIMITS.nameMax}
              disabled={isSubmitting}
              {...aria}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder={M.namePlaceholder}
              className={`${FORM_CONTROL_CLASS} text-base`}
            />
          )}
        </FormField>

        <FormField id="combo-discount" label={M.discount}>
          {(aria) => (
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-medium text-on-surface-variant"
              >
                {CURRENCY_SYMBOL}
              </span>
              <input
                id="combo-discount"
                type="number"
                inputMode="numeric"
                required
                min={COMBO_LIMITS.discountMin}
                max={COMBO_LIMITS.discountMax}
                step={COMBO_LIMITS.discountStep}
                disabled={isSubmitting}
                {...aria}
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                placeholder={M.discountPlaceholder}
                className={`${FORM_CONTROL_CLASS} pl-8 text-base font-bold tabular-nums`}
              />
            </div>
          )}
        </FormField>

        <FormField id="combo-description" label={M.description}>
          {(aria) => (
            <input
              id="combo-description"
              type="text"
              maxLength={COMBO_LIMITS.descriptionMax}
              disabled={isSubmitting}
              {...aria}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder={M.descriptionPlaceholder}
              className={`${FORM_CONTROL_CLASS} text-base`}
            />
          )}
        </FormField>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3.5 py-2.5">
          <div>
            <p className="text-sm font-medium text-on-surface">{M.active}</p>
            <p className="text-xs text-on-surface-variant">{M.activeHint}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            aria-label={M.active}
            disabled={isSubmitting}
            onClick={() => setIsActive((current) => !current)}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
              isActive ? 'bg-primary' : 'bg-on-surface-variant/35'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                isActive ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button type="button" variant="secondary" onClick={handleClose} disabled={isSubmitting}>
            {M.cancel}
          </Button>
          <Button type="submit" isLoading={isSubmitting} loadingText={M.saving}>
            {isEditing ? M.save : M.create}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
