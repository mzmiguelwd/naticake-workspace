import { useState, type SubmitEvent } from 'react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { toApiError } from '../../../hooks/useRequest';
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
      setError(toApiError(err, 'No se pudo guardar el combo.').message);
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleClose = () => {
    if (!isSubmitting) onClose();
  };

  return (
    <Dialog title={isEditing ? 'Editar combo' : 'Nuevo combo'} onClose={handleClose}>
      <form onSubmit={(e) => void handleSubmit(e)} className="space-y-4">
        <FormField id="combo-name" label="Nombre del combo *">
          {(aria) => (
            <input
              id="combo-name"
              type="text"
              required
              maxLength={80}
              {...aria}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ej. Combo galleta + granizado"
              className={`${FORM_CONTROL_CLASS} text-base`}
            />
          )}
        </FormField>

        <FormField id="combo-discount" label="Descuento que aplica *">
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
                min={100}
                max={1000000}
                step={100}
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
              {...aria}
              value={description}
              onChange={(e) => setDescription(e.target.value)}
              placeholder="Ej. Aplica para cualquier sabor de galleta y bebida"
              className={`${FORM_CONTROL_CLASS} text-base`}
            />
          )}
        </FormField>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-surface-variant/30 bg-surface-container-low/50 px-3.5 py-3">
          <div>
            <p className="text-sm font-bold text-on-surface">Combo activo</p>
            <p className="text-xs text-on-surface-variant">
              Solo los combos activos aparecen en Caja.
            </p>
          </div>
          <input
            type="checkbox"
            checked={isActive}
            onChange={(e) => setIsActive(e.target.checked)}
            className="h-5 w-5 accent-primary"
          />
        </label>

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2 pt-2">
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
