/** Texts of the guided flow, shown to the customer on WhatsApp (Spanish). */
export const FLOW_MESSAGES = {
  // Main menu
  greeting: (firstName: string | undefined) =>
    `¡Hola${firstName ? `, ${firstName}` : ''}! 👋 Bienvenido a *Naticake* 🍪\n\n`,
  mainMenuQuestion: '¿Qué quieres hacer?',
  privacyNotice: (url: string) =>
    `🔒 Usamos tus datos solo para gestionar tus pedidos. Política de privacidad: ${url}\n\n`,
  menuButtons: {
    order: '🍪 Hacer pedido',
    status: '📦 Mi pedido',
    human: '💬 Hablar con asesor',
  },
  reprompt: 'No te entendí 🙈 Usa las opciones, por favor 👇',

  // Products and cart
  catalogHeader: 'Menú Naticake 🍪',
  catalogBody: 'Toca *Ver artículos*, agrega lo que quieras con + y − y envía tu carrito 🛒',
  catalogTruncated: (shown: number) => `Mostrando los primeros ${shown} productos`,
  catalogEditHint:
    'Agrega o cambia productos en el carrito y vuelve a enviarlo 🛒 (reemplaza al anterior).',
  cartUnavailable: 'Los productos de tu carrito ya no están disponibles 😔',
  cartReceived: (unavailable: number) =>
    unavailable > 0
      ? `Recibí tu carrito 🛒 (quité ${unavailable} producto(s) que ya no están disponibles)`
      : 'Recibí tu carrito 🛒',
  noProducts: 'Hoy no tenemos productos disponibles 😔 Escríbenos más tarde, por favor.',
  chooseCategory: '¿Qué te provoca hoy? Elige una categoría 👇',
  categoriesButton: 'Ver categorías',
  categoriesSection: 'Categorías',
  categoryCount: (count: number) => `${count} productos`,
  chooseProduct: 'Este es nuestro menú 🍪 Elige un producto 👇',
  productsButton: 'Ver productos',
  askQuantity: (name: string, price: string, max: number) =>
    `*${name}* — ${price}\n\n¿Cuántas quieres? Toca una opción o escribe el número (máx. ${max}).`,
  cartTitle: '🛒 *Tu pedido*',
  cartButtons: {
    more: '➕ Agregar más',
    continue: '✅ Continuar',
    clear: '🗑️ Vaciar',
  },
  added: '¡Agregado! ✅',
  cartCleared: 'Vacié tu carrito 🗑️',

  // Delivery and schedule
  askMethod: (deliveryPolicy: string) =>
    `¿Cómo quieres recibir tu pedido?\n\n🛵 *Domicilio:* ${deliveryPolicy}`,
  /** Under every total of a delivery order: the fee is paid to the courier, not to us. */
  deliveryNotIncluded: (deliveryPolicy: string) =>
    `🛵 _Este valor no incluye el domicilio. ${deliveryPolicy}_`,
  methodButtons: {
    delivery: '🏠 Domicilio',
    pickup: '🛍️ Recoger en local',
  },
  askAddress: '📍 Escribe tu *dirección completa* con barrio (y torre/apartamento si aplica).',
  addressIncomplete: 'Esa dirección parece incompleta.',
  addressSaved: (address: string) => `Dirección guardada: _${address}_ ✅`,
  noDays: 'No tenemos horarios disponibles en los próximos días 😔 Escríbenos más tarde.',
  askDay: '📅 ¿Qué día lo quieres?',
  dayButton: 'Elegir día',
  daysSection: 'Días disponibles',
  today: (date: string) => `Hoy · ${date}`,
  tomorrow: (date: string) => `Mañana · ${date}`,
  dayFirstSlot: (time: string) => `Desde las ${time}`,
  dayFull: 'Ese día ya no tiene horarios disponibles.',
  askTime: (date: string) => `🕐 ¿A qué hora? (${date})`,
  timeButton: 'Elegir hora',
  timesSection: 'Horas disponibles',
  chooseAnother: (error: string) => `${error} Elige otra opción, por favor.`,

  // Summary and confirmation
  summaryTitle: '🧾 *Resumen de tu pedido*',
  summaryDelivery: (address: string) => `🏠 *Domicilio:* ${address}`,
  summaryPickup: '🛍️ *Recoges en el local*',
  summaryName: (name: string) => `👤 *A nombre de:* ${name}`,

  // Name for the order (asked once, on a customer's first order)
  askName: '👤 ¿A nombre de quién dejamos el pedido? Escribe tu nombre.',
  askNameOrProfile: (name: string) =>
    `👤 ¿A nombre de quién dejamos el pedido? Toca el botón para usar *${name}* o escribe otro nombre.`,
  useProfileName: (name: string) => `Usar ${name}`,
  nameInvalid: 'Escribe tu nombre con letras, por ejemplo: Laura Gómez.',
  summaryDate: (date: string) => `📅 *Fecha:* ${date}`,
  confirmQuestion: '¿Confirmamos?',
  confirmButtons: {
    yes: '✅ Confirmar',
    edit: '✏️ Cambiar',
    cancel: '❌ Cancelar',
  },
  editOrder: 'Cambiemos lo que necesites ✏️',
  orderCancelled: 'Listo, cancelé el pedido 👌',
  paymentLink: (url: string, expiresAt: string) =>
    `\n\n💳 *Paga aquí:* ${url}\n_El link vence ${expiresAt}._ Cuando se confirme el pago, tu pedido pasa a preparación.`,
  transferPayment: (instructions: string, dueAt: string) =>
    `\n\n💳 *Cómo pagar:*\n${instructions}\n\n📸 Envía aquí la *foto o el PDF del comprobante* antes del ${dueAt}. Cuando lo verifiquemos, tu pedido queda confirmado.`,
  paymentLater: '\n\nEn un momento te enviamos cómo pagar 🙌',
  orderAlreadyCreated: (orderNumber: string) => `Tu pedido *#${orderNumber}* ya está registrado ✅`,
  orderCreated: (orderNumber: string, total: string, payment: string, deliveryNote = '') =>
    `🎉 ¡Pedido *#${orderNumber}* registrado!\nTotal: *${total}*${deliveryNote ? `\n${deliveryNote}` : ''}${payment}`,

  // Order status and handoff
  orderStatus: (order: {
    orderNumber: string;
    status: string;
    payment: string;
    deliveryMethod: string;
    scheduledFor: string;
  }) =>
    `📦 *Pedido #${order.orderNumber}*\nEstado: ${order.status}\nPago: ${order.payment}\nEntrega: ${order.deliveryMethod} · ${order.scheduledFor}`,
  noActiveOrders: 'No encontré pedidos activos para este número 🤔',
  /** Stored as the handoff reason (seen by staff, not by the customer). */
  handoffReason: 'El cliente pidió hablar con una persona',
} as const;

/** "prefix\n\nbody", or just the body. */
export const withPrefix = (prefix: string | undefined, body: string): string =>
  `${prefix ? `${prefix}\n\n` : ''}${body}`;
