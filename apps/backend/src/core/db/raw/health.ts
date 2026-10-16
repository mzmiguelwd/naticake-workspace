import { prisma } from '../prisma.js';

// Las consultas SQL crudas solo se permiten en esta carpeta (regla de HT-10).
export async function pingDatabase(): Promise<void> {
  await prisma.$queryRaw`SELECT 1`;
}
