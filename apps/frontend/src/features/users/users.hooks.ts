import { useEffect, useState } from 'react';

import { usersApi } from './users.api';
import type { AssignableRole } from './users.types';

const USER_MESSAGES = {
  rolesLoadFailed: 'No pudimos cargar los cargos.',
} as const;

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
        if (isActive) setError(USER_MESSAGES.rolesLoadFailed);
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
