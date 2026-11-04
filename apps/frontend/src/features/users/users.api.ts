import { jsonRequest, request } from '../../lib/http';
import type {
  AssignableRole,
  CreateUserInput,
  PaginatedUsers,
  UpdateUserInput,
  UpdateUserStatusInput,
  User,
  UsersFilters,
} from './users.types';

const USERS_PATH = '/users';

function buildQuery(filters: UsersFilters): string {
  const params = new URLSearchParams({ page: String(filters.page) });

  if (filters.roleId) params.set('roleId', filters.roleId);
  if (filters.status) params.set('status', filters.status);

  return params.toString();
}

export function getUsers(filters: UsersFilters): Promise<PaginatedUsers> {
  return request<PaginatedUsers>(`${USERS_PATH}?${buildQuery(filters)}`);
}

export async function listAssignableRoles(): Promise<AssignableRole[]> {
  const { roles } = await request<{ roles: AssignableRole[] }>(`${USERS_PATH}/roles`);

  return roles;
}

export async function createUser(input: CreateUserInput): Promise<User> {
  const { user } = await request<{ user: User }>(USERS_PATH, jsonRequest('POST', input));

  return user;
}

export async function updateUser(id: string, input: UpdateUserInput): Promise<User> {
  const { user } = await request<{ user: User }>(
    `${USERS_PATH}/${id}`,
    jsonRequest('PATCH', input),
  );

  return user;
}

export async function updateUserStatus(id: string, input: UpdateUserStatusInput): Promise<User> {
  const { user } = await request<{ user: User }>(
    `${USERS_PATH}/${id}/status`,
    jsonRequest('PATCH', input),
  );

  return user;
}
