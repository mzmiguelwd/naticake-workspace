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

/** Changes a user's name, email, role, and/or password. */
export async function updateUser(id: string, { password, ...data }: UpdateUserInput) {
  if (data.roleId !== undefined) await assertAssignableRole(data.roleId);

  if (data.email) {
    const existing = await usersRepository.findUserByEmail(data.email);
    if (existing && existing.id !== id) throw usersErrors.emailAlreadyExists();
  }

  const passwordHash = password ? await argon2.hash(password) : undefined;
  const result = await usersRepository.updateUser(id, { ...data, passwordHash });

  if (result.status === 'not_found') throw usersErrors.userNotFound();
  if (result.status === 'last_admin') throw usersErrors.lastAdminRoleChange();
  if (result.status === 'email_taken') throw usersErrors.emailAlreadyExists();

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

/** Permanently deletes a user who has no associated business records. */
export async function deleteUser(id: string, requesterId: string): Promise<void> {
  if (id === requesterId) throw usersErrors.cannotDeleteSelf();

  const result = await usersRepository.deleteUser(id);

  if (result.status === 'not_found') throw usersErrors.userNotFound();
  if (result.status === 'dev_protected') throw usersErrors.cannotDeleteDev();
  if (result.status === 'last_admin') throw usersErrors.lastAdminDeletion();
  if (result.status === 'has_activity') throw usersErrors.userHasActivity();

  invalidateUserCache(id);
}
