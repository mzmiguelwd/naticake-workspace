import { AppError } from '../../shared/errors/app-error.js';
import { combosRepository } from './combos.repository.js';
import type { CreateComboInput, ListCombosQuery, UpdateComboInput } from './combos.schemas.js';

function serializeCombo(combo: Awaited<ReturnType<typeof combosRepository.findMany>>[number]) {
  return {
    id: combo.id,
    name: combo.name,
    description: combo.description,
    discountAmount: Number(combo.discountAmount),
    isActive: combo.isActive,
    createdAt: combo.createdAt.toISOString(),
    updatedAt: combo.updatedAt.toISOString(),
  };
}

export const combosService = {
  async list(query: ListCombosQuery) {
    const combos = await combosRepository.findMany(query.onlyActive);
    return combos.map(serializeCombo);
  },

  async getById(id: string) {
    const combo = await combosRepository.findById(id);
    if (!combo) {
      throw new AppError('Combo no encontrado.', 404, 'COMBO_NOT_FOUND');
    }
    return serializeCombo(combo);
  },

  async create(input: CreateComboInput) {
    const created = await combosRepository.create(input);
    return serializeCombo(created);
  },

  async update(id: string, input: UpdateComboInput) {
    const existing = await combosRepository.findById(id);
    if (!existing) {
      throw new AppError('Combo no encontrado.', 404, 'COMBO_NOT_FOUND');
    }
    const updated = await combosRepository.update(id, input);
    return serializeCombo(updated);
  },

  async remove(id: string) {
    const existing = await combosRepository.findById(id);
    if (!existing) {
      throw new AppError('Combo no encontrado.', 404, 'COMBO_NOT_FOUND');
    }
    await combosRepository.delete(id);
  },
};
