export interface TestPhone {
  phone: string;
  label: string | null;
  createdAt: Date;
}

/** Internal identity classification; never return Customer data to the HTTP layer. */
export type PhoneIdentity = 'ABSENT' | 'REAL' | 'TEST';

/** Phone arguments must already be normalized with normalizePhone at the input boundary. */
export interface TestPhonesRepository {
  classifyPhone(phone: string): Promise<PhoneIdentity>;
  list(): Promise<TestPhone[]>;
  create(phone: string, label: string | null): Promise<TestPhone>;
  updateLabel(phone: string, label: string | null): Promise<TestPhone | null>;
  remove(phone: string): Promise<boolean>;
}
