import { can, type AuthState } from '../features/auth/auth.store';

/**
 * Permission required by each protected route. Used by the router and by the menu.
 * Mirrors the backend catalog (apps/backend/src/shared/permissions/permissions.ts).
 */
export const ROUTE_PERMISSIONS = {
  pos: 'orders:create',
  kds: 'orders:advance_kitchen',
  dashboard: 'reports:view',
  catalog: 'products:manage',
  sandbox: 'sandbox:access',
  users: 'users:manage',
  customers: 'customers:view',
  orders: 'orders:view',
  events: 'events:view',
} as const;

export type NavPlacement = 'bottom' | 'drawer';
export type NavIcon =
  'pos' | 'kds' | 'dashboard' | 'catalog' | 'sandbox' | 'users' | 'orders' | 'customers' | 'events';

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
    to: '/kds',
    label: 'Cocina',
    permission: ROUTE_PERMISSIONS.kds,
    placement: 'bottom',
    icon: 'kds',
  },
  {
    to: '/dashboard',
    label: 'Métricas',
    permission: ROUTE_PERMISSIONS.dashboard,
    placement: 'bottom',
    icon: 'dashboard',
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
    to: '/sandbox',
    label: 'Sandbox',
    permission: ROUTE_PERMISSIONS.sandbox,
    placement: 'drawer',
    icon: 'sandbox',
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
