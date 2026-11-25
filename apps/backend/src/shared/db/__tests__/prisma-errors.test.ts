import { describe, expect, it } from 'vitest';

import { Prisma } from '../../../generated/prisma/client.js';
import { isUniqueViolation } from '../prisma-errors.js';

describe('isUniqueViolation', () => {
  it('returns true for a Prisma unique constraint violation', () => {
    const error = new Prisma.PrismaClientKnownRequestError('Unique constraint failed', {
      code: 'P2002',
      clientVersion: '7',
    });

    expect(isUniqueViolation(error)).toBe(true);
  });

  it('returns false for a different Prisma error code', () => {
    const error = new Prisma.PrismaClientKnownRequestError('Record not found', {
      code: 'P2025',
      clientVersion: '7',
    });

    expect(isUniqueViolation(error)).toBe(false);
  });

  it('returns false for a regular error', () => {
    expect(isUniqueViolation(new Error('Something went wrong'))).toBe(false);
  });
});
