import argon2 from 'argon2';

import { invalidateUserCache } from '../auth/index.js';
import { usersErrors } from './users.errors.js';
import * as usersRepository from './users.repository.js';
import type { CreateUserInput, UpdateUserInput, UserListFilters } from './users.types.js';

async function assertAssignableRole(roleId: string): Promise<void> {
  const role = await usersRepository.findAssignableRole(roleId);

  if (!role) throw usersErrors.invalidRole();
}

export function listUsers(filters: UserListFilters) {
  return usersRepository.findUsers(filters);
}

export async function getUserProfile(id: string) {
  const user = await usersRepository.findUserById(id);

  if (!user) throw usersErrors.userNotFound();

  return user;
}

export function listAssignableRoles() {
  return usersRepository.findAssignableRoles();
}

export async function createUser({ password, ...data }: CreateUserInput) {
  if (await usersRepository.findUserByUsername(data.username)) {
    throw usersErrors.usernameAlreadyExists();
  }

  if (data.email && (await usersRepository.findUserByEmail(data.email))) {
    throw usersErrors.emailAlreadyExists();
  }

  await assertAssignableRole(data.roleId);

  const passwordHash = await argon2.hash(password);
  const result = await usersRepository.createUser(data, passwordHash);

  if (result.status === 'username_taken') throw usersErrors.usernameAlreadyExists();
  if (result.status === 'email_taken') throw usersErrors.emailAlreadyExists();

  return result.user;
}

/** Changes a user's name and/or role. */
export async function updateUser(id: string, input: UpdateUserInput) {
  if (input.roleId !== undefined) await assertAssignableRole(input.roleId);

  const result = await usersRepository.updateUser(id, input);

  if (result.status === 'not_found') throw usersErrors.userNotFound();
  if (result.status === 'last_admin') throw usersErrors.lastAdminRoleChange();

  // Invalidate only after the transaction has been confirmed (name and role are cached in auth).
  invalidateUserCache(id);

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
