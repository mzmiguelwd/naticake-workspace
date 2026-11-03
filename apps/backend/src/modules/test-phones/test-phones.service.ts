import { httpErrors } from '../../shared/errors/app-error.js';
import type { TestPhonesRepository } from './test-phones.types.js';

import { testPhoneNotFound } from './test-phones.errors.js';

export function createTestPhonesService(repository: TestPhonesRepository) {
  return {
    list: () => repository.list(),
    async create(phone: string, label: string | null) {
      // Errors must propagate: unavailable classification never means available identity.
      const identity = await repository.classifyPhone(phone);
      if (identity === 'REAL') {
        throw httpErrors.conflict(
          'PHONE_IN_USE_BY_REAL_CUSTOMER',
          'El teléfono no puede registrarse como prueba porque pertenece a un cliente real',
        );
      }
      if (identity !== 'ABSENT' && identity !== 'TEST') {
        throw new Error('No fue posible comprobar la identidad del teléfono');
      }
      return repository.create(phone, label);
    },
    async updateLabel(phone: string, label: string | null) {
      const item = await repository.updateLabel(phone, label);
      if (!item) throw testPhoneNotFound();
      return item;
    },
    async remove(phone: string) {
      if (!(await repository.remove(phone))) throw testPhoneNotFound();
    },
  };
}
export type TestPhonesService = ReturnType<typeof createTestPhonesService>;
