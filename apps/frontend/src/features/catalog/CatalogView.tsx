import { useMemo, useState } from 'react';
import { PackageSearch, Plus } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { ConfirmDialog } from '../../components/ui/ConfirmDialog';
import { InlineAlert } from '../../components/ui/InlineAlert';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { LoadingState } from '../../components/ui/states/LoadingState';
import { toApiError } from '../../hooks/useRequest';
import { useAuthStore } from '../auth/auth.store';
import { CATALOG_MESSAGES } from './catalog.constants';
import { useCatalog } from './catalog.hooks';
import type { Category, Product } from './catalog.types';
import { CatalogFilters } from './components/CatalogFilters';
import { CategoryFormDialog } from './components/CategoryFormDialog';
import { CategorySection } from './components/CategorySection';
import { ProductFormDialog } from './components/ProductFormDialog';

/** `null` means the dialog is closed; `category`/`product` `null` means "create". */
type CategoryDialogState = { category: Category | null } | null;
type ProductDialogState = { product: Product | null; categoryId?: number } | null;
type DeleteTarget = { type: 'category'; id: number } | { type: 'product'; id: string } | null;

export function CatalogView() {
  const isAdmin = useAuthStore((state) => state.user?.role.systemRole === 'ADMIN');
  const catalog = useCatalog();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'all'>('all');
  const [categoryDialog, setCategoryDialog] = useState<CategoryDialogState>(null);
  const [productDialog, setProductDialog] = useState<ProductDialogState>(null);
  const [deleteTarget, setDeleteTarget] = useState<DeleteTarget>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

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

      {!catalog.loading && catalog.error && (
        <InlineAlert message={catalog.error} className="mb-4" />
      )}

      {!catalog.loading && isEmpty && (
        <EmptyState
          icon={PackageSearch}
          title="No hay productos"
          description={
            isAdmin
              ? 'Agrega tu primera categoría y producto al catálogo.'
              : 'El catálogo aún no tiene productos.'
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
          <CatalogFilters
            searchTerm={searchTerm}
            onSearchChange={setSearchTerm}
            selectedCategoryId={selectedCategoryId}
            onCategoryChange={setSelectedCategoryId}
            categories={catalog.categories}
          />

          {filteredProducts.length === 0 && hasActiveFilters ? (
            <EmptyState
              title="No se encontraron productos con los filtros aplicados."
              action={
                <Button
                  size="sm"
                  variant="secondary"
                  onClick={() => {
                    setSearchTerm('');
                    setSelectedCategoryId('all');
                  }}
                >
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
                  onDeleteCategory={(categoryId) => {
                    setDeleteError(null);
                    setDeleteTarget({ type: 'category', id: categoryId });
                  }}
                  onEditProduct={(product) => setProductDialog({ product })}
                  onDeleteProduct={(productId) => {
                    setDeleteError(null);
                    setDeleteTarget({ type: 'product', id: productId });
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
            deleteTarget.type === 'category'
              ? CATALOG_MESSAGES.confirmDeleteCategory
              : CATALOG_MESSAGES.confirmDeleteProduct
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
