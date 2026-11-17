import { useMemo, useState } from 'react';

import { useAuthStore } from '../auth/auth.store';
import { CATALOG_MESSAGES } from './catalog.constants';
import { useCatalog } from './catalog.hooks';
import type { Category, Product } from './catalog.types';
import { CatalogEmptyState } from './components/CatalogEmptyState';
import { CatalogHeader } from './components/CatalogHeader';
import { CatalogFilters } from './components/CatalogFilters';
import { CategoryFormDialog } from './components/CategoryFormDialog';
import { CategorySection } from './components/CategorySection';
import { ProductFormDialog } from './components/ProductFormDialog';

/** `null` means the dialog is closed; `category`/`product` `null` means "create". */
type CategoryDialogState = { category: Category | null } | null;
type ProductDialogState = { product: Product | null; categoryId?: number } | null;

export function CatalogView() {
  const isAdmin = useAuthStore((state) => state.user?.role.systemRole === 'ADMIN');
  const catalog = useCatalog();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'all'>('all');
  const [categoryDialog, setCategoryDialog] = useState<CategoryDialogState>(null);
  const [productDialog, setProductDialog] = useState<ProductDialogState>(null);

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    return catalog.products.filter((product) => {
      const matchesSearch = !query || product.name.toLowerCase().includes(query);
      const matchesCategory =
        selectedCategoryId === 'all' || product.categoryId === selectedCategoryId;
      return matchesSearch && matchesCategory;
    });
  }, [catalog.products, searchTerm, selectedCategoryId]);

  const displayedCategories = useMemo(() => {
    if (selectedCategoryId === 'all') return catalog.categories;
    return catalog.categories.filter((c) => c.id === selectedCategoryId);
  }, [catalog.categories, selectedCategoryId]);

  const handleDeleteCategory = (categoryId: number) => {
    if (window.confirm(CATALOG_MESSAGES.confirmDeleteCategory)) {
      void catalog.removeCategory(categoryId);
      if (selectedCategoryId === categoryId) setSelectedCategoryId('all');
    }
  };

  const handleDeleteProduct = (productId: string) => {
    if (window.confirm(CATALOG_MESSAGES.confirmDeleteProduct)) {
      void catalog.removeProduct(productId);
    }
  };

  if (catalog.loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-4">
        <p className="text-sm font-medium text-on-surface-variant">Cargando catálogo…</p>
      </div>
    );
  }

  const isEmpty = catalog.categories.length === 0 && catalog.products.length === 0;

  return (
    <div className="flex min-h-full w-full flex-col bg-surface">
      <CatalogHeader
        productCount={catalog.products.length}
        canManage={isAdmin}
        onCreateCategory={() => setCategoryDialog({ category: null })}
      />

      {!isEmpty && (
        <CatalogFilters
          searchTerm={searchTerm}
          onSearchChange={setSearchTerm}
          selectedCategoryId={selectedCategoryId}
          onCategoryChange={setSelectedCategoryId}
          categories={catalog.categories}
        />
      )}

      {catalog.error && (
        <div
          role="alert"
          className="mx-4 mb-4 rounded-xl border border-error/40 bg-error/5 p-3 text-sm text-error"
        >
          {catalog.error}
        </div>
      )}

      <div className="flex flex-col gap-4 px-4 pb-24">
        {isEmpty ? (
          <CatalogEmptyState
            canManage={isAdmin}
            onCreateCategory={() => setCategoryDialog({ category: null })}
            onCreateProduct={() => setProductDialog({ product: null })}
          />
        ) : (
          displayedCategories.map((category) => (
            <CategorySection
              key={category.id}
              category={category}
              products={filteredProducts.filter((product) => product.categoryId === category.id)}
              canManage={isAdmin}
              onCreateProduct={(categoryId) => setProductDialog({ product: null, categoryId })}
              onEditCategory={(target) => setCategoryDialog({ category: target })}
              onDeleteCategory={handleDeleteCategory}
              onEditProduct={(product) => setProductDialog({ product })}
              onDeleteProduct={handleDeleteProduct}
              onToggleProduct={(product) => void catalog.toggleProduct(product)}
            />
          ))
        )}
      </div>

      {isAdmin && categoryDialog && (
        <CategoryFormDialog
          category={categoryDialog.category}
          onSave={(payload) => catalog.saveCategory(categoryDialog.category, payload)}
          onClose={() => setCategoryDialog(null)}
        />
      )}

      {isAdmin && productDialog && (
        <ProductFormDialog
          product={productDialog.product}
          categories={catalog.categories}
          initialCategoryId={productDialog.categoryId}
          onSave={(payload) => catalog.saveProduct(productDialog.product, payload)}
          onClose={() => setProductDialog(null)}
        />
      )}
    </div>
  );
}
