import { describe, expect, it } from 'vitest';

import {
  parseCreateUserBody,
  parseUpdateUserBody,
  parseUpdateUserStatusBody,
  parseUserListQuery,
} from './users.schemas.js';

describe('users schemas', () => {
  it('parses and trims list filters', () => {
    expect(
      parseUserListQuery({ page: '2', roleId: ' role-1 ', status: 'active' }),
    ).toEqual({
      page: 2,
      roleId: 'role-1',
      status: 'active',
    });
  });

  it('rejects invalid list filters', () => {
    expect(() => parseUserListQuery({ page: '0' })).toThrowError(
      expect.objectContaining({ code: 'INVALID_PAGE' }),
    );
    expect(() => parseUserListQuery({ status: 'pending' })).toThrowError(
      expect.objectContaining({ code: 'INVALID_STATUS' }),
    );
  });

  it('parses a create user body and rejects weak passwords', () => {
    expect(
      parseCreateUserBody({
        name: '  Cajero  ',
        email: ' cajero@naticake.test ',
        password: 'Password123!',
        roleId: 'role-cashier',
      }),
    ).toEqual({
      name: 'Cajero',
      email: 'cajero@naticake.test',
      password: 'Password123!',
      roleId: 'role-cashier',
    });

    expect(() =>
      parseCreateUserBody({
        name: 'Cajero',
        email: 'cajero@naticake.test',
        password: 'short',
        roleId: 'role-cashier',
      }),
    ).toThrowError(expect.objectContaining({ code: 'WEAK_PASSWORD' }));
  });

  it('requires at least one editable field', () => {
    expect(() => parseUpdateUserBody({})).toThrowError(
      expect.objectContaining({ code: 'EMPTY_UPDATE' }),
    );
    expect(parseUpdateUserBody({ name: '  Nuevo nombre ' })).toEqual({
      name: 'Nuevo nombre',
    });
  });

  it('requires a boolean status', () => {
    expect(parseUpdateUserStatusBody({ isActive: false })).toEqual({ isActive: false });
    expect(() => parseUpdateUserStatusBody({ isActive: 'false' })).toThrowError(
      expect.objectContaining({ code: 'INVALID_STATUS' }),
    );
  });
});
