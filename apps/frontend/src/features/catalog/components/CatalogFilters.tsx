import { Search, Filter, ChevronDown } from 'lucide-react';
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
  return (
    <div className="px-4 pb-4 flex flex-col gap-3 sm:flex-row sm:items-center">
      <div className="relative flex-1">
        <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant/70" />
        <input
          type="text"
          value={searchTerm}
          onChange={(e) => onSearchChange(e.target.value)}
          placeholder="Buscar producto..."
          className="w-full rounded-2xl border border-surface-variant/30 bg-surface-container-lowest py-2.5 pl-9 pr-4 text-sm text-on-surface placeholder:text-on-surface-variant/60 shadow-sm transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary"
        />
      </div>

      {categories.length > 0 && (
        <div className="relative shrink-0 sm:w-48">
          <Filter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant/70 pointer-events-none" />
          <select
            value={selectedCategoryId}
            onChange={(e) => {
              const val = e.target.value;
              onCategoryChange(val === 'all' ? 'all' : Number(val));
            }}
            className="w-full appearance-none rounded-2xl border border-surface-variant/30 bg-surface-container-lowest py-2.5 pl-9 pr-10 text-sm text-on-surface shadow-sm transition-all focus:border-primary focus:outline-none focus:ring-1 focus:ring-primary cursor-pointer"
            aria-label="Filtrar por categoría"
          >
            <option value="all">Todas las categorías</option>
            {categories.map((cat) => (
              <option key={cat.id} value={cat.id}>
                {cat.name}
              </option>
            ))}
          </select>

          <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 h-4 w-4 text-on-surface-variant/70 pointer-events-none" />
        </div>
      )}
    </div>
  );
}
