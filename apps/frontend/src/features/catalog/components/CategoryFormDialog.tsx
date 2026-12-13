import { useState, type SubmitEvent } from 'react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import { CATALOG_MESSAGES, CATALOG_VIEW_MESSAGES } from '../catalog.constants';
import {
  buildCategoryPayload,
  categoryToForm,
  emptyCategoryForm,
  getErrorMessage,
  type CategoryForm,
} from '../catalog.forms';
import type { Category, CategoryPayload } from '../catalog.types';

type CategoryFormDialogProps = {
  /** `null` creates a new category. */
  category: Category | null;
  onSave: (payload: CategoryPayload) => Promise<void>;
  onClose: () => void;
};

const F = CATALOG_VIEW_MESSAGES.form;

/** Create or rename a category. */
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
    <Dialog title={category ? F.editCategoryTitle : F.newCategoryTitle} onClose={onClose}>
      <form onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        <FormField id="category-name" label={F.name}>
          {(aria) => (
            <input
              id="category-name"
              {...aria}
              value={form.name}
              onChange={(event) => setField('name', event.target.value)}
              required
              disabled={submitting}
              className={`${FORM_CONTROL_CLASS} text-base`}
              placeholder={F.categoryPlaceholder}
            />
          )}
        </FormField>

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {F.cancel}
          </Button>
          <Button type="submit" isLoading={submitting} loadingText={F.saving}>
            {category ? F.save : F.createCategory}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
