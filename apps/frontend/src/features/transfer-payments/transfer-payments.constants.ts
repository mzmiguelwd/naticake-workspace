/** Same API path and limits as the backend (apps/backend/src/modules/transfer-payments). */
export const TRANSFER_PAYMENTS_PATH = '/transfer-payments';
export const TRANSFER_VERIFY_PERMISSION = 'transfers:verify';
export const PROOF_LIMITS = {
  rejectReasonMin: 5,
  rejectReasonMax: 200,
  referenceMax: 100,
} as const;

/** Ready-made reasons for the most common rejections (the person can still write one). */
export const REJECT_REASON_SUGGESTIONS = [
  'No vemos la transferencia en la cuenta.',
  'El monto no coincide con el total del pedido.',
  'El comprobante no se ve completo o no es legible.',
] as const;

/** Chat → payments by transfer (Spanish copy). */
export const TRANSFERS_MESSAGES = {
  title: 'Pagos por transferencia',
  summary: (orders: number, balance: string) =>
    `${orders} ${orders === 1 ? 'pedido' : 'pedidos'} · saldo ${balance}`,
  dueAt: (time: string) => `Comprobante hasta ${time}`,
  toggle: (open: boolean) => (open ? 'Ocultar pagos' : 'Ver pagos'),
  loadFailed: 'No se pudieron cargar los pagos de este cliente.',
  check: 'Revisa el dinero en la cuenta del banco antes de confirmar.',
  proofWaiting: 'Comprobante por verificar',
  noProof: 'Sin comprobante',
  balance: (amount: string) => `Saldo ${amount}`,
  delivery: 'Domicilio',
  pickup: 'Recoge',
  scheduled: (when: string) => `Para ${when}`,
  testBadge: 'Prueba',
  view: 'Ver comprobante',
  confirm: 'Confirmar pago',
  reject: 'Rechazar',
  // Proof viewer
  fileTitle: (order: string) => `Comprobante del pedido ${order}`,
  fileAlt: (order: string) => `Comprobante de transferencia del pedido ${order}`,
  // Confirm
  confirmTitle: (order: string) => `Confirmar pago del pedido ${order}`,
  confirmCheck:
    'Confirma solo si ya viste el dinero en la cuenta. Si llegó menos, escribe el monto recibido: el resto queda pendiente. El cliente recibe la confirmación por WhatsApp.',
  amount: 'Monto recibido (COP)',
  orderBalance: (amount: string) => `Saldo del pedido: ${amount}`,
  amountInvalid: (max: string) => `Escribe un monto mayor a 0 y hasta ${max}.`,
  reference: 'Referencia (opcional)',
  referencePlaceholder: 'Número de la transferencia',
  confirming: 'Confirmando…',
  confirmed: (order: string) => `Pago del pedido ${order} confirmado`,
  confirmFailed: 'No se pudo confirmar el pago.',
  // Reject
  rejectTitle: (order: string) => `Rechazar comprobante del pedido ${order}`,
  rejectHint: 'El cliente recibe este motivo por WhatsApp y puede enviar otro comprobante.',
  reason: 'Motivo',
  reasonInvalid: `Escribe entre ${PROOF_LIMITS.rejectReasonMin} y ${PROOF_LIMITS.rejectReasonMax} caracteres.`,
  rejecting: 'Rechazando…',
  rejected: (order: string) => `Comprobante del pedido ${order} rechazado`,
  rejectFailed: 'No se pudo rechazar el comprobante.',
} as const;
