/**
 * Mirrors the backend contract (apps/backend/src/modules/users/users.types.ts).
 * Names drop the backend `Dto` suffix: User = UserDto, UserRole = UserRoleDto, etc.
 */

export type SystemRole = 'ADMIN' | 'DEV';

export type UserStatusFilter = 'active' | 'inactive';

export type UserRole = {
  id: string;
  name: string;
  systemRole: SystemRole | null;
};

/** Dates arrive as ISO strings: JSON has no Date type. */
export type User = {
  id: string;
  username: string;
  name: string;
  email: string | null;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  role: UserRole;
};

export type UserListFilters = {
  page: number;
  roleId?: string;
  status?: UserStatusFilter;
};

export type PaginationMeta = {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
};

export type PaginatedUsers = {
  data: User[];
  pagination: PaginationMeta;
};

/** Role that can be chosen when creating or editing a user. */
export type AssignableRole = {
  id: string;
  name: string;
};

export type CreateUserInput = {
  username: string;
  name: string;
  email?: string | null;
  password: string;
  roleId: string;
};

export type UpdateUserInput = {
  name?: string;
  email?: string | null;
  password?: string;
  roleId?: string;
};

export type UpdateUserStatusInput = {
  isActive: boolean;
};
