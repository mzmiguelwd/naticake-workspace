export type UserRoleSummary = {
  id: string;
  name: string;
  systemRole: 'ADMIN' | 'DEV' | null;
};

export type UserListItem = {
  id: string;
  name: string;
  email: string;
  role: UserRoleSummary;
  isActive: boolean;
  lastLoginAt: Date | null;
  createdAt: Date;
};

export type UserStatusFilter = 'active' | 'inactive';

export type UserListFilters = {
  page: number;
  roleId?: string;
  status?: UserStatusFilter;
};

export type PaginationMeta = {
  page: number;
  pageSize: 20;
  total: number;
  totalPages: number;
};

export type PaginatedUsers = {
  data: UserListItem[];
  pagination: PaginationMeta;
};

export type CreateUserInput = {
  name: string;
  email: string;
  password: string;
  roleId: string;
};

export type UpdateUserInput = {
  name?: string;
  roleId?: string;
};

export type UpdateUserStatusInput = {
  isActive: boolean;
};
