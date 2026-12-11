import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { LOGIN_ROUTE } from '../features/auth/auth.constants';
import { useAuthStore } from '../features/auth/auth.store';

export function ProtectedRoute() {
  const { accessToken, user, endedBy } = useAuthStore();
  const location = useLocation();

  if (!accessToken || !user) {
    // After a voluntary logout nothing is remembered, so the next login goes to the role's
    // landing page. Expired or missing sessions keep the destination (EC-06).
    const state = endedBy === 'user' ? undefined : { from: location };
    return <Navigate to={LOGIN_ROUTE} state={state} replace />;
  }

  return <Outlet />;
}
