import { beforeEach, describe, expect, it, vi } from 'vitest';

vi.mock('argon2', () => ({
  default: { hash: vi.fn().mockResolvedValue('hashed-password') },
}));

vi.mock('../../auth/auth.cache.js', () => ({
  invalidateUserCache: vi.fn(),
}));

vi.mock('../users.repository.js', () => ({
  findUsers: vi.fn(),
  findUserByEmail: vi.fn(),
  findAssignableRole: vi.fn(),
  createUser: vi.fn(),
  updateUserSafely: vi.fn(),
  updateUserStatusSafely: vi.fn(),
}));

import { invalidateUserCache } from '../../auth/auth.cache.js';
import * as usersRepository from '../users.repository.js';
import { createUser, listUsers, updateUser, updateUserStatus } from '../users.service.js';

const role = { id: 'role-cashier', name: 'Cashier', systemRole: null };
const user = {
  id: 'user-1',
  name: 'Cajero',
  email: 'cajero@naticake.test',
  isActive: true,
  lastLoginAt: null,
  createdAt: new Date('2030-01-01T00:00:00.000Z'),
  role,
};

beforeEach(() => {
  vi.clearAllMocks();
});

describe('users service', () => {
  it('delegates listing to the repository', async () => {
    const result = {
      data: [user],
      pagination: { page: 1, pageSize: 20 as const, total: 1, totalPages: 1 },
    };
    vi.mocked(usersRepository.findUsers).mockResolvedValue(result);

    await expect(listUsers({ page: 1, status: 'active' })).resolves.toEqual(result);
    expect(usersRepository.findUsers).toHaveBeenCalledWith({ page: 1, status: 'active' });
  });

  it('normalizes input, validates the role, hashes the password and creates a user', async () => {
    vi.mocked(usersRepository.findUserByEmail).mockResolvedValue(null);
    vi.mocked(usersRepository.findAssignableRole).mockResolvedValue(role);
    vi.mocked(usersRepository.createUser).mockResolvedValue(user);

    await expect(
      createUser({
        name: '  Cajero ',
        email: ' CAJERO@NATICake.TEST ',
        password: 'Password123!',
        roleId: role.id,
      }),
    ).resolves.toEqual(user);

    expect(usersRepository.findUserByEmail).toHaveBeenCalledWith('cajero@naticake.test');
    expect(usersRepository.createUser).toHaveBeenCalledWith(
      {
        name: 'Cajero',
        email: 'cajero@naticake.test',
        password: 'Password123!',
        roleId: role.id,
      },
      'hashed-password',
    );
  });

  it('rejects duplicate emails and invalid roles', async () => {
    vi.mocked(usersRepository.findUserByEmail).mockResolvedValue(user);

    await expect(
      createUser({
        name: 'Otro',
        email: 'cajero@naticake.test',
        password: 'Password123!',
        roleId: role.id,
      }),
    ).rejects.toMatchObject({ status: 409, code: 'EMAIL_ALREADY_EXISTS' });

    vi.mocked(usersRepository.findUserByEmail).mockResolvedValue(null);
    vi.mocked(usersRepository.findAssignableRole).mockResolvedValue(null);

    await expect(
      createUser({
        name: 'Otro',
        email: 'otro@naticake.test',
        password: 'Password123!',
        roleId: 'role-dev',
      }),
    ).rejects.toMatchObject({ status: 400, code: 'INVALID_ROLE' });
  });

  it('updates a user and invalidates the cache when the role changes', async () => {
    vi.mocked(usersRepository.findAssignableRole).mockResolvedValue(role);
    vi.mocked(usersRepository.updateUserSafely).mockResolvedValue({
      status: 'updated',
      user,
    });

    await expect(updateUser(user.id, { name: 'Cajero nuevo', roleId: role.id })).resolves.toEqual(
      user,
    );
    expect(invalidateUserCache).toHaveBeenCalledWith(user.id);
  });

  it('maps update and status mutation failures to HTTP errors', async () => {
    vi.mocked(usersRepository.updateUserSafely).mockResolvedValue({ status: 'not_found' });
    await expect(updateUser('missing', { name: 'Nuevo' })).rejects.toMatchObject({
      status: 404,
      code: 'USER_NOT_FOUND',
    });

    vi.mocked(usersRepository.updateUserStatusSafely).mockResolvedValue({
      status: 'last_admin',
    });
    await expect(updateUserStatus('admin', false)).rejects.toMatchObject({
      status: 409,
      code: 'LAST_ADMIN',
    });
  });

  it('changes status and invalidates the user cache', async () => {
    const inactiveUser = { ...user, isActive: false };
    vi.mocked(usersRepository.updateUserStatusSafely).mockResolvedValue({
      status: 'updated',
      user: inactiveUser,
    });

    await expect(updateUserStatus(user.id, false)).resolves.toEqual(inactiveUser);
    expect(invalidateUserCache).toHaveBeenCalledWith(user.id);
  });
});
