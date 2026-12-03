import { useState, type ReactNode } from 'react';

import { ConfirmDialog } from '../../../components/ui/ConfirmDialog';
import { toApiError } from '../../../hooks/useRequest';
import { CATALOG_ERROR_CODES, CATALOG_MESSAGES } from '../catalog.constants';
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
        La categoría <strong className="font-bold text-on-surface">{name}</strong> aún tiene
        productos asociados. Mueve o elimina sus productos primero para poder borrarla.
      </>
    ) : (
      <>
        ¿Eliminar permanentemente la categoría{' '}
        <strong className="font-bold text-on-surface">{name}</strong>? Esta acción solo es posible
        si no tiene productos asociados y no se puede deshacer.
      </>
    );
  }

  const { name, isActive } = target.product;

  if (!blocked) {
    return (
      <>
        ¿Eliminar permanentemente <strong className="font-bold text-on-surface">{name}</strong>?
        Esta acción solo es posible si el producto no tiene historial de pedidos y no se puede
        deshacer.
      </>
    );
  }

  return isActive ? (
    <>
      <strong className="font-bold text-on-surface">{name}</strong> ya tiene historial de pedidos y
      no se puede eliminar. ¿Deseas desactivarlo para ocultarlo del menú?
    </>
  ) : (
    <>
      <strong className="font-bold text-on-surface">{name}</strong> ya tiene historial de pedidos y
      debe conservarse en el registro. Ya se encuentra inactivo y oculto del menú.
    </>
  );
}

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

  const initialTitle = target.type === 'category' ? 'Eliminar categoría' : 'Eliminar producto';
  let confirmLabel = 'Eliminar';
  if (isBlockedActiveProduct) confirmLabel = 'Desactivar producto';
  if (isInfoOnly) confirmLabel = 'Entendido';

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
      title={blocked ? 'No se puede eliminar' : initialTitle}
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
