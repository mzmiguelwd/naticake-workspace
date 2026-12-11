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

/** Role names come from the API in English; keys are lowercase. */
const ROLE_LABELS: Record<string, string> = {
  admin: 'Administrador',
  cashier: 'Cajero',
  kitchen: 'Cocina',
  dev: 'Desarrollador',
};

/** Label shown to the end user for a role name coming from the API (any letter case). */
export function roleLabel(name: string): string {
  return ROLE_LABELS[name.trim().toLowerCase()] ?? name;
}

/** Error code -> form field it belongs to. */
export const USER_ERROR_FIELDS = {
  [USERS_ERROR_CODES.usernameAlreadyExists]: 'username',
  [USERS_ERROR_CODES.emailAlreadyExists]: 'email',
  [USERS_ERROR_CODES.invalidRole]: 'roleId',
} as const;

export const USER_PASSWORD_HINT = `Debe tener entre ${USER_PASSWORD_MIN_LENGTH} y ${USER_PASSWORD_MAX_LENGTH} caracteres.`;

export const USERS_FIRST_PAGE = 1;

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

export type StatusPillValue = UserStatusFilter | 'all';

export const STATUS_PILL_OPTIONS: { value: StatusPillValue; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'active', label: 'Activos' },
  { value: 'inactive', label: 'Inactivos' },
];

/** Equipo de trabajo (Spanish copy). */
export const USERS_VIEW_MESSAGES = {
  title: 'Equipo de trabajo',
  description: 'Administra los accesos y cargos del equipo.',
  create: 'Nuevo usuario',
  loading: 'Cargando usuarios',
  count: (total: number) => `${total} usuario${total === 1 ? '' : 's'}`,
  pageResults: (count: number) => `${count} resultado${count === 1 ? '' : 's'} en esta página`,
  noMatchesTitle: 'No se encontraron usuarios con los filtros aplicados.',
  noMatchesDescription: 'Prueba ajustando la búsqueda, el cargo o el estado.',
  emptyTitle: 'Aún no hay usuarios registrados',
  emptyDescription: 'Crea el primer usuario para asignar accesos al sistema.',
  clearFilters: 'Limpiar filtros',
  filters: {
    searchPlaceholder: 'Buscar por nombre, usuario o correo…',
    searchLabel: 'Buscar usuarios',
    allRoles: 'Todos los cargos',
    roleLabel: 'Filtrar por cargo',
    statusLabel: 'Filtrar usuarios por estado',
  },
  card: {
    you: 'Tú',
    active: 'Activo',
    inactive: 'Inactivo',
    edit: 'Editar',
    deactivate: 'Desactivar',
    activate: 'Activar',
    remove: 'Eliminar',
  },
  toggle: {
    deactivateTitle: 'Desactivar usuario',
    activateTitle: 'Activar usuario',
    deactivateQuestion: { before: '¿Desactivar a', after: '? Perderá el acceso al sistema.' },
    activateQuestion: { before: '¿Activar a', after: '? Podrá volver a ingresar al sistema.' },
    deactivate: 'Desactivar',
    activate: 'Activar',
  },
  delete: {
    title: 'Eliminar usuario',
    blockedTitle: 'No se puede eliminar',
    confirm: 'Eliminar',
    deactivate: 'Desactivar usuario',
    understood: 'Entendido',
    question: {
      before: '¿Eliminar permanentemente a',
      after:
        '? Esta acción solo es posible si el usuario no tiene actividad registrada y no se puede deshacer.',
    },
    blockedActive:
      ' ya tiene actividad registrada y no se puede eliminar. ¿Deseas desactivarlo para revocar su acceso?',
    blockedInactive:
      ' ya tiene actividad registrada y debe conservarse en el historial. Su cuenta ya se encuentra inactiva y sin acceso al sistema.',
  },
  form: {
    createTitle: 'Nuevo usuario',
    editTitle: 'Editar usuario',
    profile: 'Información del usuario',
    name: 'Nombre completo',
    namePlaceholder: 'Ej. Natalia Burbano',
    role: 'Cargo',
    loadingRoles: 'Cargando cargos…',
    pickRole: 'Selecciona un cargo',
    email: 'Correo electrónico (opcional)',
    emailPlaceholder: 'Ej. natalia@naticake.com',
    credentials: 'Credenciales de acceso',
    username: 'Usuario de acceso',
    usernameHint: 'Con este usuario iniciará sesión. Solo letras, números, puntos y guiones.',
    usernameLocked: 'El usuario de acceso no se puede modificar.',
    usernamePlaceholder: 'Ej. natalia.caja',
    password: 'Contraseña',
    passwordPlaceholder: 'Crea una contraseña segura',
    newPassword: 'Nueva contraseña (opcional)',
    newPasswordHint: `Déjalo vacío para mantener la contraseña actual. ${USER_PASSWORD_HINT}`,
    newPasswordPlaceholder: 'Solo si deseas cambiarla',
    cancel: 'Cancelar',
    saving: 'Guardando…',
    create: 'Crear usuario',
    save: 'Guardar cambios',
    createFailed: 'No pudimos crear el usuario.',
    updateFailed: 'No pudimos actualizar el usuario.',
  },
} as const;
