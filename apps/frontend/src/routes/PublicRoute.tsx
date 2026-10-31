import { Navigate, Outlet } from 'react-router-dom';

import { getLandingRoute, useAuthStore } from '../features/auth/auth.store';

export function PublicRoute() {
  const { accessToken, user } = useAuthStore();

  if (accessToken && user) {
    return <Navigate to={getLandingRoute(user)} replace />;
  }

  return <Outlet />;
}
