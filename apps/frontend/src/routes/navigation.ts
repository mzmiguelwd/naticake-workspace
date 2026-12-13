import { LANDING_ROUTES } from '../features/auth/auth.constants';
import { can, type AuthState } from '../features/auth/auth.store';

/**
 * Permission required by each protected route. Used by the router and by the menu.
 * Mirrors the backend catalog (apps/backend/src/shared/permissions/permissions.ts).
 */
export const ROUTE_PERMISSIONS = {
  pos: 'orders:create',
  kds: 'kds:view',
  chats: 'chats:view',
  metrics: 'reports:view',
  catalog: 'products:manage',
  combos: 'combos:manage',
  dev: 'dev:access',
  users: 'users:manage',
  customers: 'reports:view',
  orders: 'reports:view',
  events: 'events:manage',
  settings: 'settings:manage',
} as const;

export type NavPlacement = 'bottom' | 'drawer';
export type NavSection = 'operation' | 'commercial' | 'admin';
export type NavIcon =
  | 'pos'
  | 'kds'
  | 'chats'
  | 'metrics'
  | 'catalog'
  | 'combos'
  | 'dev'
  | 'users'
  | 'orders'
  | 'customers'
  | 'events'
  | 'settings';

export interface NavItem {
  to: string;
  label: string;
  permission: string;
  placement: NavPlacement;
  icon: NavIcon;
  section?: NavSection;
}

export interface NavGroup {
  id: NavSection | 'primary';
  label: string | null;
  items: NavItem[];
}

const NAV_SECTION_ORDER: { id: NavSection; label: string }[] = [
  { id: 'operation', label: 'Operación y análisis' },
  { id: 'commercial', label: 'Catálogo y ventas' },
  { id: 'admin', label: 'Administración' },
];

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
    // Shared by Caja and Cocina: whoever is free answers the customer.
    to: '/chats',
    label: 'Chats',
    permission: ROUTE_PERMISSIONS.chats,
    placement: 'bottom',
    icon: 'chats',
  },
  {
    to: '/metrics',
    label: 'Métricas',
    permission: ROUTE_PERMISSIONS.metrics,
    placement: 'drawer',
    section: 'operation',
    icon: 'metrics',
  },
  {
    to: '/orders',
    label: 'Pedidos',
    permission: ROUTE_PERMISSIONS.orders,
    placement: 'drawer',
    section: 'operation',
    icon: 'orders',
  },
  {
    to: '/customers',
    label: 'Clientes',
    permission: ROUTE_PERMISSIONS.customers,
    placement: 'drawer',
    section: 'operation',
    icon: 'customers',
  },
  {
    to: '/catalog',
    label: 'Catálogo de productos',
    permission: ROUTE_PERMISSIONS.catalog,
    placement: 'drawer',
    section: 'commercial',
    icon: 'catalog',
  },
  {
    to: '/combos',
    label: 'Combos',
    permission: ROUTE_PERMISSIONS.combos,
    placement: 'drawer',
    section: 'commercial',
    icon: 'combos',
  },
  {
    to: '/events',
    label: 'Eventos y ferias',
    permission: ROUTE_PERMISSIONS.events,
    placement: 'drawer',
    section: 'commercial',
    icon: 'events',
  },
  {
    to: '/settings',
    label: 'Configuración del negocio',
    permission: ROUTE_PERMISSIONS.settings,
    placement: 'drawer',
    section: 'admin',
    icon: 'settings',
  },
  {
    to: '/users',
    label: 'Equipo de trabajo',
    permission: ROUTE_PERMISSIONS.users,
    placement: 'drawer',
    section: 'admin',
    icon: 'users',
  },
  {
    to: '/dev',
    label: 'Desarrollo',
    permission: ROUTE_PERMISSIONS.dev,
    placement: 'drawer',
    section: 'admin',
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

/** Groups drawer entries by section, omitting empty groups. */
export function groupDrawerNavigation(items: NavItem[]): NavGroup[] {
  const groups: NavGroup[] = [];

  const ungrouped = items.filter((item) => !item.section);
  if (ungrouped.length > 0) {
    groups.push({ id: 'primary', label: null, items: ungrouped });
  }

  for (const section of NAV_SECTION_ORDER) {
    const sectionItems = items.filter((item) => item.section === section.id);
    if (sectionItems.length > 0) {
      groups.push({ id: section.id, label: section.label, items: sectionItems });
    }
  }

  return groups;
}

/**
 * Where a user starts after signing in: Admin at Caja, Dev at its panel, anyone else at the
 * first screen their permissions open, in menu order. So a role the Admin creates never lands
 * on "no access".
 */
export function getLandingRoute(
  state: Pick<AuthState, 'user' | 'permissions'> & { permissionsError?: unknown },
): string {
  const systemRole = state.user?.role.systemRole;
  if (systemRole === 'ADMIN') return LANDING_ROUTES.admin;
  if (systemRole === 'DEV') return LANDING_ROUTES.dev;
  if (state.permissionsError) return LANDING_ROUTES.permissionsUnknown;

  const first = NAV_ITEMS.find((item) => can(state, item.permission));
  return first?.to ?? LANDING_ROUTES.noScreens;
}
