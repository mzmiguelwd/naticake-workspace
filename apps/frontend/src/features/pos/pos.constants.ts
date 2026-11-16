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
  subtotal: 'Subtotal aproximado',
} as const;

export const POS_TAB_IDS = ['live', 'manual', 'ready'] as const;
export type PosTab = (typeof POS_TAB_IDS)[number];
export const DEFAULT_POS_TAB: PosTab = 'live';
/** The active tab lives in the URL (`/pos?tab=ready`) so it survives a reload. */
export const POS_TAB_PARAM = 'tab';

export const POS_TAB_LABELS: Record<PosTab, string> = {
  live: 'Mostrador',
  manual: 'Manual',
  ready: 'Entregas',
};
