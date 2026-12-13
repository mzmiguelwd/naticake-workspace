import { Navigate, Outlet } from 'react-router-dom';

import { useAuthStore } from '../features/auth/auth.store';
import { getLandingRoute } from './navigation';

export function PublicRoute() {
  const state = useAuthStore();

  if (state.accessToken && state.user) {
    return <Navigate to={getLandingRoute(state)} replace />;
  }

  return <Outlet />;
}
