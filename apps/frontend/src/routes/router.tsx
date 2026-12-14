import { type ComponentType, lazy, type ReactElement, Suspense } from 'react';
import type { RouteObject } from 'react-router-dom';
import { createBrowserRouter } from 'react-router-dom';

import { AppLayout } from '../components/layout/AppLayout';
import { PublicLayout } from '../components/layout/PublicLayout';
import { ROUTE_PERMISSIONS } from './navigation';
import { PermissionRoute } from './PermissionRoute';
import { ProtectedRoute } from './ProtectedRoute';
import { PublicRoute } from './PublicRoute';
import { RootLayout } from '../components/layout/RootLayout';
import { UI_MESSAGES } from '../components/ui/ui.messages';
import { LOGIN_ROUTE } from '../features/auth/auth.constants';
import { AppErrorView } from '../features/error/AppErrorView';
import { PRIVACY_ROUTE } from '../features/privacy/privacy.constants';
import { STOREFRONT_ROUTE } from '../features/storefront/storefront.constants';

const RouteFallback = (
  <div className="flex min-h-[40vh] items-center justify-center text-sm text-on-surface-variant">
    {UI_MESSAGES.loading}
  </div>
);

function lazyView<T extends Record<string, ComponentType>>(
  loader: () => Promise<T>,
  exportName: keyof T,
): ReactElement {
  const Component = lazy<ComponentType>(async () => {
    const mod = await loader();
    return { default: mod[exportName] };
  });

  return (
    <Suspense fallback={RouteFallback}>
      <Component />
    </Suspense>
  );
}

/** A route that requires a permission to be accessed. */
function guarded(path: string, permission: string, element: ReactElement): RouteObject {
  return {
    element: <PermissionRoute permission={permission} />,
    children: [{ path, element }],
  };
}

export const router = createBrowserRouter([
  {
    element: <RootLayout />,
    // Last resort: a crash outside the app shell (login, the shell itself).
    errorElement: <AppErrorView fullScreen />,
    children: [
      // Public routes (guests only)
      {
        element: <PublicRoute />,
        children: [
          {
            element: <PublicLayout />,
            children: [
              {
                path: LOGIN_ROUTE,
                element: lazyView(() => import('../features/auth/LoginView'), 'LoginView'),
              },
            ],
          },
        ],
      },

      // Protected routes (staff / admin)
      {
        element: <ProtectedRoute />,
        children: [
          {
            element: <AppLayout />,
            children: [
              {
                // Pathless: a crashed screen shows the error inside the shell, so the
                // navigation stays available.
                errorElement: <AppErrorView />,
                children: [
                  guarded(
                    'pos',
                    ROUTE_PERMISSIONS.pos,
                    lazyView(() => import('../features/pos/PosView'), 'PosView'),
                  ),
                  guarded(
                    'kitchen',
                    ROUTE_PERMISSIONS.kds,
                    lazyView(() => import('../features/kitchen/KitchenView'), 'KitchenView'),
                  ),
                  guarded(
                    'chats',
                    ROUTE_PERMISSIONS.chats,
                    lazyView(() => import('../features/chats/ChatsView'), 'ChatsView'),
                  ),
                  guarded(
                    'orders',
                    ROUTE_PERMISSIONS.orders,
                    lazyView(() => import('../features/orders/OrdersView'), 'OrdersView'),
                  ),
                  guarded(
                    'users',
                    ROUTE_PERMISSIONS.users,
                    lazyView(() => import('../features/users/UsersView'), 'UsersView'),
                  ),
                  guarded(
                    'customers',
                    ROUTE_PERMISSIONS.customers,
                    lazyView(() => import('../features/customers/CustomersView'), 'CustomersView'),
                  ),
                  guarded(
                    'metrics',
                    ROUTE_PERMISSIONS.metrics,
                    lazyView(() => import('../features/metrics/MetricsView'), 'MetricsView'),
                  ),
                  guarded(
                    'events',
                    ROUTE_PERMISSIONS.events,
                    lazyView(() => import('../features/events/EventsView'), 'EventsView'),
                  ),
                  guarded(
                    'combos',
                    ROUTE_PERMISSIONS.combos,
                    lazyView(() => import('../features/combos/CombosView'), 'CombosView'),
                  ),
                  guarded(
                    'events/:id',
                    ROUTE_PERMISSIONS.events,
                    lazyView(() => import('../features/events/EventDetailView'), 'EventDetailView'),
                  ),
                  guarded(
                    'catalog',
                    ROUTE_PERMISSIONS.catalog,
                    lazyView(() => import('../features/catalog/CatalogView'), 'CatalogView'),
                  ),
                  guarded(
                    'settings',
                    ROUTE_PERMISSIONS.settings,
                    lazyView(() => import('../features/settings/SettingsView'), 'SettingsView'),
                  ),
                  guarded(
                    'dev',
                    ROUTE_PERMISSIONS.dev,
                    lazyView(() => import('../features/dev/DevView'), 'DevView'),
                  ),
                  {
                    path: 'profile',
                    element: lazyView(
                      () => import('../features/profile/ProfileView'),
                      'ProfileView',
                    ),
                  },
                ],
              },
            ],
          },
        ],
      },

      // Public for everyone, signed in or not: the storefront (home page) and the privacy policy
      // (not linked anywhere for now: shared by URL when someone asks for it).
      {
        path: STOREFRONT_ROUTE,
        element: lazyView(() => import('../features/storefront/StorefrontView'), 'StorefrontView'),
      },
      {
        path: PRIVACY_ROUTE,
        element: lazyView(() => import('../features/privacy/PrivacyView'), 'PrivacyView'),
      },

      // 404 fallback
      {
        path: '*',
        element: lazyView(() => import('../features/error/NotFoundView'), 'NotFoundView'),
      },
    ],
  },
]);
