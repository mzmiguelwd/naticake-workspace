import { createBrowserRouter, Navigate } from 'react-router-dom';

// Guards
import { PublicRoute } from './PublicRoute';
import { ProtectedRoute } from './ProtectedRoute';

// Layouts
import { PublicLayout } from '../components/layout/public/PublicLayout';
import { AppLayout } from '../components/layout/app/AppLayout';

// Vistas
import { LoginView } from '../features/auth/views/LoginView';
import { ApiStatus } from '../features/pos/views/PosView';
import { KitchenView } from '../features/kitchen/views/KitchenView';
import { SalesRegisterView } from '../features/sales/views/SalesRegisterView';
import { DashboardView } from '../features/dashboard/views/DashboardView';
import { NotFoundView } from '../features/error/views/NotFoundView';

export const router = createBrowserRouter([
  // ==================================================
  // Rutas Públicas (Solo para invitados)
  // ==================================================
  {
    element: <PublicRoute />,
    children: [
      {
        element: <PublicLayout />,
        children: [
          { path: '/login', element: <LoginView /> },
          { path: '/', element: <Navigate to="/login" replace /> },
        ],
      },
    ],
  },

  // ==================================================
  // Rutas Protegidas (Solo Staff / Admin)
  // ==================================================
  {
    element: <ProtectedRoute />,
    children: [
      {
        path: '/',
        element: <AppLayout />,
        children: [
          { index: true, element: <Navigate to="pos" replace /> },
          { path: 'pos', element: <ApiStatus /> },
          { path: 'caja', element: <SalesRegisterView /> },
          {
            path: 'cocina',
            element: <KitchenView />,
          },
          {
            path: 'dashboard',
            element: <DashboardView />,
          },
        ],
      },
    ],
  },

  // ==================================================
  // Fallback 404
  // ==================================================
  {
    path: '*',
    element: <NotFoundView />,
  },
]);
