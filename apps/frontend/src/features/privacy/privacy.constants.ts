/** Public route of the privacy policy. The bot links to it (PRIVACY_POLICY_URL in the backend). */
export const PRIVACY_ROUTE = '/privacidad';

/**
 * Who is responsible for the data (Ley 1581 de 2012, art. 17). Replace the placeholders with
 * the client's real details before real customers use the bot; review them whenever they change.
 */
export const PRIVACY_CONTROLLER = {
  // Placeholder values until the client confirms her legal name, NIT and contact details.
  name: 'Naticake',
  idDocument: 'NIT 900.000.000-0',
  city: 'Cali, Valle del Cauca, Colombia',
  email: 'contacto@naticake.test',
  whatsapp: '+57 300 000 0000',
} as const;

/** Date this version took effect (shown on the page). */
export const PRIVACY_EFFECTIVE_DATE = '14 de diciembre de 2026';

export interface PrivacySection {
  title: string;
  paragraphs?: string[];
  items?: string[];
}

const C = PRIVACY_CONTROLLER;

/** Page copy (Spanish). Plain language on purpose: customers read it from WhatsApp. */
export const PRIVACY_MESSAGES = {
  brand: 'Naticake',
  title: 'Política de tratamiento de datos personales',
  effective: `Vigente desde el ${PRIVACY_EFFECTIVE_DATE}.`,
  intro:
    'En Naticake cuidamos tus datos. Aquí te contamos qué datos usamos cuando haces un pedido en la tienda o por WhatsApp, para qué los usamos y cómo puedes ejercer tus derechos, según la Ley 1581 de 2012 y el Decreto 1377 de 2013.',
  sections: [
    {
      title: '1. Quién es responsable de tus datos',
      paragraphs: [
        `${C.name}, identificado(a) con ${C.idDocument}, con domicilio en ${C.city}.`,
        `Contacto: ${C.email} · WhatsApp ${C.whatsapp}.`,
      ],
    },
    {
      title: '2. Qué datos usamos',
      items: [
        'Tu nombre y tu número de celular.',
        'La dirección de entrega, solo si pides domicilio.',
        'Tus pedidos: productos, valores, pagos y fechas.',
        'Los mensajes que nos envías por WhatsApp.',
        'Los comprobantes de pago que compartes. Los revisamos en WhatsApp: la aplicación no guarda una copia.',
      ],
    },
    {
      title: '3. Para qué los usamos',
      items: [
        'Recibir, preparar y entregar tus pedidos.',
        'Confirmar tus pagos.',
        'Avisarte cómo va tu pedido y responder tus preguntas.',
        'Llevar las cuentas del negocio y conocer qué productos se venden más.',
      ],
      paragraphs: [
        'Solo te escribimos sobre tus pedidos o cuando tú nos escribes. No vendemos tus datos ni los usamos para publicidad de otras empresas.',
      ],
    },
    {
      title: '4. Con quién los compartimos',
      paragraphs: [
        'Solo con los proveedores que necesitamos para atenderte, y únicamente para los fines de esta política. Algunos procesan los datos fuera de Colombia:',
      ],
      items: [
        'Meta (WhatsApp), por donde conversamos contigo.',
        'Google (Gemini), que nos ayuda a entender los mensajes que escribes con tus palabras.',
        'Supabase, Render y Vercel, donde funcionan la aplicación y su base de datos.',
        'Wompi, si pagas en línea.',
      ],
    },
    {
      title: '5. Cuánto tiempo los guardamos',
      paragraphs: [
        'Mientras seas cliente y durante el tiempo que exijan las normas contables y tributarias. Cuando no exista un deber legal de conservarlos, puedes pedirnos que los borremos.',
      ],
    },
    {
      title: '6. Tus derechos',
      items: [
        'Conocer, actualizar y corregir tus datos.',
        'Pedir prueba de tu autorización.',
        'Saber cómo hemos usado tus datos.',
        'Revocar tu autorización y pedir que borremos tus datos.',
        'Consultar tus datos gratis.',
        'Presentar quejas ante la Superintendencia de Industria y Comercio (SIC).',
      ],
    },
    {
      title: '7. Cómo ejercerlos',
      paragraphs: [
        `Escríbenos a ${C.email} o por WhatsApp al ${C.whatsapp}. Respondemos las consultas en máximo 10 días hábiles y los reclamos en máximo 15 días hábiles, como indica la ley.`,
      ],
    },
    {
      title: '8. Tu autorización',
      paragraphs: [
        'Al escribirnos por WhatsApp o hacer un pedido nos autorizas a usar tus datos para los fines de esta política. Si cambiamos algo importante, lo publicaremos en esta página.',
      ],
    },
  ] satisfies PrivacySection[],
} as const;
