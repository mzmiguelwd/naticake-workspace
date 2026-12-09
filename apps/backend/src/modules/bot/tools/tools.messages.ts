import { MAX_QUANTITY_PER_PRODUCT, MIN_DELIVERY_ADDRESS_LENGTH } from '../../orders/index.js';

/**
 * Results the tools return (Spanish). The LLM relays them and the guided flow shows `error`
 * to the customer as is. Tool and argument descriptions stay next to each declaration: they are
 * instructions for the model, not copy for the customer.
 */
export const TOOL_MESSAGES = {
  emptyMenuNote:
    'Hoy no hay productos disponibles. Díselo al cliente con amabilidad e invítalo a escribir más tarde. No pases la conversación a un asesor por esto.',
  emptyCart: 'El carrito está vacío.',
  orderAlreadyCreated: 'El pedido ya fue creado; no se creó uno nuevo.',
} as const;

export const TOOL_ERRORS = {
  missingProductId: 'Falta productId.',
  productUnavailable: 'Ese producto no existe o no está disponible. Consulta get_menu.',
  missingQuantity: `Falta quantity (entero de 1 a ${MAX_QUANTITY_PER_PRODUCT}).`,
  quantityTooHigh: `La cantidad máxima por producto es ${MAX_QUANTITY_PER_PRODUCT}.`,
  addressRequired: `Para domicilio necesito la dirección completa (mínimo ${MIN_DELIVERY_ADDRESS_LENGTH} caracteres, con barrio).`,
  prepTimeTooShort: (prepMinutes: number) =>
    `Necesitamos al menos ${prepMinutes} minutos de preparación.`,
  tooFarAhead: (maxDays: number) => `Solo tomamos pedidos hasta ${maxDays} días adelante.`,
  closedAtThatTime: 'A esa hora el negocio está cerrado.',
  productsRemoved: 'Algunos productos ya no están disponibles y se quitaron del carrito.',
  emptyCart: 'El carrito está vacío.',
  deliveryMissing: 'Falta definir el método de entrega, la fecha y la hora (set_delivery).',
  timeNoLongerAvailable:
    'La hora elegida ya no está disponible. Pide una nueva hora con set_delivery.',
  orderNotFound: 'No encontré ese pedido para este número de WhatsApp.',
  invalidDate: 'date debe ser YYYY-MM-DD',
  invalidTime: 'time debe ser HH:mm (24 h)',
  /** Returned to the model when a tool throws: no internal details. */
  internalError: 'Error interno al ejecutar la herramienta.',
  toolLimitReached: 'Límite de acciones alcanzado. Responde al cliente.',
} as const;

export const DELIVERY_METHOD_LABELS = {
  DELIVERY: 'Domicilio',
  PICKUP: 'Recoge en el local',
} as const;
