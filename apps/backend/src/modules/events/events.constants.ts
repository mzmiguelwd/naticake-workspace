export const EVENTS_PATHS = {
  list: '/',
  create: '/',
  detail: '/:id',
  update: '/:id',
  updateStatus: '/:id/status',
} as const;

export const EVENT_LIMITS = {
  nameMax: 120,
  locationMax: 200,
  notesMax: 500,
} as const;

export const EVENT_MESSAGES = {
  notFound: 'Evento no encontrado.',
  invalidDateRange: 'La fecha de finalización debe ser posterior a la fecha de inicio.',
} as const;

export const EVENT_ERROR_CODES = {
  notFound: 'EVENT_NOT_FOUND',
  invalidDateRange: 'EVENT_INVALID_DATE_RANGE',
} as const;
