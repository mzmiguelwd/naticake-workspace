import { Navigate, Outlet, useLocation } from 'react-router-dom';

import { useAuthStore } from '../features/auth/auth.store';

export function ProtectedRoute() {
  const { accessToken, user } = useAuthStore();
  const location = useLocation();

  if (!accessToken || !user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
