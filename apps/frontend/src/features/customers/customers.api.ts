import { request } from '../../lib/http';
import { CUSTOMERS_PATH } from './customers.constants';
import type { CustomerDetail, CustomerSearchParams, PaginatedCustomers } from './customers.types';

function buildSearchQuery({ search, page }: CustomerSearchParams): string {
  const params = new URLSearchParams({ page: String(page) });
  if (search) params.set('search', search);

  return params.toString();
}

export const customersApi = {
  search: (params: CustomerSearchParams) =>
    request<PaginatedCustomers>(`${CUSTOMERS_PATH}?${buildSearchQuery(params)}`),

  getDetail: (phone: string) =>
    request<CustomerDetail>(`${CUSTOMERS_PATH}/${encodeURIComponent(phone)}`),
};
