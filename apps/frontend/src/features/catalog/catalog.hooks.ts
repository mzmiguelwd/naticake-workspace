import { useCallback, useEffect, useState } from 'react';

import { catalogApi } from './catalog.api';
import { CATALOG_MESSAGES, CATALOG_VIEW_MESSAGES } from './catalog.constants';
import { getErrorMessage } from './catalog.forms';
import type { Category, CategoryPayload, Product, ProductPayload } from './catalog.types';
import { toast } from '../../lib/toast.store';

const bySortOrder = (a: Category, b: Category) => a.sortOrder - b.sortOrder;

/**
 * Loads the catalog and exposes its mutations.
 * `save*` and `remove*` rethrow so dialogs can display the error; `toggleProduct` sets `error` for the page.
 */
export function useCatalog() {
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState(0);

  const reload = useCallback(() => {
    setLoading(true);
    setError(null);
    setReloadKey((key) => key + 1);
  }, []);

  useEffect(() => {
    let active = true;

    void Promise.all([catalogApi.listCategories(), catalogApi.listProducts()])
      .then(([categoryData, productData]) => {
        if (!active) return;
        setCategories(categoryData);
        setProducts(productData);
      })
      .catch((err: unknown) => {
        if (active) setError(getErrorMessage(err, CATALOG_MESSAGES.loadFailed));
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [reloadKey]);

  const saveCategory = async (editing: Category | null, payload: CategoryPayload) => {
    if (editing) {
      const updated = await catalogApi.updateCategory(editing.id, payload);
      setCategories((current) =>
        current
          .map((category) => (category.id === updated.id ? updated : category))
          .sort(bySortOrder),
      );
      toast.success(CATALOG_VIEW_MESSAGES.toasts.categoryUpdated);
    } else {
      const nextSortOrder =
        categories.length > 0 ? Math.max(...categories.map((c) => c.sortOrder)) + 1 : 0;
      const created = await catalogApi.createCategory({ ...payload, sortOrder: nextSortOrder });
      setCategories((current) => [...current, created].sort(bySortOrder));
      toast.success(CATALOG_VIEW_MESSAGES.toasts.categoryCreated);
    }
  };

  const reorderCategories = async (orderedIds: number[]) => {
    const byId = new Map(categories.map((category) => [category.id, category]));
    const updates = orderedIds
      .map((id, index) => ({ category: byId.get(id), sortOrder: index }))
      .filter(
        (entry): entry is { category: Category; sortOrder: number } =>
          entry.category !== undefined && entry.category.sortOrder !== entry.sortOrder,
      );

    if (updates.length === 0) return;

    const updatedList = await Promise.all(
      updates.map(({ category, sortOrder }) =>
        catalogApi.updateCategory(category.id, { name: category.name, sortOrder }),
      ),
    );

    const updatedById = new Map(updatedList.map((category) => [category.id, category]));
    setCategories((current) =>
      current.map((category) => updatedById.get(category.id) ?? category).sort(bySortOrder),
    );
    toast.success(CATALOG_VIEW_MESSAGES.toasts.categoriesReordered);
  };

  const saveProduct = async (editing: Product | null, payload: ProductPayload) => {
    if (editing) {
      const updated = await catalogApi.updateProduct(editing.id, payload);
      setProducts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      toast.success(CATALOG_VIEW_MESSAGES.toasts.productUpdated);
    } else {
      const created = await catalogApi.createProduct(payload);
      setProducts((current) => [...current, created]);
      toast.success(CATALOG_VIEW_MESSAGES.toasts.productCreated);
    }
  };

  const removeCategory = async (categoryId: number) => {
    await catalogApi.deleteCategory(categoryId);
    setCategories((current) => current.filter((category) => category.id !== categoryId));
    setProducts((current) => current.filter((product) => product.categoryId !== categoryId));
    toast.success(CATALOG_VIEW_MESSAGES.toasts.categoryDeleted);
  };

  const removeProduct = async (productId: string) => {
    await catalogApi.deleteProduct(productId);
    setProducts((current) => current.filter((product) => product.id !== productId));
    toast.success(CATALOG_VIEW_MESSAGES.toasts.productDeleted);
  };

  const toggleProduct = async (product: Product): Promise<boolean> => {
    try {
      const updated = await catalogApi.updateProduct(product.id, { isActive: !product.isActive });
      setProducts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      toast.success(
        updated.isActive
          ? CATALOG_VIEW_MESSAGES.toasts.productActivated
          : CATALOG_VIEW_MESSAGES.toasts.productDeactivated,
      );
      return true;
    } catch (err) {
      toast.error(getErrorMessage(err, CATALOG_MESSAGES.productToggleFailed));
      return false;
    }
  };

  return {
    categories,
    products,
    loading,
    error,
    reload,
    saveCategory,
    reorderCategories,
    saveProduct,
    removeCategory,
    removeProduct,
    toggleProduct,
  };
}
