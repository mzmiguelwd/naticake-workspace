/** Mirrors the backend contract (apps/backend/src/modules/customers/customers.types.ts). */

export type OrderStatus =
  'PENDING_PAYMENT' | 'PAID' | 'IN_PREPARATION' | 'READY' | 'DELIVERED' | 'CANCELLED';

export type CustomerListItem = {
  phone: string;
  name: string | null;
  /** Counters only include paid orders. */
  firstOrderAt: string | null;
  lastOrderAt: string | null;
  totalOrders: number;
  createdAt: string;
};

/** `total` is absent when the user lacks `orders:view_financials`. */
export type CustomerOrder = {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  isTest: boolean;
  createdAt: string;
  total?: number;
};

export type CustomerDetail = CustomerListItem & { orders: CustomerOrder[] };

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type PaginatedCustomers = {
  data: CustomerListItem[];
  pagination: PaginationMeta;
};

export type CustomerSearchParams = { search: string; page: number };
