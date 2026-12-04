export const MENU_SKELETON_CARDS = 4;
export const CURRENCY_SYMBOL = '$';

/** Messages shown to the end user (Spanish). */
export const POS_MESSAGES = {
  menuLoadFailed: 'No se pudo cargar el menú.',
  searchLabel: 'Buscar productos del menú',
  searchPlaceholder: 'Buscar producto...',
  emptyMenu: 'No hay productos disponibles. Avisa al administrador',
  noResults: 'No se encontraron productos.',
  customersLink: 'Clientes',
  customersLinkTitle: 'Buscar clientes e historial',
  prepTime: 'Preparación',
  minutesUnit: 'min',
  addProduct: 'Agregar',
  cartTitle: 'Carrito',
  clearCart: 'Vaciar carrito',
  emptyCart: 'Agrega productos del menú para comenzar el pedido.',
  subtotal: 'Subtotal',
} as const;

export type PosTab = 'live' | 'manual' | 'orders';

export const POS_TAB_IDS: PosTab[] = ['live', 'manual', 'orders'];

export const POS_TAB_LABELS: Record<PosTab, string> = {
  live: 'Mostrador',
  manual: 'Manual',
  orders: 'Pedidos del día',
};

export const DEFAULT_POS_TAB: PosTab = 'live';
export const POS_TAB_PARAM = 'tab';

export const DISCOUNT_REASON_OPTIONS = [
  'Cliente frecuente',
  'Cortesía',
  'Ajuste especial',
] as const;

export const OTHER_DISCOUNT_REASON = 'Otro';
