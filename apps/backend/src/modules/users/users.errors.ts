import { httpErrors } from '../../shared/errors/app-error.js';

/** Stable identifiers the frontend can rely on. */
export const USERS_ERROR_CODES = {
  usernameAlreadyExists: 'USERNAME_ALREADY_EXISTS',
  emailAlreadyExists: 'EMAIL_ALREADY_EXISTS',
  invalidRole: 'INVALID_ROLE',
  userNotFound: 'USER_NOT_FOUND',
  lastAdmin: 'LAST_ADMIN',
  cannotDeleteSelf: 'CANNOT_DELETE_SELF',
  cannotDeleteDev: 'CANNOT_DELETE_DEV',
  userHasActivity: 'USER_HAS_ACTIVITY',
} as const;

/** Messages shown to the end user (Spanish). */
const ERROR_MESSAGES = {
  usernameAlreadyExists: 'Ya existe un usuario con ese nombre de usuario.',
  emailAlreadyExists: 'Ya existe un usuario con ese correo.',
  invalidRole: 'El cargo seleccionado no existe o no está permitido.',
  userNotFound: 'El usuario no existe.',
  lastAdminRoleChange: 'No se puede cambiar el cargo del último administrador activo.',
  lastAdminDeactivation: 'No se puede desactivar el último administrador activo.',
  lastAdminDeletion: 'No se puede eliminar el último administrador activo.',
  cannotDeleteSelf: 'No puedes eliminar tu propia cuenta.',
  cannotDeleteDev: 'No se puede eliminar una cuenta de soporte técnico.',
  userHasActivity: 'Este usuario tiene actividad registrada y no se puede eliminar.',
} as const;

/** Factories, not instances: each thrown error must capture its own stack trace. */
export const usersErrors = {
  usernameAlreadyExists: () =>
    httpErrors.conflict(
      USERS_ERROR_CODES.usernameAlreadyExists,
      ERROR_MESSAGES.usernameAlreadyExists,
    ),

  emailAlreadyExists: () =>
    httpErrors.conflict(USERS_ERROR_CODES.emailAlreadyExists, ERROR_MESSAGES.emailAlreadyExists),

  invalidRole: () =>
    httpErrors.unprocessable(USERS_ERROR_CODES.invalidRole, ERROR_MESSAGES.invalidRole),

  userNotFound: () =>
    httpErrors.notFound(USERS_ERROR_CODES.userNotFound, ERROR_MESSAGES.userNotFound),

  lastAdminRoleChange: () =>
    httpErrors.conflict(USERS_ERROR_CODES.lastAdmin, ERROR_MESSAGES.lastAdminRoleChange),

  lastAdminDeactivation: () =>
    httpErrors.conflict(USERS_ERROR_CODES.lastAdmin, ERROR_MESSAGES.lastAdminDeactivation),

  lastAdminDeletion: () =>
    httpErrors.conflict(USERS_ERROR_CODES.lastAdmin, ERROR_MESSAGES.lastAdminDeletion),

  cannotDeleteSelf: () =>
    httpErrors.conflict(USERS_ERROR_CODES.cannotDeleteSelf, ERROR_MESSAGES.cannotDeleteSelf),

  cannotDeleteDev: () =>
    httpErrors.conflict(USERS_ERROR_CODES.cannotDeleteDev, ERROR_MESSAGES.cannotDeleteDev),

  userHasActivity: () =>
    httpErrors.conflict(USERS_ERROR_CODES.userHasActivity, ERROR_MESSAGES.userHasActivity),
};
