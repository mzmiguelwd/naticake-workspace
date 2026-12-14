/** Public home page of the web app. */
export const STOREFRONT_ROUTE = '/';

/**
 * WhatsApp numbers in international format without "+" or spaces (wa.me links).
 * Local development talks to Meta's test number, where the bot answers. Production sends
 * customers to the shop's own WhatsApp, attended by hand until it moves to the WhatsApp API.
 */
export const STOREFRONT_WHATSAPP_NUMBERS = {
  development: '15556436797',
  production: '573014223502',
} as const;

/** The business as customers see it. Edit here when it moves or changes its accounts. */
export const STOREFRONT_BUSINESS = {
  name: 'Naticake',
  slogan: 'Caigamos en la tentación',
  tagline: 'Galletas artesanales en Cali.',
  instagramUrl: 'https://www.instagram.com/naticake___/',
  instagramHandle: '@naticake___',
  tiktokUrl: 'https://www.tiktok.com/@naticake___',
  tiktokHandle: '@naticake___',
  whatsappNumber: import.meta.env.DEV
    ? STOREFRONT_WHATSAPP_NUMBERS.development
    : STOREFRONT_WHATSAPP_NUMBERS.production,
  whatsappGreeting: 'Hola Naticake, quiero hacer un pedido 🍪',
  place: 'Centro Comercial Jardín Plaza',
  placeDetail: 'Plazoleta de H&M, frente al local de Vélez',
  city: 'Cali, Valle del Cauca',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Centro+Comercial+Jard%C3%ADn+Plaza+Cali',
} as const;

/** Sections the header menu jumps to. */
export const STOREFRONT_ANCHORS = {
  menu: 'menu',
  cookies: 'antojos',
  combos: 'combos',
  visit: 'visitanos',
} as const;

/** Words that run along the ribbon between sections. */
export const STOREFRONT_RIBBON = [
  'Caigamos en la tentación',
  'Hechas a mano en Cali',
  '@naticake___',
  'Recién salidas del horno',
] as const;

const WEEKDAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/** Page copy (Spanish). */
export const STOREFRONT_MESSAGES = {
  weekdayName: (weekday: number) => WEEKDAY_NAMES[weekday] ?? '',
  orderOnWhatsApp: 'Pide por WhatsApp',
  orderShort: 'Pedir',
  openNav: 'Abrir el menú de la página',
  closeNav: 'Cerrar el menú de la página',
  pageNav: 'Secciones',
  navLinks: {
    menu: 'Nuestro menú',
    cookies: 'Parte tu antojo',
    combos: 'Combos',
    visit: 'Visítanos',
  },
  moodTitle: 'Tu momento dulce empieza aquí',
  moodBody: 'Porque cada día merece algo rico, hecho a mano y con mucho amor.',
  menuTitle: 'Nuestro menú',
  menuIntro: 'Toca una categoría para ver todo lo que hay y sus precios.',
  seeCategory: 'Ver categoría',
  hideCategory: 'Ocultar',
  recommended: 'Recomendado',
  productCount: (count: number) => (count === 1 ? '1 producto' : `${count} productos`),
  breakTitle: 'Parte tu antojo',
  breakHint: 'Toca una galleta para ver qué tiene por dentro.',
  breakOpen: (name: string) => `Partir ${name}`,
  breakClose: (name: string) => `Volver a juntar ${name}`,
  seeMenu: 'Ver el menú',
  storeOnly: 'Solo en el local',
  combosTitle: 'Combos',
  combosIntro: 'Arma tu antojo con estos combos y paga menos.',
  comboSaving: (amount: string) => `Ahorras ${amount}`,
  visitTitle: 'Ven por tu galleta',
  hoursTitle: 'Horario',
  today: 'Hoy',
  closed: 'Cerrado',
  directions: 'Cómo llegar',
  followUs: 'Síguenos',
  instagram: 'Instagram de Naticake',
  tiktok: 'TikTok de Naticake',
  staffAccess: 'Acceso del equipo',
  loadFailed: 'No pudimos cargar el menú. Revisa tu conexión y vuelve a intentarlo.',
  retry: 'Reintentar',
  emptyMenu: 'Estamos horneando el menú. Escríbenos por WhatsApp para saber qué hay hoy.',
  status: {
    openUntil: (time: string) => `Abierto ahora, hasta las ${time}`,
    opensToday: (time: string) => `Abrimos hoy a las ${time}`,
    opensTomorrow: (time: string) => `Cerrado. Abrimos mañana a las ${time}`,
    opensOn: (weekday: string, time: string) =>
      `Cerrado. Abrimos el ${weekday.toLowerCase()} a las ${time}`,
    closedForNow: 'Cerrado por ahora',
  },
} as const;
