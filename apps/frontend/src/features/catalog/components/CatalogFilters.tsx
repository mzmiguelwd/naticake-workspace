import { useMemo } from 'react';
import { Filter } from 'lucide-react';

import { FilterSelect } from '../../../components/ui/FilterSelect';
import { SearchInput } from '../../../components/ui/SearchInput';
import type { Category } from '../catalog.types';

interface CatalogFiltersProps {
  searchTerm: string;
  onSearchChange: (value: string) => void;
  selectedCategoryId: number | 'all';
  onCategoryChange: (value: number | 'all') => void;
  categories: Category[];
}

export function CatalogFilters({
  searchTerm,
  onSearchChange,
  selectedCategoryId,
  onCategoryChange,
  categories,
}: Readonly<CatalogFiltersProps>) {
  const categoryOptions = useMemo(
    () => categories.map((cat) => ({ value: String(cat.id), label: cat.name })),
    [categories],
  );

  return (
    <div className="mb-5 flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="flex-1">
        <SearchInput
          value={searchTerm}
          onChange={onSearchChange}
          placeholder="Buscar producto..."
          ariaLabel="Buscar producto"
        />
      </div>

      {categories.length > 0 && (
        <div className="shrink-0 sm:w-52">
          <FilterSelect
            icon={Filter}
            value={selectedCategoryId === 'all' ? '' : String(selectedCategoryId)}
            onChange={(val) => onCategoryChange(val === '' ? 'all' : Number(val))}
            options={categoryOptions}
            placeholder="Todas las categorías"
            ariaLabel="Filtrar por categoría"
          />
        </div>
      )}
    </div>
  );
}
