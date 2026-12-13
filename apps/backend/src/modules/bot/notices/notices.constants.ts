export const NOTICES_PATHS = { notify: '/:id' } as const;

/**
 * Manual "your order is ready / on its way" notice, sent to the customer (Spanish). Marking an
 * order READY sends nothing: the operator decides when to tell the customer.
 */
export const ORDER_NOTICE_MESSAGES = {
  readyForPickup: (orderNumber: number) =>
    `🍪 ¡Tu pedido *#${orderNumber}* está listo! Ya puedes pasar a recogerlo. ¡Te esperamos!`,
  onTheWay: (orderNumber: number) =>
    `🛵 ¡Tu pedido *#${orderNumber}* va en camino! Recuerda que el valor del domicilio se le paga al conductor al recibir.`,
} as const;

export const NOTICES_VALIDATION_MESSAGES = {
  invalidOrderId: 'El identificador del pedido no es válido.',
} as const;
