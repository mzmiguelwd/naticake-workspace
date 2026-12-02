import { useMemo } from 'react';
import { Tag } from 'lucide-react';

import { FilterPills } from '../../../components/ui/FilterPills';
import { FilterSelect } from '../../../components/ui/FilterSelect';
import { SearchInput } from '../../../components/ui/SearchInput';
import type { Category } from '../catalog.types';

export type ProductStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

const STATUS_FILTER_OPTIONS: { value: ProductStatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'INACTIVE', label: 'Inactivos' },
];

interface CatalogFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedCategoryId: number | 'all';
  onCategoryChange: (value: number | 'all') => void;
  statusFilter: ProductStatusFilter;
  onStatusChange: (value: ProductStatusFilter) => void;
  categories: Category[];
}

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
          placeholder="Buscar por nombre o descripción…"
          ariaLabel="Buscar productos"
        />

        {categories.length > 0 && (
          <FilterSelect
            icon={Tag}
            value={selectedCategoryId === 'all' ? '' : String(selectedCategoryId)}
            onChange={(val) => onCategoryChange(val === '' ? 'all' : Number(val))}
            options={categoryOptions}
            placeholder="Todas las categorías"
            ariaLabel="Filtrar por categoría"
            className="sm:w-56"
          />
        )}
      </div>

      <FilterPills
        value={statusFilter}
        onChange={onStatusChange}
        options={STATUS_FILTER_OPTIONS}
        ariaLabel="Filtrar productos por estado"
      />
    </div>
  );
}
