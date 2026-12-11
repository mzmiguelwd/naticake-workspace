import { useMemo } from 'react';
import { Tag } from 'lucide-react';

import { FilterPills } from '../../../components/ui/FilterPills';
import { FilterSelect } from '../../../components/ui/FilterSelect';
import { SearchInput } from '../../../components/ui/SearchInput';
import {
  CATALOG_VIEW_MESSAGES,
  PRODUCT_STATUS_FILTERS,
  type ProductStatusFilter,
} from '../catalog.constants';
import type { Category } from '../catalog.types';

const M = CATALOG_VIEW_MESSAGES.filters;

interface CatalogFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedCategoryId: number | 'all';
  onCategoryChange: (value: number | 'all') => void;
  statusFilter: ProductStatusFilter;
  onStatusChange: (value: ProductStatusFilter) => void;
  categories: Category[];
}

/** Search, category and status filters above the catalog. */
export function CatalogFilters({
  searchTerm,
  onSearchChange,
  selectedCategoryId,
  onCategoryChange,
  statusFilter,
  onStatusChange,
  categories,
}: Readonly<CatalogFiltersProps>) {
  const categoryOptions = useMemo(
    () => categories.map((cat) => ({ value: String(cat.id), label: cat.name })),
    [categories],
  );

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput
          value={searchTerm}
          onChange={onSearchChange}
          placeholder={M.searchPlaceholder}
          ariaLabel={M.searchLabel}
        />

        {categories.length > 0 && (
          <FilterSelect
            icon={Tag}
            value={selectedCategoryId === 'all' ? '' : String(selectedCategoryId)}
            onChange={(val) => onCategoryChange(val === '' ? 'all' : Number(val))}
            options={categoryOptions}
            placeholder={M.allCategories}
            ariaLabel={M.categoryLabel}
            className="sm:w-56"
          />
        )}
      </div>

      <FilterPills
        value={statusFilter}
        onChange={onStatusChange}
        options={PRODUCT_STATUS_FILTERS}
        ariaLabel={M.statusLabel}
      />
    </div>
  );
}
