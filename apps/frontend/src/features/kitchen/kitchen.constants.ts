export const KDS_PATH = '/kds';
export const KDS_STREAM_PATH = '/api/kds/stream';
export const ORDERS_PATH = '/orders';
export const ORDER_NOTICES_PATH = '/order-notices';

export const KDS_ADVANCE_PERMISSION = 'orders:advance_kitchen';
export const KDS_DELIVER_PERMISSION = 'orders:deliver';
export const STATE_CONFLICT_CODE = 'STATE_CONFLICT';

export const KDS_FALLBACK_POLL_MS = 30_000;
export const KDS_TIMER_TICK_MS = 15_000;
export const KDS_URGENT_THRESHOLD_MINUTES = 60;

export const KDS_RECONNECT_INITIAL_MS = 1_000;
export const KDS_RECONNECT_MAX_MS = 30_000;

export const KDS_SSE_EVENTS = {
  statusChanged: 'order.status_changed',
  removed: 'order.removed',
} as const;

export const KDS_MESSAGES = {
  emptyPending: 'Sin pedidos pendientes',
  emptyInPreparation: 'Sin pedidos en preparación',
  emptyReady: 'Sin pedidos listos',
  orderReady: (orderNumber: string) => `Pedido ${orderNumber} listo`,
  orderDelivered: (orderNumber: string) => `Pedido ${orderNumber} entregado`,
  customerNotified: (orderNumber: string) => `Avisamos al cliente del pedido ${orderNumber}`,
  notifyError: 'No pudimos avisar al cliente.',
  upcomingTitle: 'Próximos días',
  emptyToday: 'No hay pedidos para hoy',
  emptyQueue: 'No hay pedidos por preparar',
  reconnecting: 'Sin conexión. Reintentando…',
  conflict: 'Este pedido ya fue tomado por otro usuario',
  loadError: 'No pudimos cargar la cola de cocina.',
  transitionError: 'No pudimos actualizar el estado del pedido.',
  title: 'Cocina',
  loading: 'Cargando cola de cocina',
  description: 'Cola en vivo ordenada por hora de entrega.',
  live: 'En vivo',
  reconnectingBadge: 'Reconectando',
  filterLabel: 'Filtrar pedidos por estado en cocina',
  filters: {
    ALL: (count: number) => `Todos (${count})`,
    PENDING: (count: number) => `Por preparar (${count})`,
    IN_PREPARATION: (count: number) => `En preparación (${count})`,
    READY: (count: number) => `Listos (${count})`,
  },
  columns: { PENDING: 'Por preparar', IN_PREPARATION: 'En preparación', READY: 'Listos' },
  countdown: {
    overdue: (duration: string) => `Atrasado ${duration}`,
    now: 'Entrega ahora',
    startNow: (duration: string) => `Faltan ${duration} · Iniciar ya`,
    remaining: (duration: string) => `Faltan ${duration}`,
    later: (duration: string) => `En ${duration}`,
  },
  duration: {
    minutes: (minutes: number) => `${minutes} min`,
    hours: (hours: number, minutes: number) =>
      minutes > 0 ? `${hours} h ${minutes} min` : `${hours} h`,
    days: (days: number) => (days === 1 ? '1 día' : `${days} días`),
  },
  today: (time: string) => `Hoy, ${time}`,
  tomorrow: (time: string) => `Mañana, ${time}`,
  card: {
    delivery: 'Domicilio',
    pickup: 'Retiro en tienda',
    ready: 'Listo',
    elapsed: (minutes: number, max: number) =>
      max > 0 ? `${minutes} min / ${max} min` : `${minutes} min`,
    deliveryAt: (label: string) => `Entrega: ${label}`,
    prepEstimate: (minutes: number) => `Prep. est.: ${minutes} min`,
    notified: (time: string) => `Cliente avisado · ${time}`,
    notifying: 'Avisando…',
    notifyOnTheWay: 'Avisar que salió',
    notifyReady: 'Avisar que está listo',
    start: 'Iniciar preparación',
    starting: 'Iniciando…',
    backToPending: 'Devolver a por preparar',
    markReady: 'Marcar como listo',
    markingReady: 'Marcando listo…',
    backToPreparation: 'Devolver a en preparación',
    deliver: 'Entregar',
    delivering: 'Entregando…',
    readyForDelivery: 'Listo para entrega',
  },
} as const;
