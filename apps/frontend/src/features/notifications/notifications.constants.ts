export const PUSH_PATH = '/push';

/** Notifications card in Perfil (Spanish copy). */
export const NOTIFICATIONS_MESSAGES = {
  title: 'Notificaciones en este celular',
  description:
    'Te avisamos cuando un cliente envía un comprobante de transferencia, aunque la app esté cerrada.',
  enable: 'Activar notificaciones',
  disable: 'Desactivar',
  enabled: 'Activas en este celular.',
  working: 'Un momento…',
  needsInstall:
    'En iPhone, primero agrega NatiCake a la pantalla de inicio (Compartir → Agregar a inicio) y abre la app desde ese ícono.',
  unsupported: 'Este navegador no permite notificaciones.',
  denied:
    'Las notificaciones están bloqueadas para NatiCake. Actívalas en los ajustes del celular y vuelve a intentarlo.',
  notConfigured: 'Las notificaciones aún no están configuradas en el servidor.',
  failed: 'No pudimos activar las notificaciones. Inténtalo de nuevo.',
  enabledToast: 'Notificaciones activadas.',
  disabledToast: 'Notificaciones desactivadas en este celular.',
} as const;
