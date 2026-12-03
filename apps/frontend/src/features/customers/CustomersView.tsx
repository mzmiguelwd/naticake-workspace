import { useState } from 'react';
import { Users } from 'lucide-react';

import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { SearchInput } from '../../components/ui/SearchInput';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { CustomerCard } from './components/CustomerCard';
import { CustomerDetailPanel } from './components/CustomerDetailPanel';
import { CustomerListSkeleton } from './components/CustomerListSkeleton';
import { CUSTOMERS_MESSAGES, LIST_SKELETON_ROWS } from './customers.constants';
import { useCustomerSearch } from './customers.hooks';

export function CustomersView() {
  const { data, isLoading, error, retry, search, setSearch, page, setPage } = useCustomerSearch();
  const [selectedPhone, setSelectedPhone] = useState<string | null>(null);

  const customers = data?.data ?? [];
  const total = data?.pagination.total ?? 0;
  const totalPages = data?.pagination.totalPages ?? 1;
  const hasSelection = selectedPhone !== null;
  const hasSearch = search.trim().length > 0;

  const handleSearchChange = (value: string) => {
    setSearch(value);
    if (value === '') setSelectedPhone(null);
  };

  return (
    <div className="mx-auto w-full max-w-5xl px-4 py-6 pb-24">
      <div className={hasSelection ? 'hidden lg:block' : 'block'}>
        <PageHeader
          title={CUSTOMERS_MESSAGES.title}
          description={CUSTOMERS_MESSAGES.subtitle}
          actions={
            data && (
              <span className="inline-flex self-start items-center rounded-xl bg-surface-variant/20 px-3 py-1.5 text-xs font-semibold tabular-nums text-on-surface-variant sm:self-auto">
                {total} cliente{total === 1 ? '' : 's'}
              </span>
            )
          }
        />

        <div className="mb-4">
          <SearchInput
            value={search}
            onChange={handleSearchChange}
            placeholder={CUSTOMERS_MESSAGES.searchPlaceholder}
            ariaLabel="Buscar clientes"
          />
        </div>
      </div>

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        <div
          className={`flex-col gap-3 lg:col-span-6 xl:col-span-5 ${hasSelection ? 'hidden lg:flex' : 'flex'}`}
        >
          {isLoading && !data && <CustomerListSkeleton rows={LIST_SKELETON_ROWS} />}

          {!isLoading && error && <ErrorState message={error.message} onRetry={retry} />}

          {!isLoading && !error && data && customers.length === 0 && (
            <EmptyState
              icon={Users}
              title={
                hasSearch ? CUSTOMERS_MESSAGES.emptySearchTitle : CUSTOMERS_MESSAGES.emptyTitle
              }
              description={
                hasSearch
                  ? CUSTOMERS_MESSAGES.emptySearchDescription
                  : CUSTOMERS_MESSAGES.emptyDescription
              }
              action={
                hasSearch && (
                  <Button size="sm" variant="secondary" onClick={() => handleSearchChange('')}>
                    Limpiar búsqueda
                  </Button>
                )
              }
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
          className={`lg:sticky lg:top-24 lg:col-span-6 xl:col-span-7 ${hasSelection ? 'flex' : 'hidden lg:flex'}`}
        >
          <CustomerDetailPanel
            phone={selectedPhone}
            onClose={() => setSelectedPhone(null)}
            onCustomerUpdated={(nextPhone) => {
              setSelectedPhone(nextPhone);
              retry();
            }}
          />
        </div>
      </div>
    </div>
  );
}
