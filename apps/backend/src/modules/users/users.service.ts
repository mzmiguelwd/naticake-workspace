import argon2 from 'argon2';

import { invalidateUserCache } from '../auth/auth.cache.js';
import { usersErrors } from './users.errors.js';
import * as usersRepository from './users.repository.js';
import type { CreateUserInput, UpdateUserInput, UserListFilters } from './users.types.js';

const PRISMA_UNIQUE_VIOLATION = 'P2002';

function isUniqueViolation(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === PRISMA_UNIQUE_VIOLATION
  );
}

async function assertAssignableRole(roleId: string): Promise<void> {
  const role = await usersRepository.findAssignableRole(roleId);

  if (!role) throw usersErrors.invalidRole();
}

export function listUsers(filters: UserListFilters) {
  return usersRepository.findUsers(filters);
}

export function listAssignableRoles() {
  return usersRepository.findAssignableRoles();
}

export async function createUser({ password, ...data }: CreateUserInput) {
  if (await usersRepository.findUserByEmail(data.email)) {
    throw usersErrors.emailAlreadyExists();
  }

  await assertAssignableRole(data.roleId);

  const passwordHash = await argon2.hash(password);

  try {
    return await usersRepository.createUser(data, passwordHash);
  } catch (error) {
    // Two concurrent requests can both pass the check above: the database is the final guard.
    if (isUniqueViolation(error)) throw usersErrors.emailAlreadyExists();

    throw error;
  }
}

/** Changes a user's name and/or role. */
export async function updateUser(id: string, input: UpdateUserInput) {
  if (input.roleId !== undefined) await assertAssignableRole(input.roleId);

  const result = await usersRepository.updateUser(id, input);

  if (result.status === 'not_found') throw usersErrors.userNotFound();
  if (result.status === 'last_admin') throw usersErrors.lastAdminRoleChange();

  // Invalidate only after the transaction has been confirmed.
  if (input.roleId !== undefined) invalidateUserCache(id);

  return result.user;
}

/** Activates or deactivates a user. */
export async function updateUserStatus(id: string, isActive: boolean) {
  const result = await usersRepository.updateUserStatus(id, isActive);

  if (result.status === 'not_found') throw usersErrors.userNotFound();
  if (result.status === 'last_admin') throw usersErrors.lastAdminDeactivation();

  invalidateUserCache(id);

  return result.user;
}
