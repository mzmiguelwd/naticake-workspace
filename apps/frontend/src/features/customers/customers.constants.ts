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
/** Test orders (Dev) are shown as "T-105". */
export const TEST_ORDER_PREFIX = 'T-';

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
} as const;

/** URL param with the phone of the open customer (`?id=…`). */
export const CUSTOMER_PANEL_PARAM = 'id';
