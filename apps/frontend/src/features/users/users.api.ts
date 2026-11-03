import { apiFetch } from '../../lib/apiFetch';
import type {
  CreateUserInput,
  PaginatedUsers,
  UpdateUserInput,
  UpdateUserStatusInput,
  UsersFilters,
  User,
  AssignableRole,
} from './users.types';

const API_URL = import.meta.env.VITE_API_URL ?? '';

function buildQuery(filters: UsersFilters): string {
  const params = new URLSearchParams();

  params.set('page', String(filters.page));

  if (filters.roleId) params.set('roleId', filters.roleId);
  if (filters.status) params.set('status', filters.status);

  return params.toString();
}

async function handleResponse<T>(response: Response): Promise<T> {
  const body = await response.json();

  if (!response.ok) {
    throw new Error(body.error?.message ?? 'Ocurrió un error inesperado.');
  }

  return body as T;
}

export async function getUsers(filters: UsersFilters): Promise<PaginatedUsers> {
  const response = await apiFetch(`${API_URL}/users?${buildQuery(filters)}`);

  return handleResponse<PaginatedUsers>(response);
}

export async function createUser(input: CreateUserInput): Promise<User> {
  const response = await apiFetch(`${API_URL}/users`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  return handleResponse<User>(response);
}

export async function listAssignableRoles(): Promise<AssignableRole[]> {
  const response = await apiFetch(`${API_URL}/users/roles`);
  const data = await handleResponse<{ roles: AssignableRole[] }>(response);

  return data.roles;
}

export async function updateUser(id: string, input: UpdateUserInput): Promise<User> {
  const response = await apiFetch(`${API_URL}/users/${id}`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  return handleResponse<User>(response);
}

export async function updateUserStatus(id: string, input: UpdateUserStatusInput): Promise<User> {
  const response = await apiFetch(`${API_URL}/users/${id}/status`, {
    method: 'PATCH',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(input),
  });

  return handleResponse<User>(response);
}
