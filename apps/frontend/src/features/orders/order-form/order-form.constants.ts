/** Preset reasons for a manual discount; "Otro" lets the cashier type one. */
export const DISCOUNT_REASON_OPTIONS = [
  'Cliente frecuente',
  'Cortesía',
  'Ajuste especial',
] as const;

export const OTHER_DISCOUNT_REASON = 'Otro';

/** Same rules as the API (orders.constants.ts). */
export const MIN_DELIVERY_ADDRESS_LENGTH = 10;
export const DISCOUNT_REASON_MAX_LENGTH = 200;
export const DELIVERY_TEXT_MAX_LENGTH = 500;
export const CUSTOMER_NAME_MAX_LENGTH = 100;

/** Sections of the order form, in the order the checkout shows them. */
export const ORDER_FORM_SECTIONS = {
  discount: 'Combo o descuento',
  customer: 'Cliente',
  delivery: 'Entrega',
  schedule: 'Programación',
  event: 'Evento o feria',
} as const;

/** Copy of the order form shared by the Caja checkout and Editar pedido (Spanish). */
export const ORDER_FORM_MESSAGES = {
  validation: {
    phoneRequired: 'El teléfono es obligatorio para envíos a domicilio.',
    colombianPhone: 'Ingresa un número celular colombiano de 10 dígitos.',
    internationalPhone: (min: number, max: number) =>
      `Ingresa un número internacional válido (${min} a ${max} dígitos en total).`,
    addressTooShort: `Debe tener al menos ${MIN_DELIVERY_ADDRESS_LENGTH} caracteres.`,
    feeRequired: 'Escribe el costo del domicilio. Si no se cobra, escribe 0.',
    invalidFee: 'Tarifa inválida.',
    discountAboveSubtotal: 'El descuento no puede superar el subtotal.',
    totalNotPositive: 'El total del pedido debe ser mayor a cero.',
    discountReasonsTooLong: `Los motivos juntos no pueden superar ${DISCOUNT_REASON_MAX_LENGTH} caracteres.`,
    scheduleRequired: 'Selecciona la fecha y hora.',
    pastInFuture: 'La fecha pasada no puede estar en el futuro.',
    maxBackdate: (days: number) => `Máximo ${days} días de antigüedad.`,
    scheduleBeforeNow: 'La fecha programada debe ser posterior a ahora.',
    maxScheduleDays: (days: number) => `Máximo ${days} días.`,
  },
  summary: {
    noDiscount: 'Sin descuento',
    customerRequired: 'Requerido para domicilio',
    customerOptional: 'Cliente mostrador (opcional)',
    pickup: 'Recoger en tienda',
    delivery: 'Domicilio',
    now: 'Ahora (inmediato)',
    pickDateTime: 'Seleccionar fecha y hora',
    past: (date: string) => `Pasado · ${date}`,
    noEvent: 'Sin evento asociado',
  },
  customer: {
    hintRequired: 'Busca un cliente registrado o ingresa uno nuevo.',
    hintOptional: 'Busca un cliente, ingresa uno nuevo o déjalo vacío para cliente mostrador.',
    searchPlaceholder: 'Buscar por nombre o teléfono...',
    searchLabel: 'Buscar cliente por teléfono o nombre',
    notFound: 'Cliente no encontrado. Se registrará como nuevo.',
    phoneRequired: 'Teléfono *',
    phoneOptional: 'Teléfono (opcional)',
    dialCodeLabel: 'Indicativo de país',
    localPhonePlaceholder: '300 123 4567',
    localNumberPlaceholder: 'Número local',
    name: 'Nombre',
    namePlaceholder: 'Ej. Juan Pérez',
  },
  delivery: {
    pickup: 'En tienda',
    delivery: 'Domicilio',
    address: 'Dirección de entrega *',
    addressPlaceholder: 'Ej. Calle 123 #45-67, Barrio...',
    notes: 'Indicaciones (opcional)',
    notesPlaceholder: 'Apto, conjunto, timbre...',
    fee: 'Costo del domicilio *',
  },
  schedule: {
    now: 'Ahora',
    future: 'Programar',
    past: 'Pasado',
    saleDateTime: 'Fecha y hora de la venta',
    deliveryDateTime: 'Fecha y hora de entrega',
    prepEstimate: (minutes: number) => `Preparación estimada: ${minutes} min (referencial).`,
    pastNote: 'Se registrará como entregado en esa fecha para tus métricas.',
  },
  event: {
    label: 'Evento o feria',
    none: 'Sin evento (venta general)',
  },
  discounts: {
    amountRequired: 'Ingresa un monto mayor a cero.',
    amountAboveMax: (max: string) => `El monto supera el máximo disponible (${max}).`,
    reasonRequired: 'Especifica el motivo del descuento.',
    remove: (reason: string) => `Quitar descuento ${reason}`,
    addTitle: 'Agregar descuento manual',
    max: (amount: string) => `Máx. ${amount}`,
    customReasonLabel: 'Especificar motivo del descuento',
    customReasonPlaceholder: 'Especifica el motivo del descuento',
    amountLabel: 'Monto del descuento',
    add: 'Agregar',
    /** Reason of a saved discount that has none. */
    fallbackReason: 'Descuento',
  },
} as const;
