import { useMemo, useState } from 'react';
import { PackageSearch, Plus } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { InlineAlert } from '../../components/ui/InlineAlert';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { LoadingState } from '../../components/ui/states/LoadingState';
import { toApiError } from '../../hooks/useRequest';
import { useAuthStore } from '../auth/auth.store';
import { useCatalog } from './catalog.hooks';
import type { Category, Product } from './catalog.types';
import { CatalogFilters, type ProductStatusFilter } from './components/CatalogFilters';
import { CategoryFormDialog } from './components/CategoryFormDialog';
import { CategorySection } from './components/CategorySection';
import { ProductFormDialog } from './components/ProductFormDialog';

/** `null` means the dialog is closed; `category`/`product` `null` means "create". */
type CategoryDialogState = { category: Category | null } | null;
type ProductDialogState = { product: Product | null; categoryId?: number } | null;
type DeleteTarget =
  | { type: 'category'; id: number; name: string }
  | { type: 'product'; id: string; name: string }
  | null;

export function CatalogView() {
  const isAdmin = useAuthStore((state) => state.user?.role.systemRole === 'ADMIN');
  const catalog = useCatalog();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>('ALL');
  const [categoryDialog, setCategoryDialog] = useState<CategoryDialogState>(null);
  const [productDialog, setProductDialog] = useState<ProductDialogState>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

  const handleConfirmDelete = async () => {
    if (!deleteTarget) return;
    setDeleteError(null);
    setIsDeleting(true);
    try {
      if (deleteTarget.type === 'category') {
        await catalog.removeCategory(deleteTarget.id);
        if (selectedCategoryId === deleteTarget.id) setSelectedCategoryId('all');
      } else {
        await catalog.removeProduct(deleteTarget.id);
      }
      setDeleteTarget(null);
    } catch (err) {
      setDeleteError(toApiError(err, 'No se pudo completar la eliminación.').message);
    } finally {
      setIsDeleting(false);
    }
  };

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedCategoryId('all');
    setStatusFilter('ALL');
  };

  const isEmpty = catalog.categories.length === 0 && catalog.products.length === 0;
  const productPlural = catalog.products.length === 1 ? '' : 's';
  const categoryPlural = catalog.categories.length === 1 ? '' : 's';

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <PageHeader
        title="Catálogo de productos"
        description={`${catalog.products.length} producto${productPlural} en ${catalog.categories.length} categoría${categoryPlural}.`}
        actions={
          isAdmin && (
            <Button
              icon={Plus}
              onClick={() => setCategoryDialog({ category: null })}
              className="w-full sm:w-auto"
            >
              Nueva categoría
            </Button>
          )
        }
      />

      {catalog.loading && <LoadingState rows={4} />}

      {!catalog.loading && catalog.error && isEmpty && (
        <ErrorState message={catalog.error} onRetry={catalog.reload} />
      )}

      {!catalog.loading && !catalog.error && isEmpty && (
        <EmptyState
          icon={PackageSearch}
          title="Aún no hay productos registrados"
          description={
            isAdmin
              ? 'Crea tu primera categoría y producto para armar el menú.'
              : 'El catálogo aún no tiene productos disponibles.'
          }
          action={
            isAdmin && (
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => setCategoryDialog({ category: null })}
                >
                  Nueva categoría
                </Button>
                <Button size="sm" onClick={() => setProductDialog({ product: null })}>
                  Nuevo producto
                </Button>
              </div>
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

          {filteredProducts.length === 0 && hasActiveFilters ? (
            <EmptyState
              title="No se encontraron productos con los filtros aplicados."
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
                  onDeleteCategory={(target) => {
                    setDeleteError(null);
                    setDeleteTarget({ type: 'category', id: target.id, name: target.name });
                  }}
                  onEditProduct={(product) => setProductDialog({ product })}
                  onDeleteProduct={(product) => {
                    setDeleteError(null);
                    setDeleteTarget({ type: 'product', id: product.id, name: product.name });
                  }}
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
        <ConfirmDialog
          title={deleteTarget.type === 'category' ? 'Eliminar categoría' : 'Eliminar producto'}
          description={
            <>
              ¿Seguro que deseas eliminar{' '}
              <strong className="font-bold text-on-surface">{deleteTarget.name}</strong>? Esta
              acción no se puede deshacer.
            </>
          }
          confirmLabel="Eliminar"
          variant="danger"
          isConfirming={isDeleting}
          error={deleteError}
          onConfirm={() => void handleConfirmDelete()}
          onClose={() => {
            if (!isDeleting) {
              setDeleteTarget(null);
              setDeleteError(null);
            }
          }}
        />
      )}
    </div>
  );
}
