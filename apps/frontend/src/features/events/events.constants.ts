import {
  OPEN_STATUSES,
  type OrderHistoryFilter,
  UNPAID_STATUSES,
} from '../orders/components/order-history/order-history.constants';

export const EVENTS_PATH = '/events';
export const EVENTS_PERMISSION_MANAGE = 'events:manage';

/** Same limits as the API (apps/backend/src/modules/events/events.constants.ts). */
export const EVENT_LIMITS = {
  nameMin: 2,
  nameMax: 120,
  locationMin: 2,
  locationMax: 200,
  notesMax: 500,
} as const;

/** Same rules as the API image upload (catalog.constants.ts). */
export const EVENT_IMAGE = {
  types: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 2 * 1024 * 1024,
} as const;

/** A new event lasts a working day unless the admin changes it. */
export const DEFAULT_EVENT_DURATION_MS = 8 * 60 * 60_000;

export type EventStatusFilter = 'ALL' | 'ACTIVE' | 'CLOSED';
export type EventOrderFilter = 'ALL' | 'TO_COLLECT' | 'TO_DELIVER' | 'PAID' | 'DELIVERED';

export const EVENT_STATUS_FILTERS: { value: EventStatusFilter; label: string; empty: string }[] = [
  { value: 'ALL', label: 'Todos', empty: 'No hay eventos registrados.' },
  { value: 'ACTIVE', label: 'Activos', empty: 'No hay eventos activos en este momento.' },
  { value: 'CLOSED', label: 'Cerrados', empty: 'No hay eventos cerrados.' },
];

/** Filters of an event's orders, with the empty message of each. */
export const EVENT_ORDER_FILTERS: OrderHistoryFilter<EventOrderFilter>[] = [
  { value: 'ALL', label: 'Todos', empty: 'Aún no hay pedidos asociados a este evento.' },
  {
    value: 'TO_COLLECT',
    label: 'Por cobrar',
    paymentStatuses: UNPAID_STATUSES,
    empty: 'No hay pedidos pendientes por cobrar en este evento.',
  },
  {
    value: 'TO_DELIVER',
    label: 'Por entregar',
    statuses: OPEN_STATUSES,
    empty: 'No hay pedidos pendientes por entregar en este evento.',
  },
  {
    value: 'PAID',
    label: 'Pagados',
    paymentStatuses: ['PAID'],
    empty: 'Aún no hay pedidos pagados al 100% en este evento.',
  },
  {
    value: 'DELIVERED',
    label: 'Entregados',
    statuses: ['DELIVERED'],
    empty: 'Aún no hay pedidos entregados en este evento.',
  },
];

/** Eventos y ferias (Spanish copy). */
export const EVENTS_MESSAGES = {
  title: 'Eventos y ferias',
  description: 'Administra eventos y ferias para asociarlos a las ventas en caja.',
  create: 'Nuevo evento',
  loading: 'Cargando eventos',
  loadFailed: 'No se pudieron cargar los eventos.',
  emptyTitle: 'Aún no hay eventos registrados',
  emptyManage: 'Crea tu primer evento o feria para empezar a asociar pedidos.',
  emptyView: 'Aún no hay eventos disponibles.',
  count: (total: number, filtered: boolean) =>
    `${total} ${filtered ? 'resultado' : 'evento'}${total === 1 ? '' : 's'}`,
  noMatchesTitle: 'No se encontraron eventos con los filtros aplicados.',
  noMatchesDescription: 'Prueba ajustando la búsqueda, el mes o el estado.',
  clearFilters: 'Limpiar filtros',
  toggleFailed: 'No se pudo actualizar el estado del evento.',
  toasts: {
    created: 'Evento creado correctamente.',
    updated: 'Evento actualizado correctamente.',
    closed: 'Evento cerrado correctamente.',
    reopened: 'Evento reabierto correctamente.',
    deleted: 'Evento eliminado correctamente.',
  },
  filters: {
    searchPlaceholder: 'Buscar por nombre, ubicación o notas…',
    searchLabel: 'Buscar eventos',
    allMonths: 'Todos los meses',
    monthLabel: 'Filtrar por mes y año',
    statusLabel: 'Filtrar eventos por estado',
  },
  card: {
    active: 'Activo',
    closed: 'Cerrado',
    start: 'Inicio:',
    end: 'Fin:',
    ordersCount: (count: number) =>
      count === 1 ? '1 pedido asociado' : `${count} pedidos asociados`,
    viewPhoto: 'Ver foto',
    viewPhotoLabel: (name: string) => `Ver foto completa de ${name}`,
    photoAlt: (name: string) => `Stand de ${name}`,
    edit: 'Editar',
    close: 'Cerrar',
    reopen: 'Reabrir',
    remove: 'Eliminar',
    viewDetail: 'Ver detalle',
  },
  detail: {
    back: 'Volver a eventos y ferias',
    loading: 'Cargando evento',
    loadFailed: 'No fue posible cargar el detalle del evento.',
    orders: 'Pedidos',
    totalSales: 'Total vendido',
    totalPaid: 'Recaudado',
    pending: 'Por cobrar',
    ordersTitle: 'Pedidos del evento',
    ordersFilterLabel: 'Filtrar pedidos del evento',
    emptyHint: 'Cuando registres ventas en caja asociadas a este evento, aparecerán aquí.',
    filteredHint: 'Prueba cambiando el filtro para ver el resto de pedidos del evento.',
  },
  form: {
    createTitle: 'Nuevo evento',
    editTitle: 'Editar evento',
    name: 'Nombre del evento',
    namePlaceholder: 'Ej. Feria Emprendedores Jardín Plaza',
    location: 'Ubicación',
    locationPlaceholder: 'Ej. Plazoleta principal, Stand 14',
    startsAt: 'Fecha y hora de inicio',
    endsAt: 'Fecha y hora de finalización',
    notes: 'Notas (opcional)',
    notesPlaceholder: 'Ej. Horario de montaje, punto de energía o contacto del organizador',
    active: 'Evento activo',
    activeHint: 'Visible en caja para asociar ventas a este evento.',
    cancel: 'Cancelar',
    saving: 'Guardando…',
    save: 'Guardar cambios',
    create: 'Crear evento',
    saveFailed: 'No se pudo guardar el evento.',
    image: {
      label: 'Foto del stand o feria (opcional)',
      previewAlt: 'Vista previa del evento',
      change: 'Cambiar',
      remove: 'Quitar imagen',
      upload: 'Subir foto del stand',
      uploadHint: 'JPG, PNG o WebP · Máximo 2 MB',
      invalidType: 'Solo se permiten imágenes JPG, PNG o WebP.',
      tooLarge: 'La imagen debe pesar máximo 2 MB.',
      readFailed: 'No se pudo leer la imagen seleccionada.',
    },
    validation: {
      nameMin: `El nombre debe tener al menos ${EVENT_LIMITS.nameMin} caracteres.`,
      locationMin: `La ubicación debe tener al menos ${EVENT_LIMITS.locationMin} caracteres.`,
      endBeforeStart: 'La fecha de finalización debe ser posterior a la fecha de inicio.',
    },
  },
  delete: {
    title: 'Eliminar evento',
    blockedTitle: 'No se puede eliminar',
    question: {
      before: '¿Eliminar permanentemente',
      after: '? Esta acción solo es posible si no tiene pedidos asociados y no se puede deshacer.',
    },
    blockedActive:
      ' ya tiene pedidos asociados y no se puede eliminar. ¿Deseas cerrarlo para que deje de aparecer en caja?',
    blockedClosed:
      ' ya tiene pedidos asociados y debe conservarse en el historial. El evento ya se encuentra cerrado.',
    confirm: 'Eliminar',
    closeEvent: 'Cerrar evento',
    understood: 'Entendido',
    closeFailed: 'No se pudo cerrar el evento.',
    deleteFailed: 'No se pudo eliminar el evento.',
  },
} as const;
