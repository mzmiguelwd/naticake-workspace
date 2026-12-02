import { useCallback, useState } from 'react';

import { useDebounce } from '../../hooks/useDebounce';
import { useRequest } from '../../hooks/useRequest';
import { customersApi } from './customers.api';
import { CUSTOMERS_MESSAGES, FIRST_PAGE, SEARCH_DEBOUNCE_MS } from './customers.constants';
import type { CustomerDetail, PaginatedCustomers } from './customers.types';

/** Search box state: the request fires SEARCH_DEBOUNCE_MS after the user stops typing. */
export function useCustomerSearch() {
  const [searchValue, setSearchValue] = useState('');
  const [page, setPage] = useState(FIRST_PAGE);
  const debouncedSearch = useDebounce(searchValue.trim(), SEARCH_DEBOUNCE_MS);

  const result = useRequest<PaginatedCustomers>(
    () => customersApi.search({ search: debouncedSearch, page }),
    [debouncedSearch, page],
    CUSTOMERS_MESSAGES.loadFailed,
  );

  const setSearch = useCallback((value: string) => {
    setSearchValue(value);
    setPage(FIRST_PAGE);
  }, []);

  const isDebouncing = searchValue.trim() !== debouncedSearch;

  return {
    ...result,
    search: searchValue,
    setSearch,
    page,
    setPage,
    isSearching: isDebouncing || result.isLoading,
  };
}

export function useCustomerDetail(phone: string | null) {
  return useRequest<CustomerDetail | null>(
    () => (phone === null ? Promise.resolve(null) : customersApi.getDetail(phone)),
    [phone],
    CUSTOMERS_MESSAGES.loadFailed,
  );
}
