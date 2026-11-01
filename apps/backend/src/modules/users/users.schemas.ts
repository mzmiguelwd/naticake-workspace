import { httpErrors } from '../../shared/errors/app-error.js';
import type {
  CreateUserInput,
  UpdateUserInput,
  UpdateUserStatusInput,
  UserListFilters,
} from './users.types.js';

function asObject(value: unknown): Record<string, unknown> {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) {
    throw httpErrors.badRequest('INVALID_BODY', 'El cuerpo de la solicitud no es válido.');
  }

  return value as Record<string, unknown>;
}

function requiredString(value: unknown, field: string): string {
  if (typeof value !== 'string' || !value.trim()) {
    throw httpErrors.badRequest('INVALID_INPUT', `El campo ${field} es obligatorio.`);
  }

  return value.trim();
}

export function parseUserListQuery(query: unknown): UserListFilters {
  const values = asObject(query);

  const rawPage = values.page ?? '1';
  const page = Number(rawPage);

  if (!Number.isInteger(page) || page < 1) {
    throw httpErrors.badRequest('INVALID_PAGE', 'La página debe ser un entero mayor o igual a 1.');
  }

  const roleId = values.roleId === undefined ? undefined : requiredString(values.roleId, 'roleId');

  const status = values.status;

  if (status !== undefined && status !== 'active' && status !== 'inactive') {
    throw httpErrors.badRequest('INVALID_STATUS', 'El estado debe ser active o inactive.');
  }

  return {
    page,
    ...(roleId ? { roleId } : {}),
    ...(status ? { status } : {}),
  };
}

export function parseCreateUserBody(body: unknown): CreateUserInput {
  const values = asObject(body);

  const name = requiredString(values.name, 'name');
  const email = requiredString(values.email, 'email');
  const password = requiredString(values.password, 'password');
  const roleId = requiredString(values.roleId, 'roleId');

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw httpErrors.badRequest('INVALID_EMAIL', 'El correo no es válido.');
  }

  if (password.length < 12) {
    throw httpErrors.badRequest(
      'WEAK_PASSWORD',
      'La contraseña debe tener al menos 12 caracteres.',
    );
  }

  return { name, email, password, roleId };
}

export function parseUpdateUserBody(body: unknown): UpdateUserInput {
  const values = asObject(body);
  const input: UpdateUserInput = {};

  if (values.name !== undefined) {
    input.name = requiredString(values.name, 'name');
  }

  if (values.roleId !== undefined) {
    input.roleId = requiredString(values.roleId, 'roleId');
  }

  if (Object.keys(input).length === 0) {
    throw httpErrors.badRequest(
      'EMPTY_UPDATE',
      'Debes proporcionar al menos un campo para actualizar.',
    );
  }

  return input;
}

export function parseUpdateUserStatusBody(body: unknown): UpdateUserStatusInput {
  const values = asObject(body);

  if (typeof values.isActive !== 'boolean') {
    throw httpErrors.badRequest('INVALID_STATUS', 'El campo isActive debe ser booleano.');
  }

  return { isActive: values.isActive };
}
