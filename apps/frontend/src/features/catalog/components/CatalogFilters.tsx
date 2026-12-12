import { useMemo } from 'react';
import { MessageCircle, Tag } from 'lucide-react';

import { FilterPills } from '../../../components/ui/FilterPills';
import { FilterSelect } from '../../../components/ui/FilterSelect';
import { SearchInput } from '../../../components/ui/SearchInput';
import {
  CATALOG_VIEW_MESSAGES,
  PRODUCT_CHANNEL_FILTERS,
  PRODUCT_STATUS_FILTERS,
  type ProductChannelFilter,
} from '../catalog.constants';
import type { Category } from '../catalog.types';
import type { CatalogFilterValues } from '../catalog.utils';

const M = CATALOG_VIEW_MESSAGES.filters;

interface CatalogFiltersProps {
  filters: CatalogFilterValues;
  onChange: (filters: CatalogFilterValues) => void;
  categories: Category[];
}

/** Search, category, channel (WhatsApp or store only) and status filters above the catalog. */
export function CatalogFilters({ filters, onChange, categories }: Readonly<CatalogFiltersProps>) {
  const categoryOptions = useMemo(
    () => categories.map((cat) => ({ value: String(cat.id), label: cat.name })),
    [categories],
  );
  const set = <K extends keyof CatalogFilterValues>(key: K, value: CatalogFilterValues[K]) =>
    onChange({ ...filters, [key]: value });

  return (
    <div className="mb-4 space-y-3">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <SearchInput
          value={filters.query}
          onChange={(query) => set('query', query)}
          placeholder={M.searchPlaceholder}
          ariaLabel={M.searchLabel}
        />

        {/* Stacked on phones so the full option text fits; side by side from sm up. */}
        <div className="flex flex-col gap-3 sm:flex-row">
          {categories.length > 0 && (
            <FilterSelect
              icon={Tag}
              value={filters.categoryId === 'all' ? '' : String(filters.categoryId)}
              onChange={(value) => set('categoryId', value === '' ? 'all' : Number(value))}
              options={categoryOptions}
              placeholder={M.allCategories}
              ariaLabel={M.categoryLabel}
              className="sm:w-52"
            />
          )}
          <FilterSelect
            icon={MessageCircle}
            value={filters.channel === 'ALL' ? '' : filters.channel}
            onChange={(value) => set('channel', (value || 'ALL') as ProductChannelFilter)}
            options={PRODUCT_CHANNEL_FILTERS}
            placeholder={M.allChannels}
            ariaLabel={M.channelLabel}
            className="sm:w-48"
          />
        </div>
      </div>

      <FilterPills
        value={filters.status}
        onChange={(status) => set('status', status)}
        options={PRODUCT_STATUS_FILTERS}
        ariaLabel={M.statusLabel}
      />
    </div>
  );
}
