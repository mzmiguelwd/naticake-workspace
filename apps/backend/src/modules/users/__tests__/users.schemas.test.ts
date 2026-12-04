import { describe, expect, it } from 'vitest';
import type { z } from 'zod';

import { MAX_PAGE } from '../../../shared/http/pagination.js';
import {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  updateUserStatusSchema,
  userIdParamsSchema,
} from '../users.schemas.js';

const ROLE_ID = '3f2b8c1e-5d4a-4b7e-9c1a-2d6e8f0a1b3c';

const validCreateBody = {
  username: 'cajero',
  name: 'Cajero',
  email: 'cajero@naticake.test',
  password: 'Password123!',
  roleId: ROLE_ID,
};

/** Paths of the fields that fail validation. Fails the test if the input is actually valid. */
function failedFields(schema: z.ZodType, input: unknown): string[] {
  const result = schema.safeParse(input);

  if (result.success) throw new Error('Expected validation to fail');

  return result.error.issues.map((issue) => issue.path.join('.'));
}

describe('listUsersQuerySchema', () => {
  it('coerces the page and keeps valid filters', () => {
    expect(listUsersQuerySchema.parse({ page: '2', roleId: ROLE_ID, status: 'active' })).toEqual({
      page: 2,
      roleId: ROLE_ID,
      status: 'active',
    });
  });

  it('defaults to the first page', () => {
    expect(listUsersQuerySchema.parse({})).toEqual({ page: 1 });
  });

  it.each([
    ['page', { page: '0' }],
    ['page', { page: '1.5' }],
    ['page', { page: 'abc' }],
    ['page', { page: String(MAX_PAGE + 1) }],
    ['status', { status: 'pending' }],
    ['roleId', { roleId: 'not-a-uuid' }],
  ])('rejects an invalid %s', (field, query) => {
    expect(failedFields(listUsersQuerySchema, query)).toEqual([field]);
  });
});

describe('createUserSchema', () => {
  it('trims the name and normalizes the email', () => {
    expect(
      createUserSchema.parse({
        ...validCreateBody,
        name: '  Cajero  ',
        email: '  Cajero@Naticake.TEST ',
      }),
    ).toEqual(validCreateBody);
  });

  it('never alters the password', () => {
    const password = '  spaces around 123  ';

    expect(createUserSchema.parse({ ...validCreateBody, password }).password).toBe(password);
  });

  it('accepts passwords at the length limits', () => {
    expect(
      createUserSchema.safeParse({ ...validCreateBody, password: 'a'.repeat(12) }).success,
    ).toBe(true);
    expect(
      createUserSchema.safeParse({ ...validCreateBody, password: 'a'.repeat(128) }).success,
    ).toBe(true);
  });

  it.each([
    ['name', { name: '   ' }],
    ['name', { name: 'a'.repeat(101) }],
    ['email', { email: 'not-an-email' }],
    ['email', { email: `${'a'.repeat(250)}@naticake.test` }],
    ['password', { password: 'a'.repeat(11) }],
    ['password', { password: 'a'.repeat(129) }],
    ['roleId', { roleId: 'not-a-uuid' }],
  ])('rejects an invalid %s', (field, override) => {
    expect(failedFields(createUserSchema, { ...validCreateBody, ...override })).toEqual([field]);
  });

  it('reports every failing field at once', () => {
    expect(failedFields(createUserSchema, {})).toEqual(
      expect.arrayContaining(['name', 'username', 'password', 'roleId']),
    );
  });

  it('rejects unknown fields', () => {
    expect(createUserSchema.safeParse({ ...validCreateBody, isActive: true }).success).toBe(false);
  });
});

describe('updateUserSchema', () => {
  it('accepts a name, a role, or both', () => {
    expect(updateUserSchema.parse({ name: '  Nuevo nombre ' })).toEqual({ name: 'Nuevo nombre' });
    expect(updateUserSchema.parse({ roleId: ROLE_ID })).toEqual({ roleId: ROLE_ID });
    expect(updateUserSchema.parse({ name: 'Nuevo', roleId: ROLE_ID })).toEqual({
      name: 'Nuevo',
      roleId: ROLE_ID,
    });
  });

  it('requires at least one editable field', () => {
    const result = updateUserSchema.safeParse({});

    expect(result.success).toBe(false);
    expect(result.error?.issues[0]?.message).toBe(
      'Debes proporcionar al menos un campo para actualizar.',
    );
  });

  it('rejects an empty name and an invalid role', () => {
    expect(failedFields(updateUserSchema, { name: '   ' })).toEqual(['name']);
    expect(failedFields(updateUserSchema, { roleId: 'not-a-uuid' })).toEqual(['roleId']);
  });

  it('rejects unknown fields, such as the username', () => {
    expect(updateUserSchema.safeParse({ name: 'Nuevo', username: 'otro_usuario' }).success).toBe(
      false,
    );
  });
});

describe('updateUserStatusSchema', () => {
  it('requires a boolean', () => {
    expect(updateUserStatusSchema.parse({ isActive: false })).toEqual({ isActive: false });
    expect(failedFields(updateUserStatusSchema, { isActive: 'false' })).toEqual(['isActive']);
    expect(failedFields(updateUserStatusSchema, {})).toEqual(['isActive']);
  });
});

describe('userIdParamsSchema', () => {
  it('requires a UUID', () => {
    expect(userIdParamsSchema.parse({ id: ROLE_ID })).toEqual({ id: ROLE_ID });
    expect(failedFields(userIdParamsSchema, { id: '123' })).toEqual(['id']);
  });
});
