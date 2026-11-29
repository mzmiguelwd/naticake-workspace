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
  combos: 'combos:manage',
  dev: 'dev:access',
  users: 'users:manage',
  customers: 'reports:view',
  orders: 'reports:view',
  events: 'events:manage',
} as const;

export type NavPlacement = 'bottom' | 'drawer';
export type NavIcon =
  | 'pos'
  | 'kds'
  | 'metrics'
  | 'catalog'
  | 'combos'
  | 'dev'
  | 'users'
  | 'orders'
  | 'customers'
  | 'events';

export interface NavItem {
  to: string;
  label: string;
  permission: string;
  placement: NavPlacement;
  icon: NavIcon;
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
    label: 'Catálogo de productos',
    permission: ROUTE_PERMISSIONS.catalog,
    placement: 'drawer',
    icon: 'catalog',
  },
  {
    to: '/combos',
    label: 'Combos',
    permission: ROUTE_PERMISSIONS.combos,
    placement: 'drawer',
    icon: 'combos',
  },
  {
    to: '/events',
    label: 'Eventos y ferias',
    permission: ROUTE_PERMISSIONS.events,
    placement: 'drawer',
    icon: 'events',
  },
  {
    to: '/users',
    label: 'Equipo de trabajo',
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

/** Menu entries the user may use. */
export function visibleNavigation(
  state: Pick<AuthState, 'user' | 'permissions'>,
  placement: NavPlacement,
): NavItem[] {
  return NAV_ITEMS.filter((item) => item.placement === placement && can(state, item.permission));
}
