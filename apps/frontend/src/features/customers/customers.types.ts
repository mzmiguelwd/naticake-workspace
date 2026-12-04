/** Mirrors the backend contract (apps/backend/src/modules/customers/customers.types.ts). */

import type { OrderPaymentStatus, OrderStatus } from '../orders/orders.types';

export type { OrderPaymentStatus, OrderStatus };

export type CustomerListItem = {
  phone: string;
  name: string | null;
  /** Dates include all non-cancelled orders; `totalOrders` counts paid orders. */
  firstOrderAt: string | null;
  lastOrderAt: string | null;
  totalOrders: number;
  deliveredOrders: number;
  createdAt: string;
};

/** `total` is absent when the user lacks `orders:view_financials`. */
export type CustomerOrder = {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  isTest: boolean;
  createdAt: string;
  total?: number;
};

/** `totalSpent` and `pendingBalance` are absent when the user lacks `orders:view_financials`. */
export type CustomerDetail = CustomerListItem & {
  totalSpent?: number;
  pendingBalance?: number;
  orders: CustomerOrder[];
};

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

export type UpdateCustomerInput = {
  name?: string | null;
  phone?: string;
  reason?: string | null;
};
