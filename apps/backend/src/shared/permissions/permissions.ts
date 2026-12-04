/** Single catalog of permission keys. The seed, the route guards and the roles all read it. */
export const PERMISSIONS = {
  ordersView: 'orders:view',
  ordersCreate: 'orders:create',
  ordersEdit: 'orders:edit',
  ordersCancel: 'orders:cancel',
  ordersAdvanceKitchen: 'orders:advance_kitchen',
  ordersDeliver: 'orders:deliver',
  ordersViewFinancials: 'orders:view_financials',
  eventsView: 'events:view',
  eventsManage: 'events:manage',
  combosView: 'combos:view',
  combosManage: 'combos:manage',
  paymentsConfirm: 'payments:confirm',
  paymentsVoid: 'payments:void',
  productsManage: 'products:manage',
  customersView: 'customers:view',
  customersManage: 'customers:manage',
  reportsView: 'reports:view',
  usersManage: 'users:manage',
  rolesManage: 'roles:manage',
  devAccess: 'dev:access',
} as const;

export type PermissionKey = (typeof PERMISSIONS)[keyof typeof PERMISSIONS];

/** Stored in the database as the permission description (Spanish: the UI may show it). */
export const PERMISSION_DESCRIPTIONS: Record<PermissionKey, string> = {
  [PERMISSIONS.ordersView]: 'Ver pedidos',
  [PERMISSIONS.ordersCreate]: 'Crear pedidos',
  [PERMISSIONS.ordersEdit]: 'Editar pedidos en curso',
  [PERMISSIONS.ordersCancel]: 'Cancelar pedidos',
  [PERMISSIONS.ordersAdvanceKitchen]: 'Avanzar pedidos en cocina',
  [PERMISSIONS.ordersDeliver]: 'Marcar pedidos como entregados',
  [PERMISSIONS.ordersViewFinancials]: 'Ver totales y pagos de los pedidos',
  [PERMISSIONS.eventsView]: 'Ver eventos y ferias',
  [PERMISSIONS.eventsManage]: 'Gestionar eventos y ferias',
  [PERMISSIONS.paymentsConfirm]: 'Confirmar pagos',
  [PERMISSIONS.paymentsVoid]: 'Reversar pagos confirmados',
  [PERMISSIONS.productsManage]: 'Gestionar productos',
  [PERMISSIONS.customersView]: 'Ver clientes',
  [PERMISSIONS.customersManage]: 'Editar información de clientes',
  [PERMISSIONS.reportsView]: 'Ver reportes',
  [PERMISSIONS.usersManage]: 'Gestionar usuarios',
  [PERMISSIONS.rolesManage]: 'Gestionar cargos',
  [PERMISSIONS.combosView]: 'Ver combos',
  [PERMISSIONS.combosManage]: 'Gestionar combos',
  [PERMISSIONS.devAccess]: 'Acceder al panel de desarrollo y pruebas',
};
