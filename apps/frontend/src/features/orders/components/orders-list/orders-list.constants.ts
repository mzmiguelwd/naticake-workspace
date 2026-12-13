import type { DeliveryMethod } from '../../orders.types';

export type OrderQuickView = 'all' | 'to_collect' | 'to_deliver' | 'paid' | 'delivered';

/** Wait before a typed search reaches the API. */
export const SEARCH_DEBOUNCE_MS = 300;

export const QUICK_VIEW_OPTIONS: { value: OrderQuickView; label: string }[] = [
  { value: 'all', label: 'Todos' },
  { value: 'to_collect', label: 'Por cobrar' },
  { value: 'to_deliver', label: 'Por entregar' },
  { value: 'paid', label: 'Pagados' },
  { value: 'delivered', label: 'Entregados' },
];

export const DELIVERY_FILTER_OPTIONS: { value: DeliveryMethod; label: string }[] = [
  { value: 'DELIVERY', label: 'Domicilio' },
  { value: 'PICKUP', label: 'Recogida en tienda' },
];

/** Pedidos list and its filters (Spanish copy). */
export const ORDERS_LIST_MESSAGES = {
  pageTitle: 'Pedidos',
  pageDescription:
    'Consulta el historial completo de pedidos, filtra por estado y revisa el detalle de cada orden.',
  offline: 'Sin conexión. Mostrando datos guardados.',
  count: (total: number, filtered: boolean) =>
    `${total} ${filtered ? 'resultado' : 'pedido'}${total === 1 ? '' : 's'}`,
  loading: 'Cargando pedidos',
  emptyFilteredTitle: 'No se encontraron pedidos con los filtros aplicados.',
  emptyFilteredDescription: 'Prueba ajustando la búsqueda, el estado o el tipo de entrega.',
  emptyTitle: 'Aún no hay pedidos registrados',
  emptyDescription: 'Los pedidos registrados en caja aparecerán aquí.',
  clearFilters: 'Limpiar filtros',
  filters: {
    searchPlaceholder: 'Buscar por #pedido o teléfono…',
    searchLabel: 'Buscar pedidos',
    anyDate: 'Cualquier fecha',
    dateLabel: 'Filtrar pedidos por día',
    clearDate: 'Quitar filtro de fecha',
    allStatuses: 'Todos los estados',
    statusLabel: 'Filtrar por estado',
    anyDelivery: 'Cualquier entrega',
    deliveryLabel: 'Filtrar por tipo de entrega',
    quickViewsLabel: 'Vistas rápidas de pedidos',
    updating: 'Actualizando lista de pedidos…',
  },
} as const;
