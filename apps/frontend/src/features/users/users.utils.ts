import { USER_PASSWORD_MIN_LENGTH, USER_USERNAME_MIN_LENGTH } from './users.constants';
import type { CreateUserInput, UpdateUserInput, User } from './users.types';

/** Up to two initials for the avatar ("Natalia Burbano" → "NB"). */
export function getInitials(name: string): string {
  return (
    name
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase() ?? '')
      .join('') || 'U'
  );
}

/** The search box filters the current page by name, username or email. */
export function filterUsersOnPage(users: User[], query: string): User[] {
  const text = query.trim().toLowerCase();
  if (!text) return users;
  return users.filter((user) =>
    [user.name, user.username, user.email ?? ''].join(' ').toLowerCase().includes(text),
  );
}

/** Technical support accounts (DEV) are not managed from the staff UI. */
export const canEditUser = (user: User): boolean => user.role.systemRole !== 'DEV';

/** Nobody deactivates or deletes their own account. */
export const canChangeUserStatus = (user: User, currentUserId: string | undefined): boolean =>
  canEditUser(user) && user.id !== currentUserId;

export interface NewUserValues {
  name: string;
  username: string;
  email: string;
  password: string;
  roleId: string;
}

export function canCreateUser(values: NewUserValues): boolean {
  return (
    values.name.trim() !== '' &&
    values.username.trim().length >= USER_USERNAME_MIN_LENGTH &&
    values.password.length >= USER_PASSWORD_MIN_LENGTH &&
    values.roleId !== ''
  );
}

export function buildCreateUserInput(values: NewUserValues): CreateUserInput {
  return {
    name: values.name.trim(),
    username: values.username.trim(),
    email: values.email.trim() || null,
    password: values.password,
    roleId: values.roleId,
  };
}

export interface EditUserValues {
  name: string;
  email: string;
  roleId: string;
  password: string;
}

/** The update to send, or null when nothing changed or a field is not valid. */
export function buildUserUpdate(user: User, values: EditUserValues): UpdateUserInput | null {
  const name = values.name.trim();
  const email = values.email.trim() || null;
  const hasPassword = values.password.length > 0;
  if (!name || !values.roleId) return null;
  if (hasPassword && values.password.length < USER_PASSWORD_MIN_LENGTH) return null;

  const changed =
    name !== user.name ||
    values.roleId !== user.role.id ||
    email !== (user.email ?? null) ||
    hasPassword;
  if (!changed) return null;

  return {
    name,
    email,
    roleId: values.roleId,
    ...(hasPassword ? { password: values.password } : {}),
  };
}
