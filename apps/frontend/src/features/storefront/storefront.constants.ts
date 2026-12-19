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
  /** The wordmark as the brand writes it (provisional until the logo files arrive). */
  logoText: 'NatiCake',
  slogan: 'Caigamos en la tentación',
  tagline: 'Galletas artesanales en Cali.',
  instagramUrl: 'https://www.instagram.com/naticake___/',
  instagramHandle: '@naticake___',
  tiktokUrl: 'https://www.tiktok.com/@naticake___',
  tiktokHandle: '@naticake___',
  whatsappNumber: import.meta.env.DEV
    ? STOREFRONT_WHATSAPP_NUMBERS.development
    : STOREFRONT_WHATSAPP_NUMBERS.production,
  // No emoji: WhatsApp for Windows turns emoji from a wa.me link into a broken character.
  whatsappGreeting: 'Hola Naticake, quiero hacer un pedido',
  place: 'Centro Comercial Jardín Plaza',
  placeDetail: 'Plazoleta de H&M, frente al local de Vélez',
  city: 'Cali, Valle del Cauca',
  mapsUrl:
    'https://www.google.com/maps/search/?api=1&query=Centro+Comercial+Jard%C3%ADn+Plaza+Cali',
} as const;

/** Sections the header menu jumps to. */
export const STOREFRONT_ANCHORS = {
  howTo: 'como-pedir',
  menu: 'vitrina',
  fortune: 'galleta-de-la-suerte',
  combos: 'combos',
  visit: 'visitanos',
} as const;

/** The hero's order button: the top bar shows its own only while this one is off screen. */
export const HERO_ORDER_ID = 'pedir-por-whatsapp';

/** The big wordmark: the top bar shows a small one once this one scrolls away. */
export const STOREFRONT_LOGO_ID = 'logo';

/**
 * Notes inside the fortune cookie, next to the suggestion. The Admin writes them in Settings;
 * these are used only if the page gets none.
 */
export const DEFAULT_FORTUNE_NOTES = [
  'Hoy la tentación gana.',
  'Un antojo a tiempo alegra el día.',
  'Se vale pedir dos.',
  'Tu yo de mañana te lo agradecerá.',
  'Compartir es opcional.',
] as const;

const WEEKDAY_NAMES = ['Domingo', 'Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'];

/** Page copy (Spanish). */
export const STOREFRONT_MESSAGES = {
  weekdayName: (weekday: number) => WEEKDAY_NAMES[weekday] ?? '',
  orderOnWhatsApp: 'Pide por WhatsApp',
  orderShort: 'Pedir',
  openNav: 'Abrir las secciones de la página',
  closeNav: 'Cerrar las secciones de la página',
  sections: 'Secciones',
  pageNav: 'Secciones',
  navLinks: {
    howTo: 'Cómo pedir',
    menu: 'La vitrina',
    fortune: 'Galleta de la suerte',
    combos: 'Combos',
    visit: 'Visítanos',
  },
  howToTitle: 'Pedir es facilito',
  howToSteps: [
    {
      title: 'Escríbenos',
      body: 'Cuéntanos por WhatsApp qué se te antoja.',
    },
    {
      title: 'Recoge o te lo llevamos',
      body: 'Pasa por el kiosko en Jardín Plaza o pide domicilio.',
    },
    {
      title: 'Paga y disfruta',
      body: 'Paga en efectivo, transferencia, QR o llaves Bre-B, y a disfrutar.',
    },
  ],
  vitrineTitle: 'La vitrina',
  vitrineIntro: 'Elige una etiqueta y mira lo que hay, con sus precios.',
  vitrineTabs: 'Categorías de la vitrina',
  productCount: (count: number) => (count === 1 ? '1 producto' : `${count} productos`),
  fortuneTitle: '¿No sabes qué pedir?',
  fortuneIntro: 'Abre una galleta de la suerte y te decimos cuál probar hoy.',
  fortuneOpen: 'Abrir la galleta',
  fortuneAgain: 'Abrir otra',
  fortunePick: 'Hoy te toca',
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
