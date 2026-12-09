import { Users } from 'lucide-react';

import { MasterDetailLayout } from '../../components/layout/MasterDetailLayout';
import { Button } from '../../components/ui/Button';
import { PageHeader } from '../../components/ui/PageHeader';
import { Pagination } from '../../components/ui/Pagination';
import { SearchInput } from '../../components/ui/SearchInput';
import { EmptyState } from '../../components/ui/states/EmptyState';
import { ErrorState } from '../../components/ui/states/ErrorState';
import { usePanelParam } from '../../hooks/usePanelParam';
import { CustomerCard } from './components/CustomerCard';
import { CustomerDetailPanel } from './components/customer-detail/CustomerDetailPanel';
import { CustomerListSkeleton } from './components/CustomerListSkeleton';
import {
  CUSTOMER_PANEL_PARAM,
  CUSTOMERS_MESSAGES,
  LIST_SKELETON_ROWS,
} from './customers.constants';
import { useCustomerSearch } from './customers.hooks';

export function CustomersView() {
  const { data, isLoading, error, retry, search, setSearch, page, setPage } = useCustomerSearch();
  const [selectedPhone, setSelectedPhone] = usePanelParam(CUSTOMER_PANEL_PARAM);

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
    <MasterDetailLayout
      hasSelection={hasSelection}
      header={
        <>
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
              ariaLabel={CUSTOMERS_MESSAGES.searchLabel}
            />
          </div>
        </>
      }
      list={
        <>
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
                    {CUSTOMERS_MESSAGES.clearSearch}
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
        </>
      }
      detail={
        <CustomerDetailPanel
          phone={selectedPhone}
          onClose={() => setSelectedPhone(null)}
          onCustomerUpdated={(nextPhone) => {
            setSelectedPhone(nextPhone);
            retry();
          }}
        />
      }
    />
  );
}
