import { combosErrors } from './combos.errors.js';
import { combosRepository } from './combos.repository.js';
import type { CreateComboInput, ListCombosQuery, UpdateComboInput } from './combos.schemas.js';
import type { ComboDto } from './combos.types.js';

async function requireCombo(id: string): Promise<ComboDto> {
  const combo = await combosRepository.findById(id);
  if (!combo) throw combosErrors.comboNotFound();
  return combo;
}

/** Active combos, for the public storefront. */
export function listActiveCombos(): Promise<ComboDto[]> {
  return combosRepository.findMany(true);
}

export const combosService = {
  list(query: ListCombosQuery): Promise<ComboDto[]> {
    return combosRepository.findMany(query.onlyActive);
  },

  getById(id: string): Promise<ComboDto> {
    return requireCombo(id);
  },

  create(input: CreateComboInput): Promise<ComboDto> {
    return combosRepository.create(input);
  },

  async update(id: string, input: UpdateComboInput): Promise<ComboDto> {
    await requireCombo(id);
    return combosRepository.update(id, input);
  },

  async remove(id: string): Promise<void> {
    await requireCombo(id);
    await combosRepository.delete(id);
  },
};
