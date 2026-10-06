import { Navigate, Outlet, useLocation } from "react-router-dom";

export function ProtectedRoute() {
  // TODO: Reemplazar estas variables con tu futuro store de Zustand
  // const { isInitialized, isAuthenticated } = useAuthStore();
  const isInitialized = true;
  const isAuthenticated = true;

  const location = useLocation();

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (!isAuthenticated) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <Outlet />;
}
