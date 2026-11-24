export const EVENTS_PATHS = {
  list: '/',
  create: '/',
  detail: '/:id',
  update: '/:id',
  updateStatus: '/:id/status',
  remove: '/:id',
} as const;

export const EVENT_LIMITS = {
  nameMax: 120,
  locationMax: 200,
  notesMax: 500,
} as const;

export const EVENT_ERROR_CODES = {
  notFound: 'EVENT_NOT_FOUND',
  invalidDateRange: 'EVENT_INVALID_DATE_RANGE',
  hasOrders: 'EVENT_HAS_ORDERS',
} as const;

export const EVENT_MESSAGES = {
  notFound: 'Evento no encontrado.',
  invalidDateRange: 'La fecha de finalización debe ser posterior a la fecha de inicio.',
  hasOrders: 'No se puede eliminar un evento con pedidos asociados. Ciérralo en su lugar.',
} as const;
