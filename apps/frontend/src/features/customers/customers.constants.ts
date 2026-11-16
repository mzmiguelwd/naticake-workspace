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
export const DISPLAY_CURRENCY = 'COP';
/** Test orders (Dev) are shown as "T-105". */
export const TEST_ORDER_PREFIX = 'T-';

export const CUSTOMERS_ERROR_CODES = {
  customerNotFound: 'CUSTOMER_NOT_FOUND',
} as const;

/** Messages shown to the end user (Spanish). */
export const CUSTOMERS_MESSAGES = {
  title: 'Búsqueda de Clientes',
  subtitle: 'Consulta historial y fidelidad para atender con contexto',
  searchPlaceholder: 'Buscar por teléfono (ej. 57300...) o nombre...',
  loadFailed: 'No se pudo cargar la información de clientes.',
  emptyTitle: 'No encontramos clientes con ese dato',
  emptyDescription: 'Verifica el número de teléfono o el nombre e intenta nuevamente.',
  noName: 'Sin nombre registrado',
  noNameDetail: 'Cliente sin nombre',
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
