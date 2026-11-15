import { Prisma } from '../../generated/prisma/client.js';

/** Prisma error codes the application reacts to. */
export const PRISMA_ERROR_CODES = {
  uniqueViolation: 'P2002',
  recordNotFound: 'P2025',
} as const;

function hasPrismaCode(error: unknown, code: string): boolean {
  return error instanceof Prisma.PrismaClientKnownRequestError && error.code === code;
}

/** True when a write failed because it would duplicate a unique value. */
export function isUniqueViolation(error: unknown): boolean {
  return hasPrismaCode(error, PRISMA_ERROR_CODES.uniqueViolation);
}

/** True when an update or delete targeted a record that does not exist. */
export function isRecordNotFound(error: unknown): boolean {
  return hasPrismaCode(error, PRISMA_ERROR_CODES.recordNotFound);
}
