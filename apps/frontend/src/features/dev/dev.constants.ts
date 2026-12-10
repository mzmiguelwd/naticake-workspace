export const TEST_PHONES_PATH = '/test-phones';
export const HTTP_FORBIDDEN = 403;

/** Same limit as the API (apps/backend/src/modules/test-phones/test-phones.constants.ts). */
export const TEST_PHONE_LABEL_MAX_LENGTH = 100;
/** The API checks the phone itself; this only stops absurd input. */
export const TEST_PHONE_INPUT_MAX_LENGTH = 100;
/** The health check waits this long before giving up (the API may be waking up). */
export const HEALTH_TIMEOUT_MS = 60_000;

export type DevTab = 'phones' | 'health';

/** Panel de desarrollo (Spanish copy). */
export const DEV_MESSAGES = {
  title: 'Panel de desarrollo',
  description: 'Gestiona teléfonos autorizados para pruebas y verifica el estado del backend.',
  tabsLabel: 'Herramientas de desarrollo',
  tabs: { phones: 'Teléfonos de prueba', health: 'Estado de la API' } as Record<DevTab, string>,
  connectionFailed: 'No fue posible conectar. Intenta de nuevo.',
  forbidden: 'No tienes permiso para gestionar teléfonos de prueba.',
  created: 'Teléfono registrado.',
  updated: 'Etiqueta actualizada.',
  removed: 'Teléfono retirado. El historial se conserva.',
  form: {
    title: 'Registrar teléfono de prueba',
    hint: 'Retirarlos conserva sus clientes, pedidos y conversaciones de prueba.',
    phone: 'Teléfono internacional *',
    phoneHint: 'Incluye indicativo (8 a 15 dígitos).',
    phonePlaceholder: '+57 300 123 4567',
    label: 'Etiqueta (opcional)',
    labelPlaceholder: 'Ej. QA WhatsApp',
    submitting: 'Procesando…',
    submit: 'Registrar',
  },
  list: {
    title: 'Teléfonos registrados',
    emptyTitle: 'Aún no hay teléfonos de prueba',
    emptyDescription: 'Registra un número arriba para habilitar pedidos de prueba.',
  },
  card: {
    label: 'Etiqueta',
    noLabel: 'Sin etiqueta',
    save: 'Guardar',
    cancel: 'Cancelar',
    editLabel: 'Editar etiqueta',
    remove: 'Retirar',
    removeQuestion:
      '¿Retirar este teléfono? Su historial de prueba se conservará. Esto no lo convierte en cliente real.',
    confirmRemove: 'Confirmar retiro',
  },
  health: {
    connecting: 'Conectando con el backend…',
    connected: (ms: number) => `Conectado (${ms} ms)`,
    offline: 'Sin conexión',
    api: (path: string) => `API: ${path}`,
    timeout: 'El backend tardó demasiado en responder',
    status: (status: number) => `El backend respondió ${status}`,
    unknown: 'Error desconocido',
    retry: 'Reintentar',
  },
} as const;
