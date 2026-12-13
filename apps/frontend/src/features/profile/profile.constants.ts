import type { ProfileRole } from './profile.types';

export const SYSTEM_ROLE_LABELS: Record<NonNullable<ProfileRole['systemRole']>, string> = {
  ADMIN: 'Administrador',
  DEV: 'Desarrollo',
};

/** Mi perfil (Spanish copy). */
export const PROFILE_MESSAGES = {
  title: 'Mi perfil',
  description: 'Información de tu cuenta en Naticake.',
  loading: 'Cargando perfil',
  loadFailed: 'No fue posible cargar tu perfil.',
  accountStatus: 'Estado de la cuenta',
  active: 'Activa',
  inactive: 'Inactiva',
  work: 'Información laboral',
  role: 'Cargo',
  staff: 'Personal',
  activity: 'Actividad de la cuenta',
  lastLogin: 'Último inicio de sesión',
  createdAt: 'Fecha de creación',
  never: 'Nunca',
} as const;
