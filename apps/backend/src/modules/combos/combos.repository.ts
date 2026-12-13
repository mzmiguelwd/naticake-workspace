import type { Combo } from '../../generated/prisma/client.js';
import { prisma } from '../../shared/db/prisma.js';
import type { CreateComboInput, UpdateComboInput } from './combos.schemas.js';
import type { ComboDto } from './combos.types.js';

const toComboDto = (combo: Combo): ComboDto => ({
  id: combo.id,
  name: combo.name,
  description: combo.description,
  discountAmount: Number(combo.discountAmount),
  isActive: combo.isActive,
  createdAt: combo.createdAt.toISOString(),
  updatedAt: combo.updatedAt.toISOString(),
});

export const combosRepository = {
  async findMany(onlyActive?: boolean): Promise<ComboDto[]> {
    const combos = await prisma.combo.findMany({
      where: onlyActive ? { isActive: true } : undefined,
      orderBy: [{ isActive: 'desc' }, { name: 'asc' }],
    });
    return combos.map(toComboDto);
  },

  async findById(id: string): Promise<ComboDto | null> {
    const combo = await prisma.combo.findUnique({ where: { id } });
    return combo ? toComboDto(combo) : null;
  },

  async create(data: CreateComboInput): Promise<ComboDto> {
    const combo = await prisma.combo.create({
      data: {
        name: data.name,
        description: data.description ?? null,
        discountAmount: data.discountAmount,
        isActive: data.isActive,
      },
    });
    return toComboDto(combo);
  },

  async update(id: string, data: UpdateComboInput): Promise<ComboDto> {
    return toComboDto(await prisma.combo.update({ where: { id }, data }));
  },

  async delete(id: string): Promise<void> {
    await prisma.combo.delete({ where: { id } });
  },
};
