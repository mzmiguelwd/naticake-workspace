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
