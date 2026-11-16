export interface TestPhone {
  phone: string;
  label: string | null;
  createdAt: Date;
}

export type CreateTestPhoneResult =
  | { status: 'created'; testPhone: TestPhone }
  | { status: 'already_registered' }
  | { status: 'real_customer' };

/** Phone arguments must already be normalized with normalizePhone at the input boundary. */
export interface TestPhonesRepository {
  list(): Promise<TestPhone[]>;
  create(phone: string, label: string | null): Promise<CreateTestPhoneResult>;
  updateLabel(phone: string, label: string | null): Promise<TestPhone | null>;
  remove(phone: string): Promise<boolean>;
}
