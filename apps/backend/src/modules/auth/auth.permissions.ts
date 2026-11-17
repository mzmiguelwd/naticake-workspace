import type { PermissionKey } from '../../shared/permissions/permissions.js';
import type { UserWithPermissions } from './auth.types.js';

/** Admin has no permission rows: the server applies a bypass instead (RF-HT06-6). */
export function hasPermission(user: UserWithPermissions, permission: PermissionKey): boolean {
  return user.role.systemRole === 'ADMIN' || user.permissions.includes(permission);
}
