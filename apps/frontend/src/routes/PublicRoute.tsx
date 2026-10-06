import { Navigate, Outlet } from "react-router-dom";

export function PublicRoute() {
  // TODO: Reemplazar estas variables con tu futuro store de Zustand
  // const { isInitialized, isAuthenticated } = useAuthStore();
  const isInitialized = true;
  const isAuthenticated = false;

  if (!isInitialized) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-surface">
        <div className="w-8 h-8 border-4 border-primary border-t-transparent rounded-full animate-spin" />
      </div>
    );
  }

  if (isAuthenticated) {
    // Redirige al POS por defecto si el staff ya tiene sesión activa
    return <Navigate to="/pos" replace />;
  }

  return <Outlet />;
}
