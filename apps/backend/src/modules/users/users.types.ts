import type { z } from 'zod';

import type { SystemRole } from '../../generated/prisma/client.js';
import type { PaginationMetaDto } from '../../shared/http/pagination.js';
import type {
  createUserSchema,
  listUsersQuerySchema,
  updateUserSchema,
  updateUserStatusSchema,
} from './users.schemas.js';

/** Input types come from the schemas: the schema is the single source of truth. */
export type UserListFilters = z.infer<typeof listUsersQuerySchema>;
export type CreateUserInput = z.infer<typeof createUserSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
export type UpdateUserStatusInput = z.infer<typeof updateUserStatusSchema>;

export type UserRoleDto = {
  id: string;
  name: string;
  systemRole: SystemRole | null;
};

/** Role that can be chosen when creating or editing a user. */
export type AssignableRoleDto = {
  id: string;
  name: string;
};

/** Dates are `Date` here and ISO strings on the wire (JSON has no date type). */
export type UserDto = {
  id: string;
  username: string;
  name: string;
  email: string | null;
  role: UserRoleDto;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
};

export type PaginatedUsersDto = {
  data: UserDto[];
  pagination: PaginationMetaDto;
};
