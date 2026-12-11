import { useMemo, useState } from 'react';
import { ArrowUpDown, PackageSearch, Plus } from 'lucide-react';

import { ReorderCategoriesDialog } from './components/ReorderCategoriesDialog';
import { Button } from '../../components/ui/Button';
import { InlineAlert } from '../../components/ui/InlineAlert';
import { PageHeader } from '../../components/ui/PageHeader';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { ListSkeleton } from '../../components/ui/states/ListSkeleton';
import { useCan } from '../auth/auth.store';
import {
  CATALOG_MANAGE_PERMISSION,
  CATALOG_VIEW_MESSAGES,
  type ProductStatusFilter,
} from './catalog.constants';
import { useCatalog } from './catalog.hooks';
import type { Category, Product } from './catalog.types';
import { filterCatalogProducts, visibleCategories } from './catalog.utils';
import { CatalogFilters } from './components/CatalogFilters';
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

const M = CATALOG_VIEW_MESSAGES;

/** Categories and products of the menu, for whoever has products:manage (Admin always does). */
export function CatalogView() {
  // The screen already requires products:manage; the check keeps the actions tied to it.
  const canManage = useCan(CATALOG_MANAGE_PERMISSION);
  const catalog = useCatalog();
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedCategoryId, setSelectedCategoryId] = useState<number | 'all'>('all');
  const [statusFilter, setStatusFilter] = useState<ProductStatusFilter>('ALL');
  const [categoryDialog, setCategoryDialog] = useState<CategoryDialogState>(null);
  const [productDialog, setProductDialog] = useState<ProductDialogState>(null);
  const [deleteTarget, setDeleteTarget] = useState<CatalogDeleteTarget | null>(null);
  const [isReorderingCategories, setIsReorderingCategories] = useState(false);

  const filters = { query: searchTerm, categoryId: selectedCategoryId, status: statusFilter };
  const hasActiveFilters =
    searchTerm.trim().length > 0 || statusFilter !== 'ALL' || selectedCategoryId !== 'all';

  const filteredProducts = useMemo(
    () =>
      filterCatalogProducts(catalog.products, {
        query: searchTerm,
        categoryId: selectedCategoryId,
        status: statusFilter,
      }),
    [catalog.products, searchTerm, selectedCategoryId, statusFilter],
  );
  const displayedCategories = visibleCategories(catalog.categories, filteredProducts, filters);

  const handleClearFilters = () => {
    setSearchTerm('');
    setSelectedCategoryId('all');
    setStatusFilter('ALL');
  };

  const isEmpty = catalog.categories.length === 0 && catalog.products.length === 0;
  const hasCategories = catalog.categories.length > 0;

  const countLabel = hasActiveFilters
    ? M.results(filteredProducts.length)
    : M.count(catalog.products.length, catalog.categories.length);

  return (
    <div className="mx-auto w-full max-w-4xl px-4 py-6 pb-24">
      <PageHeader
        title={M.title}
        description={M.description}
        actions={
          canManage && (
            <div className="flex w-full flex-col gap-2 sm:w-auto sm:flex-row">
              <Button
                variant={hasCategories ? 'secondary' : 'primary'}
                icon={Plus}
                onClick={() => setCategoryDialog({ category: null })}
                className="w-full sm:w-auto"
              >
                {M.newCategory}
              </Button>
              {hasCategories && (
                <Button
                  icon={Plus}
                  onClick={() => setProductDialog({ product: null })}
                  className="w-full sm:w-auto"
                >
                  {M.newProduct}
                </Button>
              )}
            </div>
          )
        }
      />

      {catalog.loading && <ListSkeleton variant="media" rows={5} label={M.loading} />}

      {!catalog.loading && catalog.error && isEmpty && (
        <ErrorState message={catalog.error} onRetry={catalog.reload} />
      )}

      {!catalog.loading && !catalog.error && isEmpty && (
        <EmptyState
          icon={PackageSearch}
          title={M.emptyTitle}
          description={canManage ? M.emptyAdmin : M.emptyViewer}
          action={
            canManage && (
              <Button size="sm" icon={Plus} onClick={() => setCategoryDialog({ category: null })}>
                {M.newCategory}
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
            {canManage && catalog.categories.length > 1 && (
              <Button
                size="sm"
                variant="secondary"
                icon={ArrowUpDown}
                onClick={() => setIsReorderingCategories(true)}
              >
                {M.reorder}
              </Button>
            )}
          </div>

          {filteredProducts.length === 0 && hasActiveFilters ? (
            <EmptyState
              icon={PackageSearch}
              title={M.noMatchesTitle}
              description={M.noMatchesDescription}
              action={
                <Button size="sm" variant="secondary" onClick={handleClearFilters}>
                  {M.clearFilters}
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
                  canManage={canManage}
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

      {canManage && categoryDialog && (
        <CategoryFormDialog
          category={categoryDialog.category}
          onSave={(payload) => catalog.saveCategory(categoryDialog.category, payload)}
          onClose={() => setCategoryDialog(null)}
        />
      )}

      {canManage && productDialog && (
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

      {canManage && isReorderingCategories && (
        <ReorderCategoriesDialog
          categories={catalog.categories}
          onSave={catalog.reorderCategories}
          onClose={() => setIsReorderingCategories(false)}
        />
      )}
    </div>
  );
}
