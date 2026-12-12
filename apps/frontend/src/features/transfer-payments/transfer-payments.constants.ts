/** Same API path and limits as the backend (apps/backend/src/modules/transfer-payments). */
export const TRANSFER_PAYMENTS_PATH = '/transfer-payments';
export const PROOF_REVIEW_PERMISSION = 'payments:confirm';
export const PROOF_LIMITS = {
  rejectReasonMin: 5,
  rejectReasonMax: 200,
  referenceMax: 100,
} as const;

/** New proofs show up within this time while Caja is open. */
export const PROOFS_POLL_MS = 30_000;

/** Ready-made reasons for the most common rejections (the person can still write one). */
export const REJECT_REASON_SUGGESTIONS = [
  'No vemos la transferencia en la cuenta.',
  'El monto no coincide con el total del pedido.',
  'El comprobante no se ve completo o no es legible.',
] as const;

/** Caja → Por verificar (Spanish copy). */
export const PROOFS_MESSAGES = {
  tab: 'Por verificar',
  loadFailed: 'No se pudieron cargar los comprobantes.',
  emptyTitle: 'No hay comprobantes por verificar',
  emptyDescription:
    'Cuando un cliente envíe por WhatsApp el comprobante de su transferencia, aparece aquí.',
  intro:
    'Revisa cada comprobante en la cuenta del banco antes de confirmarlo: el pedido pasa a cocina al confirmar el pago completo.',
  sent: (time: string) => `Enviado ${time}`,
  delivery: 'Domicilio',
  pickup: 'Recoge',
  scheduled: (when: string) => `Para ${when}`,
  claimed: 'Comprobante por',
  balance: 'Saldo del pedido',
  noName: 'Cliente sin nombre',
  testBadge: 'Prueba',
  view: 'Ver comprobante',
  confirm: 'Confirmar pago',
  reject: 'Rechazar',
  // File viewer
  fileTitle: (order: string) => `Comprobante del pedido ${order}`,
  fileLoading: 'Abriendo el comprobante…',
  fileFailed: 'No se pudo abrir el comprobante.',
  openPdf: 'Abrir PDF',
  pdfHint: 'El comprobante es un PDF: ábrelo para revisarlo.',
  fileAlt: (order: string) => `Comprobante de transferencia del pedido ${order}`,
  // Confirm
  confirmTitle: (order: string) => `Confirmar pago del pedido ${order}`,
  confirmCheck:
    'Confirma solo si ya viste el dinero en la cuenta. Si llegó menos, escribe el monto recibido: el resto queda pendiente.',
  amount: 'Monto recibido (COP)',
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
