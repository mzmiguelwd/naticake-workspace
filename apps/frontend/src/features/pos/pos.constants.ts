export const MENU_SKELETON_CARDS = 4;

/** Same limits as the API (apps/backend/src/modules/orders/orders.constants.ts). */
export const MAX_QUANTITY_PER_PRODUCT = 50;
export const MAX_COMBO_QUANTITY = 50;
export const MAX_TOTAL_QUANTITY = 99;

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

/** Checkout (Mostrador): the panel with the cart and the order form. */
export const CHECKOUT_MESSAGES = {
  title: 'Resumen del pedido',
  itemCount: (count: number) => `${count} ${count === 1 ? 'ítem' : 'ítems'}`,
  selectedProducts: 'Productos seleccionados',
  decrease: (name: string) => `Disminuir cantidad de ${name}`,
  increase: (name: string) => `Aumentar cantidad de ${name}`,
  remove: (name: string) => `Eliminar ${name}`,
  initialStatus: 'Estado inicial',
  deliveredNow: 'Entregado ahora',
  toPrepare: 'Por preparar',
  submit: (total: string) => `Confirmar pedido · ${total}`,
  submitting: 'Procesando…',
  unexpectedError: 'Ocurrió un error inesperado.',
  created: (orderNumber: number) => `Pedido #${orderNumber} registrado`,
  viewOrders: 'Ver pedidos',
  viewOrder: 'Ver pedido',
  filterByCategory: 'Filtrar por categoría',
  allCategories: 'Todas',
  combos: {
    available: 'Combos disponibles',
    clear: 'Quitar todo',
    removeOne: (name: string) => `Quitar un ${name}`,
    addOne: (name: string) => `Agregar otro ${name}`,
  },
  payment: {
    title: 'Pago',
    totalToPay: 'Total a pagar',
    paid: 'Pagado',
    pending: 'Pendiente',
    methodUnspecified: 'Método no especificado',
    specifyMethod: 'Especificar método',
    pendingNote: 'El pedido quedará pendiente por cobrar.',
    unspecified: 'No especificado',
    removePayment: (method: string) => `Eliminar pago de ${method}`,
    balance: 'Saldo pendiente:',
    overpaid: (amount: string) =>
      `Los pagos registrados superan el total por ${amount}. Elimina y vuelve a agregar el pago.`,
    amountToPay: 'Monto a abonar',
    withoutMethod: 'Sin especificar método',
    hide: 'Ocultar',
    methods: { CASH: 'Efectivo', BANK_TRANSFER: 'Transf.', CARD: 'Tarjeta' },
  },
  product: {
    description: 'Descripción',
    noDescription: 'Este producto no tiene descripción registrada.',
    close: 'Cerrar',
    viewDetail: (name: string) => `Ver detalle de ${name}`,
    add: (name: string) => `Agregar: ${name}`,
  },
} as const;

export type PosTab = 'live' | 'manual' | 'orders' | 'proofs';

export const POS_TAB_IDS: PosTab[] = ['live', 'manual', 'orders', 'proofs'];
/** Shown only to staff who confirm payments (payments:confirm). */
export const POS_REVIEW_TABS: readonly PosTab[] = ['proofs'];

export const POS_TAB_LABELS: Record<PosTab, string> = {
  live: 'Mostrador',
  manual: 'Manual',
  orders: 'Pedidos del día',
  proofs: 'Por verificar',
};

/** Phone labels; by default the first word of the full label. */
export const POS_TAB_SHORT_LABELS: Partial<Record<PosTab, string>> = { proofs: 'Verificar' };

export const DEFAULT_POS_TAB: PosTab = 'live';
export const POS_TAB_PARAM = 'tab';

/** Header of the Caja screen. */
export const POS_VIEW_MESSAGES = {
  title: 'Caja',
  subtitle:
    'Registra ventas en mostrador, cargas en bloque, gestiona los pedidos del día y verifica transferencias.',
  tabsLabel: 'Secciones de caja',
} as const;
