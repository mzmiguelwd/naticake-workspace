import type { UserStatusFilter } from './users.types';

/** Field limits. They must match the backend (apps/backend/src/modules/users/users.constants.ts). */
export const USER_NAME_MAX_LENGTH = 100;
export const USER_USERNAME_MIN_LENGTH = 3;
export const USER_USERNAME_MAX_LENGTH = 50;
export const USER_EMAIL_MAX_LENGTH = 254;
export const USER_PASSWORD_MIN_LENGTH = 12;
export const USER_PASSWORD_MAX_LENGTH = 128;

/** Stable error codes sent by the backend (apps/backend/src/modules/users/users.errors.ts). */
export const USERS_ERROR_CODES = {
  usernameAlreadyExists: 'USERNAME_ALREADY_EXISTS',
  emailAlreadyExists: 'EMAIL_ALREADY_EXISTS',
  invalidRole: 'INVALID_ROLE',
  userNotFound: 'USER_NOT_FOUND',
  lastAdmin: 'LAST_ADMIN',
  userHasActivity: 'USER_HAS_ACTIVITY',
  validation: 'VALIDATION_ERROR',
} as const;

const ROLE_LABELS: Record<string, string> = {
  Admin: 'Administrador',
  Cashier: 'Cajero',
  Kitchen: 'Cocina',
};

/** Label shown to the end user for a role name coming from the API. */
export function roleLabel(name: string): string {
  return ROLE_LABELS[name] ?? name;
}

/** Error code -> form field it belongs to. */
export const USER_ERROR_FIELDS = {
  [USERS_ERROR_CODES.usernameAlreadyExists]: 'username',
  [USERS_ERROR_CODES.emailAlreadyExists]: 'email',
  [USERS_ERROR_CODES.invalidRole]: 'roleId',
} as const;

export const USER_PASSWORD_HINT = `Debe tener entre ${USER_PASSWORD_MIN_LENGTH} y ${USER_PASSWORD_MAX_LENGTH} caracteres.`;

export const USERS_FIRST_PAGE = 1;

export const STATUS_FILTER_OPTIONS = [
  { value: 'active', label: 'Activos' },
  { value: 'inactive', label: 'Inactivos' },
] as const;

/** Validates the raw value of the status <select>: no cast needed. */
export function toStatusFilter(value: string): UserStatusFilter | undefined {
  return STATUS_FILTER_OPTIONS.find((option) => option.value === value)?.value;
}

/** Messages shown to the end user (Spanish). */
export const USERS_MESSAGES = {
  loadFailed: 'No pudimos cargar los usuarios.',
  rolesLoadFailed: 'No pudimos cargar los cargos.',
  statusChangeFailed: 'No pudimos cambiar el estado del usuario.',
  deleteFailed: 'No pudimos eliminar el usuario.',
  created: 'Usuario creado correctamente.',
  updated: 'Usuario actualizado correctamente.',
  activated: 'Usuario activado correctamente.',
  deactivated: 'Usuario desactivado correctamente.',
  deleted: 'Usuario eliminado correctamente.',
} as const;
