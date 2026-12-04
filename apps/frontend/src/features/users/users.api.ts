import { jsonRequest, request } from '../../lib/http';
import type {
  AssignableRole,
  CreateUserInput,
  PaginatedUsers,
  UpdateUserInput,
  UpdateUserStatusInput,
  User,
  UserListFilters,
} from './users.types';

const USERS_PATH = '/users';

function buildQuery(filters: UserListFilters): string {
  const params = new URLSearchParams({ page: String(filters.page) });

  if (filters.roleId) params.set('roleId', filters.roleId);
  if (filters.status) params.set('status', filters.status);

  return params.toString();
}

export const usersApi = {
  list: (filters: UserListFilters) =>
    request<PaginatedUsers>(`${USERS_PATH}?${buildQuery(filters)}`),

  async listAssignableRoles(): Promise<AssignableRole[]> {
    const { roles } = await request<{ roles: AssignableRole[] }>(`${USERS_PATH}/roles`);

    return roles;
  },

  async create(input: CreateUserInput): Promise<User> {
    const { user } = await request<{ user: User }>(USERS_PATH, jsonRequest('POST', input));

    return user;
  },

  async update(id: string, input: UpdateUserInput): Promise<User> {
    const { user } = await request<{ user: User }>(
      `${USERS_PATH}/${id}`,
      jsonRequest('PATCH', input),
    );

    return user;
  },

  async updateStatus(id: string, input: UpdateUserStatusInput): Promise<User> {
    const { user } = await request<{ user: User }>(
      `${USERS_PATH}/${id}/status`,
      jsonRequest('PATCH', input),
    );

    return user;
  },

  remove: (id: string) => request<void>(`${USERS_PATH}/${id}`, { method: 'DELETE' }),
};
