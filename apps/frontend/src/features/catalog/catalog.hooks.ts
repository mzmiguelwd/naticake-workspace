import { useCallback, useEffect, useState } from 'react';

import { catalogApi } from './catalog.api';
import { CATALOG_MESSAGES } from './catalog.constants';
import { getErrorMessage } from './catalog.forms';
import type { Category, CategoryPayload, Product, ProductPayload } from './catalog.types';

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
    } else {
      const created = await catalogApi.createCategory(payload);
      setCategories((current) => [...current, created].sort(bySortOrder));
    }
  };

  const saveProduct = async (editing: Product | null, payload: ProductPayload) => {
    if (editing) {
      const updated = await catalogApi.updateProduct(editing.id, payload);
      setProducts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } else {
      const created = await catalogApi.createProduct(payload);
      setProducts((current) => [...current, created]);
    }
  };

  const removeCategory = async (categoryId: number) => {
    await catalogApi.deleteCategory(categoryId);
    setCategories((current) => current.filter((category) => category.id !== categoryId));
    setProducts((current) => current.filter((product) => product.categoryId !== categoryId));
  };

  const removeProduct = async (productId: string) => {
    await catalogApi.deleteProduct(productId);
    setProducts((current) => current.filter((product) => product.id !== productId));
  };

  const toggleProduct = async (product: Product) => {
    setError(null);

    try {
      const updated = await catalogApi.updateProduct(product.id, { isActive: !product.isActive });
      setProducts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setError(getErrorMessage(err, CATALOG_MESSAGES.productToggleFailed));
    }
  };

  return {
    categories,
    products,
    loading,
    error,
    reload,
    saveCategory,
    saveProduct,
    removeCategory,
    removeProduct,
    toggleProduct,
  };
}
