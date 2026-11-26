import { describe, expect, it } from 'vitest';

import { Prisma } from '../../../generated/prisma/client.js';
import {
  isForeignKeyViolation,
  isRecordNotFound,
  isTransactionConflict,
  isUniqueViolation,
} from '../prisma-errors.js';

function prismaError(code: string) {
  return new Prisma.PrismaClientKnownRequestError(`Error ${code}`, {
    code,
    clientVersion: '7',
  });
}

describe.each([
  { name: 'isUniqueViolation', matcher: isUniqueViolation, expectedCode: 'P2002' },
  { name: 'isRecordNotFound', matcher: isRecordNotFound, expectedCode: 'P2025' },
  { name: 'isForeignKeyViolation', matcher: isForeignKeyViolation, expectedCode: 'P2003' },
  { name: 'isTransactionConflict', matcher: isTransactionConflict, expectedCode: 'P2034' },
])('$name ($expectedCode)', ({ matcher, expectedCode }) => {
  it('returns true only for its matching Prisma error code', () => {
    const otherCode = expectedCode === 'P2002' ? 'P2025' : 'P2002';

    expect(matcher(prismaError(expectedCode))).toBe(true);
    expect(matcher(prismaError(otherCode))).toBe(false);
    expect(matcher(new Error('Regular error'))).toBe(false);
  });
});
