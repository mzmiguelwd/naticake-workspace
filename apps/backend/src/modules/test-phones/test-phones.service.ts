import { testPhonesErrors } from './test-phones.errors.js';
import type { TestPhonesRepository } from './test-phones.types.js';

export function createTestPhonesService(repository: TestPhonesRepository) {
  return {
    list: () => repository.list(),

    async create(phone: string, label: string | null) {
      const result = await repository.create(phone, label);

      if (result.status === 'real_customer') throw testPhonesErrors.phoneInUseByRealCustomer();
      if (result.status === 'already_registered') throw testPhonesErrors.alreadyRegistered();

      return result.testPhone;
    },

    async updateLabel(phone: string, label: string | null) {
      const item = await repository.updateLabel(phone, label);
      if (!item) throw testPhonesErrors.notFound();

      return item;
    },

    async remove(phone: string) {
      if (!(await repository.remove(phone))) throw testPhonesErrors.notFound();
    },
  };
}

export type TestPhonesService = ReturnType<typeof createTestPhonesService>;
