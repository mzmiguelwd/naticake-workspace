import { useState, type SubmitEvent } from 'react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../hooks/useRequest';
import { apiErrorSummary } from '../../../lib/api-error';
import { combosApi } from '../combos.api';
import type { ComboItem } from '../combos.types';

interface ComboFormDialogProps {
  combo: ComboItem | null;
  onClose: () => void;
  onSaved: () => void;
}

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

    const trimmedName = name.trim();
    const numericDiscount = Number(discountAmount);

    if (trimmedName.length < 2) {
      setError('El nombre debe tener al menos 2 caracteres.');
      return;
    }

    if (!Number.isFinite(numericDiscount) || numericDiscount <= 0) {
      setError('Ingresa un valor de descuento mayor a cero.');
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        name: trimmedName,
        description: description.trim() || null,
        discountAmount: numericDiscount,
        isActive,
      };

      if (isEditing) {
        await combosApi.update(combo.id, payload);
      } else {
        await combosApi.create(payload);
      }

      onSaved();
      onClose();
    } catch (err: unknown) {
      setError(apiErrorSummary(toApiError(err, 'No se pudo guardar el combo.')));
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) onClose();
  };

  return (
    <Dialog title={isEditing ? 'Editar combo' : 'Nuevo combo'} onClose={handleClose}>
      <form noValidate onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <FormField id="combo-name" label="Nombre del combo">
          {(aria) => (
            <input
              id="combo-name"
              type="text"
              required
              maxLength={80}
              disabled={isSubmitting}
              {...aria}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Combo galleta + granizado"
              className={`${FORM_CONTROL_CLASS} text-base`}
            />
          )}
        </FormField>

        <FormField id="combo-discount" label="Descuento (COP)">
          {(aria) => (
            <div className="relative">
              <span
                aria-hidden="true"
                className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-medium text-on-surface-variant"
              >
                $
              </span>
              <input
                id="combo-discount"
                type="number"
                inputMode="numeric"
                required
                min={1}
                max={1000000}
                step={100}
                disabled={isSubmitting}
                {...aria}
                value={discountAmount}
                onChange={(e) => setDiscountAmount(e.target.value)}
                placeholder="1000"
                className={`${FORM_CONTROL_CLASS} pl-8 text-base font-bold tabular-nums`}
              />
            </div>
          )}
        </FormField>

        <FormField id="combo-description" label="Descripción (opcional)">
          {(aria) => (
            <input
              id="combo-description"
              type="text"
              maxLength={200}
              disabled={isSubmitting}
              {...aria}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Aplica para cualquier sabor de galleta y bebida"
              className={`${FORM_CONTROL_CLASS} text-base`}
            />
          )}
        </FormField>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3.5 py-2.5">
          <div>
            <p className="text-sm font-medium text-on-surface">Combo activo</p>
            <p className="text-xs text-on-surface-variant">
              Solo los combos activos aparecen en caja.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isActive}
            aria-label="Combo activo"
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
            Cancelar
          </Button>
          <Button type="submit" isLoading={isSubmitting} loadingText="Guardando…">
            {isEditing ? 'Guardar cambios' : 'Crear combo'}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
