import type { z } from 'zod';

import type { OrderPaymentStatus, OrderStatus } from '../../generated/prisma/client.js';
import type { PaginationMetaDto } from '../../shared/http/pagination.js';
import type {
  findOrCreateCustomerSchema,
  searchCustomersQuerySchema,
} from './customers.schemas.js';

/** Input types come from the schemas: the schema is the single source of truth. */
export type FindOrCreateCustomerInput = z.infer<typeof findOrCreateCustomerSchema>;
export type SearchCustomersQuery = z.infer<typeof searchCustomersQuerySchema>;

/** Full customer, for internal callers (orders, bot). Dates are `Date`; ISO strings on the wire. */
export type CustomerDto = {
  phone: string;
  name: string | null;
  isTest: boolean;
  createdAt: Date;
  updatedAt: Date;
  firstOrderAt: Date | null;
  lastOrderAt: Date | null;
  totalOrders: number;
};

export type CustomerListItemDto = {
  phone: string;
  name: string | null;
  firstOrderAt: Date | null;
  lastOrderAt: Date | null;
  totalOrders: number;
  deliveredOrders: number;
  createdAt: Date;
};

/** `total` is present only when the caller has `orders:view_financials`. */
export type CustomerOrderDto = {
  id: string;
  orderNumber: number;
  status: OrderStatus;
  paymentStatus: OrderPaymentStatus;
  isTest: boolean;
  createdAt: Date;
  total?: number;
};

/** `totalSpent` and `pendingBalance` are present only when the caller has `orders:view_financials`. */
export type CustomerDetailDto = CustomerListItemDto & {
  totalSpent?: number;
  pendingBalance?: number;
  orders: CustomerOrderDto[];
};

export type PaginatedCustomersDto = {
  data: CustomerListItemDto[];
  pagination: PaginationMetaDto;
};

/** Operations on one phone, run inside a transaction that holds the phone lock. */
export interface CustomerIdentitySession {
  find(): Promise<CustomerDto | null>;
  isTestPhone(): Promise<boolean>;
  create(name: string | null, isTest: boolean): Promise<CustomerDto>;
  /** Sets the name only if the customer still has none. Returns the stored customer. */
  assignName(name: string): Promise<CustomerDto>;
}
