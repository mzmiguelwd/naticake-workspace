import argon2 from 'argon2';

import { httpErrors } from '../../shared/errors/app-error.js';
import { invalidateUserCache } from '../auth/auth.cache.js';
import * as usersRepository from './users.repository.js';
import type { CreateUserInput, UpdateUserInput, UserListFilters } from './users.types.js';

function normalizeEmail(email: string): string {
  return email.trim().toLowerCase();
}

function isPrismaUniqueError(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'P2002';
}

export async function listUsers(filters: UserListFilters) {
  return usersRepository.findUsers(filters);
}

export async function createUser(input: CreateUserInput) {
  const name = input.name.trim();
  const email = normalizeEmail(input.email);

  if (!name) {
    throw httpErrors.badRequest('INVALID_NAME', 'El nombre es obligatorio.');
  }

  if (!email) {
    throw httpErrors.badRequest('INVALID_EMAIL', 'El correo es obligatorio.');
  }

  if (input.password.length < 12) {
    throw httpErrors.badRequest(
      'WEAK_PASSWORD',
      'La contraseña debe tener al menos 12 caracteres.',
    );
  }

  const existingUser = await usersRepository.findUserByEmail(email);

  if (existingUser) {
    throw httpErrors.conflict('EMAIL_ALREADY_EXISTS', 'Ya existe un usuario con ese correo.');
  }

  const role = await usersRepository.findAssignableRole(input.roleId);

  if (!role) {
    throw httpErrors.badRequest(
      'INVALID_ROLE',
      'El cargo seleccionado no existe o no está permitido.',
    );
  }

  const passwordHash = await argon2.hash(input.password);

  try {
    return await usersRepository.createUser({ ...input, name, email }, passwordHash);
  } catch (error) {
    if (isPrismaUniqueError(error)) {
      throw httpErrors.conflict('EMAIL_ALREADY_EXISTS', 'Ya existe un usuario con ese correo.');
    }

    throw error;
  }
}

/**
 * Modifica el nombre o el cargo de un usuario.
 */
export async function updateUser(id: string, input: UpdateUserInput) {
  if (input.name !== undefined && !input.name.trim()) {
    throw httpErrors.badRequest('INVALID_NAME', 'El nombre es obligatorio.');
  }

  if (input.roleId !== undefined) {
    const role = await usersRepository.findAssignableRole(input.roleId);

    if (!role) {
      throw httpErrors.badRequest(
        'INVALID_ROLE',
        'El cargo seleccionado no existe o no está permitido.',
      );
    }
  }

  const result = await usersRepository.updateUserSafely(id, input);

  if (result.status === 'not_found') {
    throw httpErrors.notFound('El usuario no existe.', 'USER_NOT_FOUND');
  }

  if (result.status === 'last_admin') {
    throw httpErrors.conflict(
      'LAST_ADMIN',
      'No se puede cambiar el cargo del último administrador activo.',
    );
  }

  // Se invalida después de confirmar la transacción.
  if (input.roleId !== undefined) {
    invalidateUserCache(id);
  }

  return result.user;
}

/**
 * Activa o desactiva un usuario.
 */
export async function updateUserStatus(id: string, isActive: boolean) {
  const result = await usersRepository.updateUserStatusSafely(id, isActive);

  if (result.status === 'not_found') {
    throw httpErrors.notFound('El usuario no existe.', 'USER_NOT_FOUND');
  }

  if (result.status === 'last_admin') {
    throw httpErrors.conflict(
      'LAST_ADMIN',
      'No se puede desactivar el último administrador activo.',
    );
  }

  invalidateUserCache(id);

  return result.user;
}

export async function listAssignableRoles() {
  return usersRepository.listAssignableRoles();
}
