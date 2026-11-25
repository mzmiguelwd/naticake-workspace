import { can, type AuthState } from '../features/auth/auth.store';

/**
 * Permission required by each protected route. Used by the router and by the menu.
 * Mirrors the backend catalog (apps/backend/src/shared/permissions/permissions.ts).
 */
export const ROUTE_PERMISSIONS = {
  pos: 'orders:create',
  kds: 'orders:advance_kitchen',
  metrics: 'reports:view',
  catalog: 'products:manage',
  dev: 'dev:access',
  users: 'users:manage',
  customers: 'customers:view',
  orders: 'orders:view',
  events: 'events:view',
} as const;

export type NavPlacement = 'bottom' | 'drawer';
export type NavIcon =
  'pos' | 'kds' | 'metrics' | 'catalog' | 'dev' | 'users' | 'orders' | 'customers' | 'events';

export interface NavItem {
  to: string;
  label: string;
  permission: string;
  placement: NavPlacement;
  icon: NavIcon;
  visibility?: 'authenticated';
}

export const NAV_ITEMS: NavItem[] = [
  {
    to: '/pos',
    label: 'Caja',
    permission: ROUTE_PERMISSIONS.pos,
    placement: 'bottom',
    icon: 'pos',
  },
  {
    to: '/kitchen',
    label: 'Cocina',
    permission: ROUTE_PERMISSIONS.kds,
    placement: 'bottom',
    icon: 'kds',
  },
  {
    to: '/metrics',
    label: 'Métricas',
    permission: ROUTE_PERMISSIONS.metrics,
    placement: 'bottom',
    icon: 'metrics',
  },
  {
    to: '/catalog',
    label: 'Catálogo de Productos',
    permission: ROUTE_PERMISSIONS.catalog,
    placement: 'drawer',
    icon: 'catalog',
    visibility: 'authenticated',
  },
  {
    to: '/events',
    label: 'Eventos y Ferias',
    permission: ROUTE_PERMISSIONS.events,
    placement: 'drawer',
    icon: 'events',
  },
  {
    to: '/users',
    label: 'Equipo de Trabajo',
    permission: ROUTE_PERMISSIONS.users,
    placement: 'drawer',
    icon: 'users',
  },
  {
    to: '/customers',
    label: 'Clientes',
    permission: ROUTE_PERMISSIONS.customers,
    placement: 'drawer',
    icon: 'customers',
  },
  {
    to: '/orders',
    label: 'Pedidos',
    permission: ROUTE_PERMISSIONS.orders,
    placement: 'drawer',
    icon: 'orders',
  },
  {
    to: '/dev',
    label: 'Desarrollo',
    permission: ROUTE_PERMISSIONS.dev,
    placement: 'drawer',
    icon: 'dev',
  },
];

/** Menu entries the user may use (RF-HT08-3). The catalog is read-only for authenticated staff. */
export function visibleNavigation(
  state: Pick<AuthState, 'user' | 'permissions'>,
  placement: NavPlacement,
): NavItem[] {
  return NAV_ITEMS.filter(
    (item) =>
      item.placement === placement &&
      (item.visibility === 'authenticated' ? state.user !== null : can(state, item.permission)),
  );
}
