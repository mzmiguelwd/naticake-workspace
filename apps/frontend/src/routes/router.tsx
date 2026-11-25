import type { RouteObject } from 'react-router-dom';
import { createBrowserRouter, Navigate } from 'react-router-dom';

// Guards
import { PublicRoute } from './PublicRoute';
import { ProtectedRoute } from './ProtectedRoute';
import { PermissionRoute } from './PermissionRoute';
import { ROUTE_PERMISSIONS } from './navigation';

// Layouts
import { PublicLayout } from '../components/layout/PublicLayout';
import { AppLayout } from '../components/layout/AppLayout';

// Views
import { LoginView } from '../features/auth/LoginView';
import { PosView } from '../features/pos/PosView';
import { KitchenView } from '../features/kitchen/KitchenView';
import { MetricsView } from '../features/metrics/MetricsView';
import { NotFoundView } from '../features/error/NotFoundView';
import { ProfileView } from '../features/profile/ProfileView';
import { CatalogView } from '../features/catalog/CatalogView';
import { DevView } from '../features/dev/DevView';
import { UsersView } from '../features/users/UsersView';
import { CustomersView } from '../features/customers/CustomersView';
import { OrdersView } from '../features/orders/OrdersView';
import { EventsView } from '../features/events/EventsView';
import { EventDetailView } from '../features/events/EventDetailView';

/** A route that needs a permission: without it the user sees EC-05 (RF-HT08-2). */
function guarded(path: string, permission: string, element: React.ReactElement): RouteObject {
  return {
    element: <PermissionRoute permission={permission} />,
    children: [{ path, element }],
  };
}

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
          guarded('pos', ROUTE_PERMISSIONS.pos, <PosView />),
          guarded('kitchen', ROUTE_PERMISSIONS.kds, <KitchenView />),
          guarded('orders', ROUTE_PERMISSIONS.orders, <OrdersView />),
          guarded('users', ROUTE_PERMISSIONS.users, <UsersView />),
          guarded('customers', ROUTE_PERMISSIONS.customers, <CustomersView />),
          guarded('metrics', ROUTE_PERMISSIONS.metrics, <MetricsView />),
          guarded('events', ROUTE_PERMISSIONS.events, <EventsView />),
          guarded('events/:id', ROUTE_PERMISSIONS.events, <EventDetailView />),
          { path: 'catalog', element: <CatalogView /> },
          guarded('dev', ROUTE_PERMISSIONS.dev, <DevView />),
          // Only needs a session.
          { path: 'profile', element: <ProfileView /> },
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
