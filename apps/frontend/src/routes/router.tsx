import { createBrowserRouter, Navigate } from 'react-router-dom';

// Guards
import { PublicRoute } from './PublicRoute';
import { ProtectedRoute } from './ProtectedRoute';

// Layouts
import { PublicLayout } from '../components/layout/public/PublicLayout';
import { AppLayout } from '../components/layout/app/AppLayout';

// Vistas
import { LoginView } from '../features/auth/LoginView';
import { PosView } from '../features/pos/PosView';
import { KitchenView } from '../features/kitchen/KitchenView';
import { MetricsView } from '../features/metrics/MetricsView';
import { NotFoundView } from '../features/error/NotFoundView';
import { ProfileView } from '../features/profile/ProfileView';
import { CatalogView } from '../features/catalog/CatalogView';
import { SandboxView } from '../features/sandbox/SandboxView';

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
          { path: 'pos', element: <PosView /> },
          { path: 'catalog', element: <CatalogView /> },
          { path: 'kds', element: <KitchenView /> },
          { path: 'dashboard', element: <MetricsView /> },
          { path: 'sandbox', element: <SandboxView /> },
          {
            path: 'kitchen',
            element: <KitchenView />,
          },
          {
            path: 'profile',
            element: <ProfileView />,
          },
          {
            path: 'metrics',
            element: <MetricsView />,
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
