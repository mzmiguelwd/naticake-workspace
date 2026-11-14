export interface Customer {
  phone: string;
  name: string | null;
  isTest: boolean;
  createdAt: Date;
  updatedAt: Date;
  firstOrderAt: Date | null;
  lastOrderAt: Date | null;
  totalOrders: number;
}

/** Operations scoped to one normalized phone, inside a locked transaction. */
export interface CustomerIdentitySession {
  find(): Promise<Customer | null>;
  isTestPhone(): Promise<boolean>;
  create(name: string | null, isTest: boolean): Promise<Customer>;
  assignName(name: string, previousName: string | null): Promise<Customer>;
}

export interface CustomersRepository {
  withPhoneIdentity<T>(
    phone: string,
    operation: (session: CustomerIdentitySession) => Promise<T>,
  ): Promise<T>;
}
