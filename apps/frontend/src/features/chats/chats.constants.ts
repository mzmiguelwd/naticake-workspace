export const CHATS_PATH = '/chats';
export const CHATS_VIEW_PERMISSION = 'chats:view';
export const CHATS_ACT_PERMISSION = 'chats:handoff';

export const INBOX_POLL_MS = 10_000;
export const CONVERSATION_POLL_MS = 4_000;
export const REPLY_MAX_LENGTH = 1000;

/** Messages shown to the end user (Spanish). */
export const CHATS_MESSAGES = {
  title: 'Chats',
  selectConversationTitle: 'Elige una conversación',
  selectConversationHint: 'Abre un chat de la lista para leerlo y responder.',

  description: 'Atiende a los clientes que escriben al WhatsApp de Naticake.',
  howItWorks:
    'Abre una conversación para leerla y responder. Puedes responder hasta 24 h después del último mensaje del cliente; WhatsApp no permite iniciar conversaciones desde aquí.',
  readOnly: 'Tu cargo solo puede leer las conversaciones.',
  waitingFilter: 'Esperan respuesta',
  botFilter: 'Con el asistente',
  filterLabel: 'Filtrar conversaciones',
  emptyWaitingTitle: 'Nadie está esperando',
  emptyWaitingDescription:
    'Cuando un cliente pida hablar con una persona, su conversación aparecerá aquí.',
  emptyBotTitle: 'No hay conversaciones activas',
  emptyBotDescription: 'Aquí verás a los clientes que están hablando con el asistente ahora.',
  loadFailed: 'No pudimos cargar las conversaciones.',
  conversationFailed: 'No pudimos cargar la conversación.',
  unknownCustomer: 'Cliente sin nombre',
  back: 'Volver a las conversaciones',
  waitingSince: 'Esperando desde',
  withBot: 'Con el asistente',
  withStaff: 'Atendida por el equipo',
  take: 'Atender yo',
  taking: 'Tomando…',
  takeHint: 'El asistente seguirá respondiendo hasta que alguien la atienda.',
  release: 'Devolver al asistente',
  releaseShort: 'Devolver',
  releasing: 'Devolviendo…',
  released: 'La conversación volvió al asistente.',
  taken: 'Ahora atiendes esta conversación. El asistente ya no responderá.',
  placeholder: 'Escribe tu respuesta…',
  send: 'Enviar',
  sending: 'Enviando…',
  sendHint: 'El cliente verá tu nombre antes del mensaje.',
  sendTakesHint: 'Al responder, el asistente deja de contestar en esta conversación.',
  windowClosed:
    'Pasaron más de 24 h desde el último mensaje del cliente: WhatsApp no deja escribirle. Llámalo o espera a que vuelva a escribir.',
  actionFailed: 'No pudimos completar la acción.',
  you: 'Tú',
  bot: 'Asistente',
  customer: 'Cliente',
  call: (phone: string) => `Llamar a ${phone}`,
  sentCart: '🛒 Envió su carrito',
  today: 'Hoy',
  yesterday: 'Ayer',
  loadingConversation: 'Cargando conversación',
  catalogSent: (count: number) => `Catálogo · ${count} productos`,
  cartSent: (units: number) => `Envió su carrito · ${units} ${units === 1 ? 'unidad' : 'unidades'}`,
  attachment: (type: string) => (type === 'image' ? '📷 Imagen' : '📎 Archivo adjunto'),
  viewAttachment: (type: string) => (type === 'image' ? 'Ver imagen' : 'Abrir archivo'),
  attachmentTitle: (name: string) => `Archivo de ${name}`,
  attachmentAlt: (name: string) => `Imagen enviada por ${name}`,
  pendingTransfer: 'Pago por verificar',
} as const;

/** URL param with the open conversation (`?id=…`). */
export const CHAT_PANEL_PARAM = 'id';
