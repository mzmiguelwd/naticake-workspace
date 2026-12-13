import { describe, expect, it } from 'vitest';

import type { User } from '../users.types';
import {
  buildCreateUserInput,
  buildUserUpdate,
  canChangeUserStatus,
  canCreateUser,
  canEditUser,
  filterUsersOnPage,
  getInitials,
} from '../users.utils';

const user = (overrides: Partial<User> = {}): User => ({
  id: 'u1',
  username: 'natalia.caja',
  name: 'Natalia Burbano',
  email: null,
  isActive: true,
  lastLoginAt: null,
  createdAt: '2026-01-01T00:00:00.000Z',
  role: { id: 'r-cashier', name: 'Cashier', systemRole: null },
  ...overrides,
});

describe('getInitials', () => {
  it('takes up to two initials and falls back to U', () => {
    expect(getInitials('natalia burbano gómez')).toBe('NB');
    expect(getInitials('  ')).toBe('U');
  });
});

describe('filterUsersOnPage', () => {
  it('matches name, username or email', () => {
    const users = [user(), user({ id: 'u2', name: 'Miguel', username: 'miguel', email: 'm@x.co' })];
    expect(filterUsersOnPage(users, 'CAJA').map((u) => u.id)).toEqual(['u1']);
    expect(filterUsersOnPage(users, 'm@x').map((u) => u.id)).toEqual(['u2']);
    expect(filterUsersOnPage(users, ' ')).toHaveLength(2);
  });
});

describe('permissions on a user', () => {
  it('keeps support accounts out and stops changing your own status', () => {
    const dev = user({ role: { id: 'r-dev', name: 'Dev', systemRole: 'DEV' } });
    expect(canEditUser(dev)).toBe(false);
    expect(canChangeUserStatus(user(), 'u1')).toBe(false);
    expect(canChangeUserStatus(user(), 'u2')).toBe(true);
  });
});

describe('new user', () => {
  const values = {
    name: ' Ana ',
    username: ' ana.caja ',
    email: ' ',
    password: 'contraseña-segura',
    roleId: 'r1',
  };

  it('needs a name, a 3+ character username, a 12+ character password and a role', () => {
    expect(canCreateUser(values)).toBe(true);
    expect(canCreateUser({ ...values, password: 'corta' })).toBe(false);
    expect(canCreateUser({ ...values, roleId: '' })).toBe(false);
  });

  it('trims the fields and sends a blank email as null', () => {
    expect(buildCreateUserInput(values)).toEqual({
      name: 'Ana',
      username: 'ana.caja',
      email: null,
      password: 'contraseña-segura',
      roleId: 'r1',
    });
  });
});

describe('buildUserUpdate', () => {
  const same = { name: 'Natalia Burbano', email: '', roleId: 'r-cashier', password: '' };

  it('returns null when nothing changed or the new password is too short', () => {
    expect(buildUserUpdate(user(), same)).toBeNull();
    expect(buildUserUpdate(user(), { ...same, password: 'corta' })).toBeNull();
  });

  it('sends the profile and the password only when one was typed', () => {
    expect(buildUserUpdate(user(), { ...same, email: 'n@x.co' })).toEqual({
      name: 'Natalia Burbano',
      email: 'n@x.co',
      roleId: 'r-cashier',
    });
    expect(buildUserUpdate(user(), { ...same, password: 'nueva-contraseña' })).toMatchObject({
      password: 'nueva-contraseña',
    });
  });
});
