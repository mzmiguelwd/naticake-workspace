/** Same limits as the API (apps/backend/src/modules/settings/settings.constants.ts). */
export const SETTINGS_LIMITS = {
  noteMax: 120,
  deliveryPolicyMin: 5,
  deliveryPolicyMax: 300,
  transferInstructionsMin: 10,
  transferInstructionsMax: 500,
  paymentWindowMin: 10,
  paymentWindowMax: 1440,
  upcomingDays: 14,
  fortuneNotesMax: 12,
  fortuneNoteMin: 3,
  fortuneNoteMax: 80,
  heroTitleMin: 3,
  heroTitleMax: 60,
  heroTaglineMin: 3,
  heroTaglineMax: 80,
  storePlaceMin: 3,
  storePlaceMax: 80,
  storePlaceDetailMax: 120,
  storeCityMin: 3,
  storeCityMax: 80,
  socialHandleMax: 30,
} as const;

/** Public page photos: same formats and size as product photos (checked again by the API). */
export const PAGE_PHOTO = {
  types: ['image/jpeg', 'image/png', 'image/webp'],
  maxBytes: 2 * 1024 * 1024,
} as const;

/** Instagram and TikTok usernames: letters, digits, dots and underscores. */
export const SOCIAL_HANDLE_PATTERN = new RegExp(
  `^[A-Za-z0-9._]{1,${SETTINGS_LIMITS.socialHandleMax}}$`,
);

/** Time inputs move in 15-minute steps. */
export const TIME_STEP_SECONDS = 900;

/** Spanish weekday names indexed like Date.getDay() (0 = Sunday). */
export const WEEKDAY_NAMES = [
  'Domingo',
  'Lunes',
  'Martes',
  'Miércoles',
  'Jueves',
  'Viernes',
  'Sábado',
] as const;

/** Display order of the week: Monday first, Sunday last. */
export const WEEK_DISPLAY_ORDER = [1, 2, 3, 4, 5, 6, 0] as const;

/** Configuración del negocio (Spanish copy). */
export const SETTINGS_MESSAGES = {
  title: 'Configuración del negocio',
  description: 'Horario de atención y parámetros del bot de WhatsApp.',
  loading: 'Cargando configuración',
  loadFailed: 'No se pudo cargar la configuración del negocio.',
  closed: 'Cerrado',
  noon: '12:00 m.',
  am: 'a. m.',
  pm: 'p. m.',
  cancel: 'Cancelar',
  saving: 'Guardando…',
  edit: 'Editar',
  remove: 'Eliminar',
  removing: 'Eliminando…',
  toasts: {
    weeklySaved: 'Horario semanal guardado.',
    exceptionSaved: 'Horario especial guardado.',
    exceptionRemoved: 'Horario especial eliminado.',
    settingsSaved: 'Configuración guardada.',
    pageSaved: 'Página pública actualizada.',
  },
  pageGroup: {
    title: 'Página pública',
    description:
      'Lo que ven tus clientes en naticake.app. El menú y los combos salen del catálogo.',
  },
  page: {
    title: 'Portada, dirección y redes',
    description: 'Las fotos y frases de la portada, dónde queda el kiosko y tus cuentas.',
    photos: 'Fotos de la portada',
    photosHint: 'JPG, PNG o WebP de hasta 2 MB. Si dejas una vacía, se usa una foto del catálogo.',
    slots: { main: 'Grande', left: 'Izquierda', right: 'Derecha' },
    catalogPhoto: 'Del catálogo',
    upload: (slot: string) => `Subir foto ${slot.toLowerCase()}`,
    change: (slot: string) => `Cambiar foto ${slot.toLowerCase()}`,
    removePhoto: (slot: string) => `Quitar foto ${slot.toLowerCase()}`,
    photoInvalidType: 'Usa una foto JPG, PNG o WebP.',
    photoTooLarge: 'La foto debe pesar máximo 2 MB.',
    photoReadFailed: 'No pudimos leer la foto. Intenta con otra.',
    heroTitle: 'Título',
    heroTitleRange: `Escribe entre ${SETTINGS_LIMITS.heroTitleMin} y ${SETTINGS_LIMITS.heroTitleMax} caracteres.`,
    heroTagline: 'Frase',
    heroTaglineRange: `Escribe entre ${SETTINGS_LIMITS.heroTaglineMin} y ${SETTINGS_LIMITS.heroTaglineMax} caracteres.`,
    storePlace: 'Lugar',
    storePlaceRange: `Escribe entre ${SETTINGS_LIMITS.storePlaceMin} y ${SETTINGS_LIMITS.storePlaceMax} caracteres.`,
    storePlaceDetail: 'Cómo llegar (opcional)',
    storePlaceDetailHint: 'Ej.: Plazoleta de H&M, frente al local de Vélez.',
    storePlaceDetailMax: `Máximo ${SETTINGS_LIMITS.storePlaceDetailMax} caracteres.`,
    storeCity: 'Ciudad',
    storeCityRange: `Escribe entre ${SETTINGS_LIMITS.storeCityMin} y ${SETTINGS_LIMITS.storeCityMax} caracteres.`,
    instagram: 'Instagram',
    tiktok: 'TikTok',
    socialHint: 'Solo el usuario. Déjalo vacío para ocultarlo.',
    socialInvalid: 'Usa solo letras, números, puntos o guiones bajos.',
    save: 'Guardar página',
    saveFailed: 'No pudimos guardar la página pública.',
  },
  weekly: {
    title: 'Horario semanal',
    description: 'El horario base de cada día. El bot solo agenda pedidos dentro de estas horas.',
    openLabel: (day: string) => `${day}: abierto`,
    opensLabel: (day: string) => `${day}: hora de apertura`,
    closesLabel: (day: string) => `${day}: hora de cierre`,
    to: 'a',
    invalidRange: (days: string) =>
      `La hora de cierre debe ser posterior a la de apertura (${days}).`,
    saveFailed: 'No se pudo guardar el horario.',
    discard: 'Descartar cambios',
    save: 'Guardar horario',
  },
  exceptions: {
    title: 'Horarios especiales',
    description:
      'Cierra un día puntual o abre con horario extendido. Tiene prioridad sobre el horario semanal.',
    empty: 'No hay horarios especiales programados.',
    date: 'Fecha',
    dateHint: 'Toca el campo para elegir el día.',
    replaces: (date: string) => `${date}. Ya tiene un horario especial: se reemplazará.`,
    openTitle: 'Abierto con horario especial',
    closedTitle: 'Cerrado todo el día',
    openHint: 'Define la hora de apertura y cierre de ese día.',
    closedHint: 'El bot no agendará pedidos para esta fecha.',
    openLabel: 'Abierto ese día',
    opens: 'Abre',
    closes: 'Cierra',
    closesBeforeOpens: 'Debe ser posterior a la apertura.',
    note: 'Nota (opcional)',
    noteHint: 'Ej.: Festivo, Feria navideña.',
    save: 'Guardar horario especial',
    add: 'Agregar horario especial',
    saveFailed: 'No se pudo guardar el horario especial.',
    removeFailed: 'No se pudo eliminar el horario especial.',
  },
  upcoming: {
    title: `Próximos ${SETTINGS_LIMITS.upcomingDays} días`,
    description: 'Así quedará el horario combinando el horario semanal y los especiales.',
    today: 'Hoy',
    special: 'Especial',
  },
  fortune: {
    title: 'Galleta de la suerte',
    description:
      'Las frases que salen en la página pública junto al producto que recomienda la galleta.',
    label: 'Frases',
    hint: 'Una frase por línea, hasta 12 frases de 3 a 80 caracteres.',
    invalid: 'Revisa las frases: escribe entre 1 y 12, cada una de 3 a 80 caracteres.',
    count: (count: number) => (count === 1 ? '1 frase' : `${count} frases`),
    save: 'Guardar frases',
    saveFailed: 'No pudimos guardar las frases.',
  },
  bot: {
    title: 'Bot de WhatsApp',
    description: 'Controla si el bot atiende y cómo cobra los pedidos.',
    active: 'Bot activo',
    paused: 'Bot en pausa',
    activeHint: 'Responde mensajes y toma pedidos automáticamente.',
    pausedHint: 'Los mensajes quedan guardados para que el equipo los atienda.',
    ttl: 'Minutos para pagar',
    ttlHint:
      'Si en este tiempo no paga el link o no envía el comprobante de la transferencia, el pedido se cancela.',
    ttlRange: `Debe estar entre ${SETTINGS_LIMITS.paymentWindowMin} y ${SETTINGS_LIMITS.paymentWindowMax} minutos.`,
    policy: 'Mensaje sobre el domicilio',
    policyHint: 'El bot lo incluye al confirmar pedidos con domicilio.',
    policyRange: `Escribe entre ${SETTINGS_LIMITS.deliveryPolicyMin} y ${SETTINGS_LIMITS.deliveryPolicyMax} caracteres.`,
    instructions: 'Instrucciones de transferencia',
    instructionsHint:
      'Cuentas, Nequi, llave Bre-B y titular. El bot las envía al confirmar el pedido y pide el comprobante. Si las dejas vacías, el equipo envía cómo pagar.',
    instructionsPlaceholder:
      'Ej. Nequi 300 000 0000 · Bancolombia ahorros 000-000000-00 · Titular: …',
    instructionsRange: `Escribe entre ${SETTINGS_LIMITS.transferInstructionsMin} y ${SETTINGS_LIMITS.transferInstructionsMax} caracteres, o déjalas vacías.`,
    saveFailed: 'No se pudo guardar la configuración.',
    catalogTitle: 'Catálogo de WhatsApp',
    catalogHint:
      'Los cambios de productos se envían solos. Usa esto para la carga inicial o si algo quedó desactualizado.',
    syncing: 'Sincronizando…',
    sync: 'Sincronizar',
    save: 'Guardar configuración',
    synced: (sent: number, removed: number) =>
      `Catálogo sincronizado: ${sent} producto(s) enviados${removed ? `, ${removed} eliminado(s)` : ''}.`,
    withoutImage: (names: string) => `Sin foto (WhatsApp no los mostrará): ${names}.`,
    syncFailed: 'No se pudo sincronizar el catálogo.',
    syncNotConfigured: 'El catálogo de WhatsApp no está configurado en el servidor.',
  },
} as const;
