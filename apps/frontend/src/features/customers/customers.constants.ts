import type { OrderPaymentStatus, OrderStatus } from '../orders/orders.types';

/** Mirrors the backend page size (apps/backend/src/modules/customers/customers.constants.ts). */
export const CUSTOMERS_PAGE_SIZE = 20;
export const SEARCH_DEBOUNCE_MS = 300;
export const FIRST_PAGE = 1;

export const CUSTOMERS_PATH = '/customers';

/** A customer with at least this many paid orders is shown as recurrent. */
export const RECURRENT_MIN_ORDERS = 2;
export const NEW_CUSTOMER_ORDERS = 1;
export const LIST_SKELETON_ROWS = 6;

export const DISPLAY_LOCALE = 'es-CO';

export const CUSTOMERS_ERROR_CODES = {
  customerNotFound: 'CUSTOMER_NOT_FOUND',
} as const;

/** Messages shown to the end user (Spanish). */
export const CUSTOMERS_MESSAGES = {
  title: 'Clientes',
  subtitle: 'Consulta el historial de pedidos y fidelidad de tus clientes.',
  searchPlaceholder: 'Buscar por nombre o teléfono…',
  loadFailed: 'No se pudo cargar la información de clientes.',
  emptyTitle: 'Aún no hay clientes registrados',
  emptyDescription: 'Los clientes aparecerán aquí automáticamente al registrar pedidos.',
  emptySearchTitle: 'Sin resultados para tu búsqueda',
  emptySearchDescription: 'Verifica el nombre o el número de teléfono e intenta nuevamente.',
  noName: 'Cliente sin nombre',
  noOrders: 'Sin pedidos',
  noDate: '—',
  lastOrder: 'Último pedido',
  firstOrder: 'Primer pedido',
  paidOrders: 'Pedidos pagados',
  recurrent: 'Recurrente',
  recurrentCustomer: 'Cliente recurrente',
  newCustomer: 'Cliente nuevo',
  noPaidOrders: 'Sin pedidos pagados',
  selectCustomerTitle: 'Selecciona un cliente',
  selectCustomerHint:
    'Haz clic en cualquier cliente de la lista para ver su perfil y su historial de pedidos.',
  historyTitle: 'Historial de pedidos',
  historyEmpty: 'Este cliente no tiene pedidos registrados en el historial.',
  closeDetail: 'Cerrar detalle',
  searchLabel: 'Buscar clientes',
  clearSearch: 'Limpiar búsqueda',
  viewDetail: 'Ver detalle',
  paidCount: (count: number) => `${count} ${count === 1 ? 'pagado' : 'pagados'}`,
  deliveredCount: (count: number) => `${count} ${count === 1 ? 'entregado' : 'entregados'}`,
  loadingList: 'Cargando lista de clientes',
  loadingListHint: 'Cargando clientes...',
  loadingDetail: 'Cargando detalle del cliente',
  loadingDetailHint: 'Cargando información del cliente...',
  backToList: 'Volver a clientes',
  edit: 'Editar',
  metrics: {
    totalPaid: 'Total pagado',
    toCollect: 'Por cobrar',
    paid: 'Pagados',
    delivered: 'Entregados',
  },
  ordersFilterLabel: 'Filtrar pedidos del cliente',
  loadingOrders: 'Cargando pedidos',
  ordersCount: (total: number, filtered: boolean) =>
    `${total} ${filtered ? 'resultado' : 'pedido'}${total === 1 ? '' : 's'}`,
  historyEmptyHint: 'Cuando registres pedidos asociados a este cliente, aparecerán aquí.',
  historyFilteredHint: 'Prueba cambiando el filtro para ver el resto de pedidos del cliente.',
  viewAll: 'Ver todos',
  updated: 'Cliente actualizado correctamente.',
  updateFailed: 'No fue posible actualizar el cliente.',
} as const;

/** Editar cliente dialog (Spanish copy). */
export const EDIT_CUSTOMER_MESSAGES = {
  title: 'Editar cliente',
  name: 'Nombre',
  namePlaceholder: 'Ej. María Gómez',
  phone: 'Teléfono *',
  phoneChangedHint:
    'El nuevo número se actualizará automáticamente en todos sus pedidos asociados.',
  dialCodeLabel: 'Indicativo de país',
  localNumberPlaceholder: 'Número local',
  colombianPlaceholder: '300 123 4567',
  reason: 'Motivo del cambio (opcional)',
  reasonPlaceholder: 'Ej. Corrección de dígito en caja',
  cancel: 'Cancelar',
  save: 'Guardar cambios',
  saving: 'Guardando...',
  validation: {
    phoneRequired: 'Ingresa un número de teléfono.',
    colombianPhone: 'Los números de Colombia (+57) deben tener 10 dígitos.',
    internationalPhone: (min: number, max: number) =>
      `Ingresa un número válido con indicativo de país (entre ${min} y ${max} dígitos).`,
  },
} as const;

/** Phone rules of Editar cliente (stored as digits with the country code, e.g. 573001234567). */
export const CUSTOMER_PHONE_RULES = {
  defaultDialCode: '57',
  usDialCode: '1',
  maxDialCodeDigits: 4,
  colombiaLocalDigits: 10,
  usLocalDigits: 10,
  maxLocalDigits: 14,
  minE164Digits: 7,
  maxE164Digits: 15,
} as const;

/** Same limits as the API (apps/backend/src/modules/customers/customers.constants.ts). */
export const CUSTOMER_NAME_MAX_LENGTH = 100;
export const CUSTOMER_REASON_MAX_LENGTH = 300;

export type CustomerOrderFilter =
  'ALL' | 'TO_COLLECT' | 'TO_DELIVER' | 'PAID' | 'DELIVERED' | 'CANCELLED';

/** Filters of the customer's order history, with the empty message of each. */
export const CUSTOMER_ORDER_FILTERS: {
  value: CustomerOrderFilter;
  label: string;
  statuses?: OrderStatus[];
  paymentStatuses?: OrderPaymentStatus[];
  empty: string;
}[] = [
  { value: 'ALL', label: 'Todos', empty: CUSTOMERS_MESSAGES.historyEmpty },
  {
    value: 'TO_COLLECT',
    label: 'Por cobrar',
    paymentStatuses: ['UNPAID', 'PARTIALLY_PAID'],
    empty: 'No hay pedidos pendientes por cobrar de este cliente.',
  },
  {
    value: 'TO_DELIVER',
    label: 'Por entregar',
    statuses: ['PENDING', 'IN_PREPARATION', 'READY'],
    empty: 'No hay pedidos pendientes por entregar de este cliente.',
  },
  {
    value: 'PAID',
    label: 'Pagados',
    paymentStatuses: ['PAID'],
    empty: 'Aún no hay pedidos pagados al 100% de este cliente.',
  },
  {
    value: 'DELIVERED',
    label: 'Entregados',
    statuses: ['DELIVERED'],
    empty: 'Aún no hay pedidos entregados de este cliente.',
  },
  {
    value: 'CANCELLED',
    label: 'Anulados',
    statuses: ['CANCELLED'],
    empty: 'No hay pedidos anulados de este cliente.',
  },
];

/** URL param with the phone of the open customer (`?id=…`). */
export const CUSTOMER_PANEL_PARAM = 'id';
