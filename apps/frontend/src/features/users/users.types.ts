export interface UserRole {
  id: string;
  name: string;
  systemRole: 'ADMIN' | 'DEV' | null;
}

export interface User {
  id: string;
  name: string;
  email: string;
  isActive: boolean;
  lastLoginAt: string | null;
  createdAt: string;
  role: UserRole;
}

export interface UsersFilters {
  page: number;
  roleId?: string;
  status?: 'active' | 'inactive';
}

export interface PaginationMeta {
  page: number;
  pageSize: number;
  total: number;
  totalPages: number;
}

export interface PaginatedUsers {
  data: User[];
  pagination: PaginationMeta;
}

export interface CreateUserInput {
  name: string;
  email: string;
  password: string;
  roleId: string;
}

export interface UpdateUserInput {
  name?: string;
  roleId?: string;
}

export interface UpdateUserStatusInput {
  isActive: boolean;
}

export interface AssignableRole {
  id: string;
  name: string;
}
