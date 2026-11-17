import { useState } from 'react';

import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { CustomerCard } from './components/CustomerCard';
import { CustomerDetailPanel } from './components/CustomerDetailPanel';
import { CustomerListSkeleton } from './components/CustomerListSkeleton';
import { CustomerSearchInput } from './components/CustomerSearchInput';
import { CUSTOMERS_MESSAGES, LIST_SKELETON_ROWS } from './customers.constants';
import { Pagination } from '../../components/ui/Pagination';
import { useCustomerSearch } from './customers.hooks';

export function CustomersView() {
  const { data, isLoading, isSearching, error, retry, search, setSearch, page, setPage } =
    useCustomerSearch();
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);

  const customers = data?.data ?? [];
  const total = data?.pagination.total ?? 0;
  const totalPages = data?.pagination.totalPages ?? 1;
  const hasSelection = selectedPhone !== null;

  return (
    <div className="flex flex-col w-full bg-surface min-h-full pb-20">
      <div className="px-4 pt-4 pb-3 flex items-center justify-between border-b border-surface-variant/20 bg-surface/80 backdrop-blur-md sticky top-0 z-20">
        <div>
          <h1 className="font-display text-xl font-bold text-on-surface">
            {CUSTOMERS_MESSAGES.title}
          </h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            {CUSTOMERS_MESSAGES.subtitle}
          </p>
        </div>

        {data && (
          <span className="text-xs font-semibold px-2.5 py-1 rounded-xl bg-surface-variant/20 text-on-surface-variant">
            {total} cliente{total === 1 ? '' : 's'}
          </span>
        )}
      </div>

      <div className="px-4 py-3 bg-surface">
        <CustomerSearchInput
          value={search}
          onChange={setSearch}
          isSearching={isSearching}
          placeholder={CUSTOMERS_MESSAGES.searchPlaceholder}
          onClear={() => setSelectedPhone(null)}
        />
      </div>

      <div className="px-4 py-2 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <div
          className={`flex-col gap-3 lg:col-span-6 xl:col-span-5 ${hasSelection ? 'hidden lg:flex' : 'flex'}`}
        >
          {/* EC-01 */}
          {isLoading && !data && <CustomerListSkeleton rows={LIST_SKELETON_ROWS} />}

          {/* EC-03 */}
          {!isLoading && error && <ErrorState message={error.message} onRetry={retry} />}

          {/* EC-02 */}
          {!isLoading && !error && data && customers.length === 0 && (
            <EmptyState
              title={CUSTOMERS_MESSAGES.emptyTitle}
              description={CUSTOMERS_MESSAGES.emptyDescription}
            />
          )}

          {!error &&
            customers.map((customer) => (
              <CustomerCard
                key={customer.phone}
                customer={customer}
                isSelected={selectedPhone === customer.phone}
                onSelect={setSelectedPhone}
              />
            ))}

          {!error && customers.length > 0 && (
            <Pagination page={page} totalPages={totalPages} onChange={setPage} />
          )}
        </div>

        <div
          className={`lg:col-span-6 xl:col-span-7 sticky top-24 ${hasSelection ? 'flex' : 'hidden lg:flex'}`}
        >
          <CustomerDetailPanel phone={selectedPhone} onClose={() => setSelectedPhone(null)} />
        </div>
      </div>
    </div>
  );
}
