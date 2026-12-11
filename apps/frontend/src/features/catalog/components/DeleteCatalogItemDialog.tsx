import { useState, type ReactNode } from 'react';

import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { toApiError } from '../../../hooks/useRequest';
import { CATALOG_ERROR_CODES, CATALOG_MESSAGES, CATALOG_VIEW_MESSAGES } from '../catalog.constants';

const M = CATALOG_VIEW_MESSAGES.delete;
import type { Category, Product } from '../catalog.types';

export type CatalogDeleteTarget =
  { type: 'category'; category: Category } | { type: 'product'; product: Product };

type DeleteCatalogItemDialogProps = {
  target: CatalogDeleteTarget;
  onDeleteCategory: (categoryId: number) => Promise<void>;
  onDeleteProduct: (productId: string) => Promise<void>;
  onDeactivateProduct: (product: Product) => Promise<boolean>;
  onClose: () => void;
};

function getDialogDescription(target: CatalogDeleteTarget, blocked: boolean): ReactNode {
  if (target.type === 'category') {
    const { name } = target.category;
    return blocked ? (
      <>
        {M.categoryBlocked.before} <strong className="font-bold text-on-surface">{name}</strong>
        {M.categoryBlocked.after}
      </>
    ) : (
      <>
        {M.categoryQuestion.before} <strong className="font-bold text-on-surface">{name}</strong>
        {M.categoryQuestion.after}
      </>
    );
  }

  const { name, isActive } = target.product;

  if (!blocked) {
    return (
      <>
        {M.productQuestion.before} <strong className="font-bold text-on-surface">{name}</strong>
        {M.productQuestion.after}
      </>
    );
  }

  return isActive ? (
    <>
      <strong className="font-bold text-on-surface">{name}</strong>
      {M.productBlockedActive}
    </>
  ) : (
    <>
      <strong className="font-bold text-on-surface">{name}</strong>
      {M.productBlockedInactive}
    </>
  );
}

/**
 * Deletes a category without products or a product without orders. A product with orders is kept
 * for the history: if it is active, the dialog offers to deactivate it instead.
 */
export function DeleteCatalogItemDialog({
  target,
  onDeleteCategory,
  onDeleteProduct,
  onDeactivateProduct,
  onClose,
}: Readonly<DeleteCatalogItemDialogProps>) {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [blocked, setBlocked] = useState(false);

  const isBlockedActiveProduct = blocked && target.type === 'product' && target.product.isActive;
  const isInfoOnly = blocked && !isBlockedActiveProduct;

  const initialTitle = target.type === 'category' ? M.categoryTitle : M.productTitle;
  let confirmLabel: string = M.confirm;
  if (isBlockedActiveProduct) confirmLabel = M.deactivate;
  if (isInfoOnly) confirmLabel = M.understood;

  async function handleConfirm() {
    if (isInfoOnly) {
      onClose();
      return;
    }

    setError(null);
    setIsSubmitting(true);

    try {
      if (isBlockedActiveProduct) {
        const deactivated = await onDeactivateProduct(target.product);
        if (deactivated) onClose();
        return;
      }

      if (target.type === 'category') {
        await onDeleteCategory(target.category.id);
      } else {
        await onDeleteProduct(target.product.id);
      }

      onClose();
    } catch (err) {
      const fallback =
        target.type === 'category'
          ? CATALOG_MESSAGES.categoryDeleteFailed
          : CATALOG_MESSAGES.productDeleteFailed;
      const apiError = toApiError(err, fallback);

      const isBlockedCode =
        apiError.code === CATALOG_ERROR_CODES.categoryHasProducts ||
        apiError.code === CATALOG_ERROR_CODES.productHasOrderItems;

      if (isBlockedCode) {
        setBlocked(true);
        return;
      }

      setError(apiError.message);
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <ConfirmDialog
      title={blocked ? M.blockedTitle : initialTitle}
      description={getDialogDescription(target, blocked)}
      confirmLabel={confirmLabel}
      variant={isInfoOnly ? 'primary' : 'danger'}
      isConfirming={isSubmitting}
      error={error}
      onConfirm={() => void handleConfirm()}
      onClose={() => {
        if (!isSubmitting) onClose();
      }}
    />
  );
}
