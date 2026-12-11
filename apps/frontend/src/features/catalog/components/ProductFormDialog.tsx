import { useState, type SubmitEvent } from 'react';

import { Button } from '../../../components/ui/Button';
import { Dialog } from '../../../components/ui/Dialog';
import { FORM_CONTROL_CLASS, FormField } from '../../../components/ui/FormField';
import { InlineAlert } from '../../../components/ui/InlineAlert';
import {
  CATALOG_MESSAGES,
  CATALOG_VIEW_MESSAGES,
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
} from '../catalog.forms';
import type { Category, Product, ProductPayload } from '../catalog.types';
import { ProductImageField } from './ProductImageField';
import { CURRENCY_SYMBOL } from '../../../utils/currency';

type ProductFormDialogProps = {
  /** `null` creates a new product. */
  product: Product | null;
  categories: Category[];
  /** Category preselected when creating from a category section. */
  initialCategoryId: number | undefined;
  onSave: (payload: ProductPayload) => Promise<void>;
  onClose: () => void;
};

const F = CATALOG_VIEW_MESSAGES.form;

/** Create or edit a product: name, description, price, preparation time, category, photo. */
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
    <Dialog title={product ? F.editProductTitle : F.newProductTitle} size="lg" onClose={onClose}>
      <form noValidate onSubmit={(event) => void handleSubmit(event)} className="space-y-4">
        <FormField id="product-name" label={F.name}>
          {(aria) => (
            <input
              id="product-name"
              {...aria}
              value={form.name}
              onChange={(event) => setField('name', event.target.value)}
              disabled={submitting}
              className={`${FORM_CONTROL_CLASS} text-base`}
              placeholder={F.productPlaceholder}
            />
          )}
        </FormField>

        <FormField id="product-description" label={F.description}>
          {(aria) => (
            <textarea
              id="product-description"
              {...aria}
              value={form.description}
              onChange={(event) => setField('description', event.target.value)}
              disabled={submitting}
              className={`${FORM_CONTROL_CLASS} min-h-20 text-base`}
              placeholder={F.descriptionPlaceholder}
            />
          )}
        </FormField>

        <div className="grid grid-cols-2 gap-3">
          <FormField id="product-price" label={F.price}>
            {(aria) => (
              <div className="relative">
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 font-medium text-on-surface-variant"
                >
                  {CURRENCY_SYMBOL}
                </span>
                <input
                  id="product-price"
                  type="number"
                  inputMode="numeric"
                  min={PRODUCT_MIN_PRICE}
                  step="1"
                  {...aria}
                  value={form.price}
                  onChange={(event) => setField('price', event.target.value)}
                  onBlur={() => setField('price', formatPriceInput(form.price))}
                  disabled={submitting}
                  className={`${FORM_CONTROL_CLASS} pl-8 text-base font-bold tabular-nums`}
                  placeholder={F.pricePlaceholder}
                />
              </div>
            )}
          </FormField>

          <FormField id="product-prep-time" label={F.prepTime}>
            {(aria) => (
              <input
                id="product-prep-time"
                type="number"
                inputMode="numeric"
                min={PREP_TIME_MIN_MINUTES}
                max={PREP_TIME_MAX_MINUTES}
                {...aria}
                value={form.prepTimeMinutes}
                onChange={(event) => setField('prepTimeMinutes', event.target.value)}
                disabled={submitting}
                className={`${FORM_CONTROL_CLASS} text-base`}
                placeholder={F.prepTimePlaceholder}
              />
            )}
          </FormField>
        </div>

        <FormField id="product-category" label={F.category}>
          {(aria) => (
            <select
              id="product-category"
              {...aria}
              value={form.categoryId}
              onChange={(event) => setField('categoryId', event.target.value)}
              disabled={submitting}
              className={`${FORM_CONTROL_CLASS} text-base`}
            >
              <option value="">{F.pickCategory}</option>
              {categories.map((category) => (
                <option key={category.id} value={category.id}>
                  {category.name}
                </option>
              ))}
            </select>
          )}
        </FormField>

        <div className="flex items-center justify-between gap-3 rounded-xl border border-surface-variant/30 bg-surface-container-lowest px-3.5 py-2.5">
          <div>
            <p className="text-sm font-medium text-on-surface">{F.active}</p>
            <p className="text-xs text-on-surface-variant">{F.activeHint}</p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={form.isActive}
            aria-label={F.active}
            disabled={submitting}
            onClick={() => setField('isActive', !form.isActive)}
            className={`relative inline-flex h-7 w-12 shrink-0 cursor-pointer items-center rounded-full transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary/40 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-50 ${
              form.isActive ? 'bg-primary' : 'bg-on-surface-variant/35'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 rounded-full bg-white shadow-sm transition-transform ${
                form.isActive ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <ProductImageField
          imageData={form.imageData}
          imageUrl={form.imageUrl}
          disabled={submitting}
          onSelect={(dataUrl) => {
            setError(null);
            setForm((current) => ({ ...current, imageData: dataUrl, imageUrl: '' }));
          }}
          onError={setError}
        />

        {error && <InlineAlert message={error} />}

        <div className="flex justify-end gap-2.5 border-t border-surface-variant/20 pt-4">
          <Button variant="secondary" onClick={onClose} disabled={submitting}>
            {F.cancel}
          </Button>
          <Button type="submit" isLoading={submitting} loadingText={F.saving}>
            {product ? F.save : F.createProduct}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
