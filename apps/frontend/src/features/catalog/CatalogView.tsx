import { useMemo, useState } from 'react';
import { Plus } from 'lucide-react';

import { PageHeader } from '../../components/ui/PageHeader';
import { useAuthStore } from '../auth/auth.store';
import { CATALOG_MESSAGES } from './catalog.constants';
import { useCatalog } from './catalog.hooks';
import type { Category, Product } from './catalog.types';
import { CatalogEmptyState } from './components/CatalogEmptyState';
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

  const isEmpty = catalog.categories.length === 0 && catalog.products.length === 0;
  const hasActiveFilters = searchTerm.trim().length > 0 || selectedCategoryId !== 'all';
  const plural = catalog.products.length === 1 ? '' : 's';

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <PageHeader
        title={isAdmin ? 'Gestión de Catálogo' : 'Catálogo'}
        description={`${catalog.products.length} producto${plural} registrado${plural} en ${catalog.categories.length} categorías.`}
        actions={
          isAdmin && (
            <button
              type="button"
              onClick={() => setCategoryDialog({ category: null })}
              className="inline-flex w-full shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-primary px-4 py-2.5 text-sm font-bold text-on-primary shadow-sm transition-all hover:opacity-90 active:scale-95 sm:w-auto"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nueva categoría
            </button>
          )
        }
      />

      {catalog.loading && (
        <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-8 text-center text-sm text-on-surface-variant">
          Cargando catálogo…
        </div>
      )}

      {!catalog.loading && catalog.error && (
        <div
          role="alert"
          className="mb-4 rounded-2xl border border-error/20 bg-error/10 p-4 text-sm text-error"
        >
          {catalog.error}
        </div>
      )}

      {!catalog.loading && isEmpty && (
        <CatalogEmptyState
          canManage={isAdmin}
          onCreateCategory={() => setCategoryDialog({ category: null })}
          onCreateProduct={() => setProductDialog({ product: null })}
        />
      )}

      {!catalog.loading && !isEmpty && (
        <>
          <CatalogFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            selectedCategoryId={selectedCategoryId}
            onCategoryChange={setSelectedCategoryId}
            categories={catalog.categories}
          />

          {filteredProducts.length === 0 && hasActiveFilters ? (
            <div className="rounded-2xl border border-surface-variant/30 bg-surface-container-lowest p-8 text-center text-sm text-on-surface-variant">
              <p>No se encontraron productos con los filtros aplicados.</p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  setSelectedCategoryId('all');
                }}
                className="mt-3 rounded-xl border border-surface-variant/40 px-3.5 py-1.5 text-xs font-semibold text-on-surface transition-colors hover:bg-surface-variant/20"
              >
                Limpiar filtros
              </button>
            </div>
          ) : (
            <div className="space-y-4">
              {displayedCategories.map((category) => (
                <CategorySection
                  key={category.id}
                  category={category}
                  products={filteredProducts.filter(
                    (product) => product.categoryId === category.id,
                  )}
                  canManage={isAdmin}
                  onCreateProduct={(categoryId) => setProductDialog({ product: null, categoryId })}
                  onEditCategory={(target) => setCategoryDialog({ category: target })}
                  onDeleteCategory={handleDeleteCategory}
                  onEditProduct={(product) => setProductDialog({ product })}
                  onDeleteProduct={handleDeleteProduct}
                  onToggleProduct={(product) => void catalog.toggleProduct(product)}
                />
              ))}
            </div>
          )}
        </>
      )}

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
