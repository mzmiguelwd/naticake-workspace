import { useCallback, useEffect, useMemo, useState } from 'react';

import { usersApi } from './users.api';
import { USERS_FIRST_PAGE, USERS_MESSAGES } from './users.constants';
import type {
  AssignableRole,
  PaginatedUsers,
  UserListFilters,
  UserStatusFilter,
} from './users.types';

const ROLES_LOAD_FAILED = 'No pudimos cargar los cargos.';

/** Loads the roles that can be assigned to a user. */
export function useAssignableRoles() {
  const [roles, setRoles] = useState<AssignableRole[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let isActive = true;

    usersApi
      .listAssignableRoles()
      .then((data) => {
        if (isActive) setRoles(data);
      })
      .catch(() => {
        if (isActive) setError(ROLES_LOAD_FAILED);
      })
      .finally(() => {
        if (isActive) setIsLoading(false);
      });

    return () => {
      isActive = false;
    };
  }, []);

  return { roles, error, isLoading };
}

type FilterValues = {
  roleId: string | undefined;
  status: UserStatusFilter | undefined;
};

/** Any filter change goes back to the first page. */
function buildFilters({ roleId, status }: FilterValues): UserListFilters {
  return {
    page: USERS_FIRST_PAGE,
    ...(roleId ? { roleId } : {}),
    ...(status ? { status } : {}),
  };
}

/** Result of one list request. `request` identifies which request produced it. */
type ListResult = {
  request: object | null;
  users: PaginatedUsers | null;
  error: string | null;
};

const INITIAL_RESULT: ListResult = { request: null, users: null, error: null };

/** Paginated, filterable user list. */
export function useUsersList() {
  const [filters, setFilters] = useState<UserListFilters>({ page: USERS_FIRST_PAGE });
  const [reloadKey, setReloadKey] = useState(0);
  const [result, setResult] = useState<ListResult>(INITIAL_RESULT);

  // A new object per filters/reload change: it is the identity of the current request.
  const request = useMemo(() => ({ filters, reloadKey }), [filters, reloadKey]);

  useEffect(() => {
    let isActive = true;

    usersApi
      .list(request.filters)
      .then((users) => {
        if (isActive) setResult({ request, users, error: null });
      })
      .catch((err: unknown) => {
        if (!isActive) return;

        const error = err instanceof Error ? err.message : USERS_MESSAGES.loadFailed;
        setResult((previous) => ({ request, users: previous.users, error }));
      });

    return () => {
      isActive = false;
    };
  }, [request]);

  // Derived, not stored: loading means "the stored result is not for the current request".
  const isLoading = result.request !== request;
  const error = isLoading ? null : result.error;

  const reload = useCallback(() => setReloadKey((key) => key + 1), []);
  const setStatus = useCallback(
    (status: UserStatusFilter | undefined) =>
      setFilters(({ roleId }) => buildFilters({ roleId, status })),
    [],
  );
  const setRole = useCallback(
    (roleId: string | undefined) => setFilters(({ status }) => buildFilters({ roleId, status })),
    [],
  );
  const setPage = useCallback(
    (page: number) => setFilters((current) => ({ ...current, page })),
    [],
  );
  const goToFirstPage = useCallback(() => setPage(USERS_FIRST_PAGE), [setPage]);

  return {
    users: result.users,
    filters,
    isLoading,
    error,
    reload,
    setStatus,
    setRole,
    setPage,
    goToFirstPage,
  };
}
