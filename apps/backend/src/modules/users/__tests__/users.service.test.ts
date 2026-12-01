import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('argon2', () => ({
  default: { hash: vi.fn().mockResolvedValue('hashed-password') },
}));

vi.mock('../../auth/index.js', () => ({
  invalidateUserCache: vi.fn(),
}));

vi.mock('../users.repository.js', () => ({
  findUsers: vi.fn(),
  findUserById: vi.fn(),
  findUserByEmail: vi.fn(),
  findUserByUsername: vi.fn(),
  findAssignableRole: vi.fn(),
  findAssignableRoles: vi.fn(),
  createUser: vi.fn(),
  updateUser: vi.fn(),
  updateUserStatus: vi.fn(),
}));

import argon2 from 'argon2';

import { invalidateUserCache } from '../../auth/index.js';
import * as usersRepository from '../users.repository.js';
import {
  createUser,
  getUserProfile,
  listAssignableRoles,
  listUsers,
  updateUser,
  updateUserStatus,
} from '../users.service.js';

const role = { id: 'role-cashier', name: 'Cashier', systemRole: null };
const user = {
  id: 'user-1',
  username: 'cajero',
  name: 'Cajero',
  email: 'cajero@naticake.test',
  isActive: true,
  lastLoginAt: null,
  createdAt: new Date('2030-01-01T00:00:00.000Z'),
  role,
};

const createInput = {
  username: 'cajero',
  name: 'Cajero',
  email: 'cajero@naticake.test',
  password: 'Password123!',
  roleId: role.id,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('listing', () => {
  it('delegates the user list to the repository', async () => {
    const result = {
      data: [user],
      pagination: { page: 1, pageSize: 20, total: 1, totalPages: 1 },
    };
    vi.mocked(usersRepository.findUsers).mockResolvedValue(result);

    await expect(listUsers({ page: 1, status: 'active' })).resolves.toEqual(result);
    expect(usersRepository.findUsers).toHaveBeenCalledWith({ page: 1, status: 'active' });
  });

  it('delegates the assignable roles to the repository', async () => {
    const roles = [{ id: role.id, name: role.name }];
    vi.mocked(usersRepository.findAssignableRoles).mockResolvedValue(roles);

    await expect(listAssignableRoles()).resolves.toEqual(roles);
  });
});

describe('createUser', () => {
  it('hashes the password and keeps it out of the repository data', async () => {
    vi.mocked(usersRepository.findUserByEmail).mockResolvedValue(null);
    vi.mocked(usersRepository.findAssignableRole).mockResolvedValue({ id: role.id });
    vi.mocked(usersRepository.createUser).mockResolvedValue({ status: 'created' as const, user });

    await expect(createUser(createInput)).resolves.toEqual(user);

    expect(argon2.hash).toHaveBeenCalledWith('Password123!');
    expect(usersRepository.createUser).toHaveBeenCalledWith(
      { username: 'cajero', name: 'Cajero', email: 'cajero@naticake.test', roleId: role.id },
      'hashed-password',
    );
  });

  it('looks the email up exactly as received: the schema already normalized it', async () => {
    vi.mocked(usersRepository.findUserByEmail).mockResolvedValue(null);
    vi.mocked(usersRepository.findAssignableRole).mockResolvedValue({ id: role.id });
    vi.mocked(usersRepository.createUser).mockResolvedValue({ status: 'created' as const, user });

    await createUser(createInput);

    expect(usersRepository.findUserByEmail).toHaveBeenCalledWith('cajero@naticake.test');
  });

  it('rejects a duplicated email before hashing the password', async () => {
    vi.mocked(usersRepository.findUserByEmail).mockResolvedValue({ id: 'other-user' });

    await expect(createUser(createInput)).rejects.toMatchObject({
      status: 409,
      code: 'EMAIL_ALREADY_EXISTS',
    });

    expect(argon2.hash).not.toHaveBeenCalled();
    expect(usersRepository.createUser).not.toHaveBeenCalled();
  });

  it('rejects a role that cannot be assigned', async () => {
    vi.mocked(usersRepository.findUserByEmail).mockResolvedValue(null);
    vi.mocked(usersRepository.findAssignableRole).mockResolvedValue(null);

    await expect(createUser({ ...createInput, roleId: 'role-dev' })).rejects.toMatchObject({
      status: 422,
      code: 'INVALID_ROLE',
    });

    expect(usersRepository.createUser).not.toHaveBeenCalled();
  });

  it('maps an email_taken repository result to the duplicate email error', async () => {
    vi.mocked(usersRepository.findUserByEmail).mockResolvedValue(null);
    vi.mocked(usersRepository.findAssignableRole).mockResolvedValue({ id: role.id });
    vi.mocked(usersRepository.createUser).mockResolvedValue({
      status: 'email_taken',
    });

    await expect(createUser(createInput)).rejects.toMatchObject({
      status: 409,
      code: 'EMAIL_ALREADY_EXISTS',
    });
  });

  it('does not hide unexpected repository errors', async () => {
    const failure = new Error('database down');
    vi.mocked(usersRepository.findUserByEmail).mockResolvedValue(null);
    vi.mocked(usersRepository.findAssignableRole).mockResolvedValue({ id: role.id });
    vi.mocked(usersRepository.createUser).mockRejectedValue(failure);

    await expect(createUser(createInput)).rejects.toBe(failure);
  });
});

describe('updateUser', () => {
  it('validates the new role and invalidates the cache when the role changes', async () => {
    vi.mocked(usersRepository.findAssignableRole).mockResolvedValue({ id: role.id });
    vi.mocked(usersRepository.updateUser).mockResolvedValue({ status: 'updated', user });

    await expect(updateUser(user.id, { name: 'Nuevo', roleId: role.id })).resolves.toEqual(user);

    expect(usersRepository.findAssignableRole).toHaveBeenCalledWith(role.id);
    expect(invalidateUserCache).toHaveBeenCalledWith(user.id);
  });

  it('does not check the role but invalidates the cache when only the name changes', async () => {
    vi.mocked(usersRepository.updateUser).mockResolvedValue({ status: 'updated', user });

    await updateUser(user.id, { name: 'Nuevo' });

    expect(usersRepository.findAssignableRole).not.toHaveBeenCalled();
    expect(invalidateUserCache).toHaveBeenCalledWith(user.id);
  });

  it('rejects a role that cannot be assigned without touching the user', async () => {
    vi.mocked(usersRepository.findAssignableRole).mockResolvedValue(null);

    await expect(updateUser(user.id, { roleId: 'role-dev' })).rejects.toMatchObject({
      status: 422,
      code: 'INVALID_ROLE',
    });

    expect(usersRepository.updateUser).not.toHaveBeenCalled();
  });

  it('maps a missing user to a 404', async () => {
    vi.mocked(usersRepository.updateUser).mockResolvedValue({ status: 'not_found' });

    await expect(updateUser('missing', { name: 'Nuevo' })).rejects.toMatchObject({
      status: 404,
      code: 'USER_NOT_FOUND',
    });
  });

  it('refuses to change the role of the last admin and keeps the cache', async () => {
    vi.mocked(usersRepository.findAssignableRole).mockResolvedValue({ id: role.id });
    vi.mocked(usersRepository.updateUser).mockResolvedValue({ status: 'last_admin' });

    await expect(updateUser('admin', { roleId: role.id })).rejects.toMatchObject({
      status: 409,
      code: 'LAST_ADMIN',
    });

    expect(invalidateUserCache).not.toHaveBeenCalled();
  });
});

describe('updateUserStatus', () => {
  it('changes the status and invalidates the user cache', async () => {
    const inactiveUser = { ...user, isActive: false };
    vi.mocked(usersRepository.updateUserStatus).mockResolvedValue({
      status: 'updated',
      user: inactiveUser,
    });

    await expect(updateUserStatus(user.id, false)).resolves.toEqual(inactiveUser);

    expect(usersRepository.updateUserStatus).toHaveBeenCalledWith(user.id, false);
    expect(invalidateUserCache).toHaveBeenCalledWith(user.id);
  });

  it('maps a missing user to a 404', async () => {
    vi.mocked(usersRepository.updateUserStatus).mockResolvedValue({ status: 'not_found' });

    await expect(updateUserStatus('missing', false)).rejects.toMatchObject({
      status: 404,
      code: 'USER_NOT_FOUND',
    });
  });

  it('refuses to deactivate the last admin and keeps the cache', async () => {
    vi.mocked(usersRepository.updateUserStatus).mockResolvedValue({ status: 'last_admin' });

    await expect(updateUserStatus('admin', false)).rejects.toMatchObject({
      status: 409,
      code: 'LAST_ADMIN',
    });

    expect(invalidateUserCache).not.toHaveBeenCalled();
  });
});

describe('getUserProfile', () => {
  it('returns the user profile when found', async () => {
    vi.mocked(usersRepository.findUserById).mockResolvedValue(user);

    await expect(getUserProfile(user.id)).resolves.toEqual(user);
    expect(usersRepository.findUserById).toHaveBeenCalledWith(user.id);
  });

  it('throws 404 USER_NOT_FOUND when the user does not exist', async () => {
    vi.mocked(usersRepository.findUserById).mockResolvedValue(null);

    await expect(getUserProfile('missing')).rejects.toMatchObject({
      status: 404,
      code: 'USER_NOT_FOUND',
    });
  });
});
