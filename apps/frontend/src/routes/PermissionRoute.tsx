import { Outlet } from 'react-router-dom';

import { ErrorState } from '../components/ui/states/ErrorState';
import { authStore, can, useAuthStore } from '../features/auth/auth.store';
import { AccessDeniedView } from '../features/error/AccessDeniedView';
import { AUTH_MESSAGES } from '../features/auth/auth.constants';

interface PermissionRouteProps {
  permission: string;
}

export function PermissionRoute({ permission }: Readonly<PermissionRouteProps>) {
  const state = useAuthStore();

  // /auth/me failed: we do not know the permissions, so do not claim the user lacks them.
  if (state.permissionsError && state.user?.role.systemRole !== 'ADMIN') {
    return (
      <ErrorState
        message={AUTH_MESSAGES.permissionsFailed}
        onRetry={() => void authStore.reloadPermissions()}
      />
    );
  }

  if (!can(state, permission)) return <AccessDeniedView />;

  return <Outlet />;
}
