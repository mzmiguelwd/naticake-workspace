import { prisma } from '../../shared/db/prisma.js';
import type { CreateComboInput, UpdateComboInput } from './combos.schemas.js';

export const combosRepository = {
  findMany(onlyActive?: boolean) {
    return prisma.combo.findMany({
      where: onlyActive ? { isActive: true } : undefined,
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });
  },

  findById(id: string) {
    return prisma.combo.findUnique({ where: { id } });
  },

  create(data: CreateComboInput) {
    return prisma.combo.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        discountAmount: data.discountAmount,
        isActive: data.isActive,
      },
    });
  },

  update(id: string, data: UpdateComboInput) {
    return prisma.combo.update({
      where: { id },
      data,
    });
  },

  delete(id: string) {
    return prisma.combo.delete({ where: { id } });
  },
};
