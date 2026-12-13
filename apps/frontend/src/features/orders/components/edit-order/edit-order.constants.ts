import type { PaymentMethod } from '../../orders.types';

/** Editar pedido (Spanish copy). */
export const EDIT_ORDER_MESSAGES = {
  title: (orderNumber: string) => `Editar pedido ${orderNumber}`,
  combosIncluded: 'Los combos del pedido ya están incluidos en el descuento.',
  inactiveEvent: 'Evento actual (ya no está activo)',
  reason: 'Motivo del cambio (opcional)',
  reasonPlaceholder: 'Ej. El cliente agregó un producto o cambió la dirección',
  cancel: 'Cancelar',
  save: 'Guardar cambios',
  saving: 'Guardando…',
  refundRequired: 'Debes confirmar la devolución del excedente antes de guardar.',
  updated: (orderNumber: string) => `Pedido ${orderNumber} actualizado.`,
  updateFailed: 'No se pudo actualizar el pedido.',
  items: {
    title: 'Productos',
    unitPrice: (price: string) => `${price} c/u`,
    decrease: (name: string) => `Disminuir cantidad de ${name}`,
    increase: (name: string) => `Aumentar cantidad de ${name}`,
    remove: (name: string) => `Quitar ${name}`,
    addLabel: 'Seleccionar producto para agregar',
    addPlaceholder: 'Agregar otro producto…',
    addOption: (name: string, price: string) => `${name} (${price})`,
    add: 'Agregar',
  },
  summary: {
    title: 'Resumen del pedido',
    subtotal: 'Subtotal',
    discount: 'Descuento',
    deliveryFee: 'Domicilio',
    nextTotal: 'Nuevo total',
    paid: 'Abonado',
    toRefund: 'A devolver',
    balance: 'Saldo pendiente',
  },
  refund: {
    title: 'Devolución al cliente',
    description: 'El nuevo total es menor a lo que el cliente ya pagó.',
    question: '¿Cómo le devolviste el dinero?',
    methodLabel: 'Método de devolución',
    confirm: (amount: string) => `Ya le entregué ${amount} al cliente`,
  },
} as const;

export const REFUND_METHOD_OPTIONS: readonly { value: PaymentMethod; label: string }[] = [
  { value: 'CASH', label: 'Efectivo' },
  { value: 'BANK_TRANSFER', label: 'Transferencia' },
  { value: 'CARD', label: 'Tarjeta' },
];
