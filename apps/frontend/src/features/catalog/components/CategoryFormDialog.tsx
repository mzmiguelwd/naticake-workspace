import { useState, type SubmitEvent } from 'react';

import { CATALOG_MESSAGES, FIELD_INPUT_CLASS } from '../catalog.constants';
import {
  buildCategoryPayload,
  categoryToForm,
  emptyCategoryForm,
  getErrorMessage,
  type CategoryForm,
  type CategoryPayload,
} from '../catalog.forms';
import type { Category } from '../catalog.types';
import { CatalogDialog, CatalogDialogActions } from './CatalogDialog';
import { CatalogField } from './CatalogField';

type CategoryFormDialogProps = {
  /** `null` creates a new category. */
  category: Category | null;
  onSave: (payload: CategoryPayload) => Promise<void>;
  onClose: () => void;
};

export function CategoryFormDialog({
  category,
  onSave,
  onClose,
}: Readonly<CategoryFormDialogProps>) {
  const [form, setForm] = useState<CategoryForm>(() =>
    category ? categoryToForm(category) : emptyCategoryForm(),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setField = <K extends keyof CategoryForm>(key: K, value: CategoryForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await onSave(buildCategoryPayload(form));
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, CATALOG_MESSAGES.categorySaveFailed));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CatalogDialog title={category ? 'Editar categoría' : 'Nueva categoría'} onClose={onClose}>
      <form onSubmit={handleSubmit} className="space-y-4">
        <CatalogField label="Nombre">
          <input
            value={form.name}
            onChange={(event) => setField('name', event.target.value)}
            className={FIELD_INPUT_CLASS}
            placeholder="Ej. Bebidas"
          />
        </CatalogField>

        <CatalogField label="Orden">
          <input
            type="number"
            value={form.sortOrder}
            onChange={(event) => setField('sortOrder', event.target.value)}
            className={FIELD_INPUT_CLASS}
          />
        </CatalogField>

        {error && (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        )}

        <CatalogDialogActions
          submitting={submitting}
          submitLabel={category ? 'Guardar' : 'Crear'}
          onCancel={onClose}
        />
      </form>
    </CatalogDialog>
  );
}
