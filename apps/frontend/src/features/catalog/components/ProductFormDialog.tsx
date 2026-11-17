import { useState, type SubmitEvent } from 'react';

import {
  CATALOG_MESSAGES,
  FIELD_INPUT_CLASS,
  PREP_TIME_MAX_MINUTES,
  PREP_TIME_MIN_MINUTES,
  PRODUCT_MIN_PRICE,
} from '../catalog.constants';
import {
  buildProductPayload,
  emptyProductForm,
  formatPriceInput,
  getErrorMessage,
  productToForm,
  type ProductForm,
  type ProductPayload,
} from '../catalog.forms';
import type { Category, Product } from '../catalog.types';
import { CatalogDialog, CatalogDialogActions } from './CatalogDialog';
import { CatalogField } from './CatalogField';
import { ProductImageField } from './ProductImageField';

type ProductFormDialogProps = {
  /** `null` creates a new product. */
  product: Product | null;
  categories: Category[];
  /** Category preselected when creating from a category section. */
  initialCategoryId: number | undefined;
  onSave: (payload: ProductPayload) => Promise<void>;
  onClose: () => void;
};

export function ProductFormDialog({
  product,
  categories,
  initialCategoryId,
  onSave,
  onClose,
}: Readonly<ProductFormDialogProps>) {
  const [form, setForm] = useState<ProductForm>(() =>
    product ? productToForm(product) : emptyProductForm(categories, initialCategoryId),
  );
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const setField = <K extends keyof ProductForm>(key: K, value: ProductForm[K]) =>
    setForm((current) => ({ ...current, [key]: value }));

  const handleSubmit = async (event: SubmitEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      await onSave(buildProductPayload(form));
      onClose();
    } catch (err) {
      setError(getErrorMessage(err, CATALOG_MESSAGES.productSaveFailed));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <CatalogDialog
      title={product ? 'Editar producto' : 'Nuevo producto'}
      size="lg"
      onClose={onClose}
    >
      <form noValidate onSubmit={handleSubmit} className="space-y-4">
        <CatalogField label="Nombre">
          <input
            value={form.name}
            onChange={(event) => setField('name', event.target.value)}
            className={FIELD_INPUT_CLASS}
            placeholder="Ej. Chocolate, Vainilla, Red Velvet"
          />
        </CatalogField>

        <CatalogField label="Descripción">
          <textarea
            value={form.description}
            onChange={(event) => setField('description', event.target.value)}
            className={`${FIELD_INPUT_CLASS} min-h-20`}
            placeholder="Descripción del producto"
          />
        </CatalogField>

        <div className="grid grid-cols-2 gap-3">
          <CatalogField label="Precio">
            <input
              type="number"
              min={PRODUCT_MIN_PRICE}
              step="1"
              value={form.price}
              onChange={(event) => setField('price', event.target.value)}
              onBlur={() => setField('price', formatPriceInput(form.price))}
              className={FIELD_INPUT_CLASS}
            />
          </CatalogField>
          <CatalogField label="Prep (min)">
            <input
              type="number"
              min={PREP_TIME_MIN_MINUTES}
              max={PREP_TIME_MAX_MINUTES}
              value={form.prepTimeMinutes}
              onChange={(event) => setField('prepTimeMinutes', event.target.value)}
              className={FIELD_INPUT_CLASS}
            />
          </CatalogField>
        </div>

        <CatalogField label="Categoría">
          <select
            value={form.categoryId}
            onChange={(event) => setField('categoryId', event.target.value)}
            className={FIELD_INPUT_CLASS}
          >
            <option value="">Selecciona una categoría</option>
            {categories.map((category) => (
              <option key={category.id} value={category.id}>
                {category.name}
              </option>
            ))}
          </select>
        </CatalogField>

        <div className="flex items-center justify-between rounded-xl border border-surface-variant bg-surface-container-lowest px-3 py-2.5">
          <span className="text-sm font-medium text-on-surface">Producto activo</span>
          <button
            type="button"
            role="switch"
            aria-checked={form.isActive}
            aria-label="Producto activo"
            onClick={() => setField('isActive', !form.isActive)}
            className={`relative inline-flex h-7 w-12 items-center rounded-full transition ${form.isActive ? 'bg-primary' : 'bg-surface-variant'}`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white transition ${form.isActive ? 'translate-x-6' : 'translate-x-1'}`}
            />
          </button>
        </div>

        <ProductImageField
          imageData={form.imageData}
          imageUrl={form.imageUrl}
          onSelect={(dataUrl) => {
            setError(null);
            setForm((current) => ({ ...current, imageData: dataUrl, imageUrl: '' }));
          }}
          onError={setError}
        />

        {error && (
          <p role="alert" className="text-sm text-error">
            {error}
          </p>
        )}

        <CatalogDialogActions
          submitting={submitting}
          submitLabel={product ? 'Guardar' : 'Crear'}
          onCancel={onClose}
        />
      </form>
    </CatalogDialog>
  );
}
