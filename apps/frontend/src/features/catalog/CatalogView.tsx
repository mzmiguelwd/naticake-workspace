import { useMemo, useState } from 'react';
import { ArrowUpDown, PackageSearch, Plus } from 'lucide-react';

import { ReorderCategoriesDialog } from './components/ReorderCategoriesDialog';
import { Button } from '../../components/ui/Button';
import { InlineAlert } from '../../components/ui/InlineAlert';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../components/ui/states/ListSkeleton';
import { useAuthStore } from '../auth/auth.store';
import { useCatalog } from './catalog.hooks';
import type { Category, Product } from './catalog.types';
import { CatalogFilters, type ProductStatusFilter } from './components/CatalogFilters';
import { CategoryFormDialog } from './components/CategoryFormDialog';
import { CategorySection } from './components/CategorySection';
import { ProductFormDialog } from './components/ProductFormDialog';
import {
  DeleteCatalogItemDialog,
  type CatalogDeleteTarget,
} from './components/DeleteCatalogItemDialog';

/** `null` means the dialog is closed; `category`/`product` `null` means "create". */
type CategoryDialogState = { category: Category | null } | null;
type ProductDialogState = { product: Product | null; categoryId?: number } | null;

export function CatalogView() {
  const isAdmin = useAuthStore((state) => state.user?.role.systemRole === 'ADMIN');
  const catalog = useCatalog();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>('ALL');
  const [categoryDialog, setCategoryDialog] = useState<CategoryDialogState>(null);
  const [productDialog, setProductDialog] = useState<ProductDialogState>(null);
  const [deleteTarget, setDeleteTarget] = useState<CatalogDeleteTarget | null>(null);
  const [isReorderingCategories, setIsReorderingCategories] = useState(false);

  const normalizedQuery = searchTerm.trim().toLowerCase();
  const hasProductFilters = normalizedQuery.length > 0 || statusFilter !== 'ALL';
  const hasActiveFilters = hasProductFilters || selectedCategoryId !== 'all';

  const filteredProducts = useMemo(() => {
    return catalog.products.filter((product) => {
      if (selectedCategoryId !== 'all' && product.categoryId !== selectedCategoryId) return false;
      if (statusFilter === 'ACTIVE' && !product.isActive) return false;
      if (statusFilter === 'INACTIVE' && product.isActive) return false;

      if (normalizedQuery) {
        const haystack = [product.name, product.description ?? ''].join(' ').toLowerCase();
        if (!haystack.includes(normalizedQuery)) return false;
      }

      return true;
    });
  }, [catalog.products, selectedCategoryId, statusFilter, normalizedQuery]);

  const displayedCategories = useMemo(() => {
    const base =
      selectedCategoryId === 'all'
        ? catalog.categories
        : catalog.categories.filter((c) => c.id === selectedCategoryId);

    if (!hasProductFilters) return base;

    const categoryIdsWithMatches = new Set(filteredProducts.map((product) => product.categoryId));
    return base.filter((category) => categoryIdsWithMatches.has(category.id));
  }, [catalog.categories, selectedCategoryId, hasProductFilters, filteredProducts]);

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedCategoryId('all');
    setStatusFilter('ALL');
  };

  const isEmpty = catalog.categories.length === 0 && catalog.products.length === 0;
  const hasCategories = catalog.categories.length > 0;

  let countLabel = `${catalog.products.length} producto${catalog.products.length === 1 ? '' : 's'} en ${catalog.categories.length} categoría${catalog.categories.length === 1 ? '' : 's'}`;
  if (hasActiveFilters) {
    countLabel = `${filteredProducts.length} resultado${filteredProducts.length === 1 ? '' : 's'}`;
  }

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <PageHeader
        title="Catálogo de productos"
        description="Administra las categorías y productos del menú."
        actions={
          isAdmin && (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Button
                variant={hasCategories ? 'secondary' : 'primary'}
                icon={Plus}
                onClick={() => setCategoryDialog({ category: null })}
                className="w-full sm:w-auto"
              >
                Nueva categoría
              </Button>
              {hasCategories && (
                <Button
                  icon={Plus}
                  onClick={() => setProductDialog({ product: null })}
                  className="w-full sm:w-auto"
                >
                  Nuevo producto
                </Button>
              )}
            </div>
          )
        }
      />

      {catalog.loading && <ListSkeleton variant="media" rows={5} label="Cargando catálogo" />}

      {!catalog.loading && catalog.error && isEmpty && (
        <ErrorState message={catalog.error} onRetry={catalog.reload} />
      )}

      {!catalog.loading && !catalog.error && isEmpty && (
        <EmptyState
          icon={PackageSearch}
          title="Aún no hay productos registrados"
          description={
            isAdmin
              ? 'Crea tu primera categoría para empezar a armar el menú.'
              : 'El catálogo aún no tiene productos disponibles.'
          }
          action={
            isAdmin && (
              <Button size="sm" icon={Plus} onClick={() => setCategoryDialog({ category: null })}>
                Nueva categoría
              </Button>
            )
          }
        />
      )}

      {!catalog.loading && !isEmpty && (
        <>
          {catalog.error && <InlineAlert message={catalog.error} className="mb-4" />}

          <CatalogFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            selectedCategoryId={selectedCategoryId}
            onCategoryChange={setSelectedCategoryId}
            statusFilter={statusFilter}
            onStatusChange={setStatusFilter}
            categories={catalog.categories}
          />

          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs font-semibold tabular-nums text-on-surface-variant">
              {countLabel}
            </p>
            {isAdmin && catalog.categories.length > 1 && (
              <Button
                size="sm"
                variant="secondary"
                icon={ArrowUpDown}
                onClick={() => setIsReorderingCategories(true)}
              >
                Ordenar categorías
              </Button>
            )}
          </div>

          {filteredProducts.length === 0 && hasActiveFilters ? (
            <EmptyState
              icon={PackageSearch}
              title="No se encontraron productos con los filtros aplicados."
              description="Prueba ajustando la búsqueda, la categoría o el estado."
              action={
                <Button size="sm" variant="secondary" onClick={handleClearFilters}>
                  Limpiar filtros
                </Button>
              }
            />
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
                  onDeleteCategory={(target) =>
                    setDeleteTarget({ type: 'category', category: target })
                  }
                  onEditProduct={(product) => setProductDialog({ product })}
                  onDeleteProduct={(product) => setDeleteTarget({ type: 'product', product })}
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

      {deleteTarget && (
        <DeleteCatalogItemDialog
          target={deleteTarget}
          onDeleteCategory={async (categoryId) => {
            await catalog.removeCategory(categoryId);
            if (selectedCategoryId === categoryId) setSelectedCategoryId('all');
          }}
          onDeleteProduct={catalog.removeProduct}
          onDeactivateProduct={catalog.toggleProduct}
          onClose={() => setDeleteTarget(null)}
        />
      )}

      {isAdmin && isReorderingCategories && (
        <ReorderCategoriesDialog
          categories={catalog.categories}
          onSave={catalog.reorderCategories}
          onClose={() => setIsReorderingCategories(false)}
        />
      )}
    </div>
  );
}
