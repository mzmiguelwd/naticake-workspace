/** Error pages (Spanish copy). */
export const ERROR_PAGE_MESSAGES = {
  goHome: 'Ir a mi inicio',
  notFound: {
    code: '404',
    title: 'Página no encontrada',
    description:
      'Parece que te has perdido. La ruta que estás buscando no existe o no está disponible.',
  },
  forbidden: {
    code: '403',
    title: 'No tienes acceso a esta sección',
    description: 'Tu cuenta no tiene los permisos necesarios para acceder a esta página.',
  },
  unexpected: {
    title: 'Algo salió mal',
    description:
      'La app tuvo un problema al mostrar esta pantalla. Recárgala para seguir: lo que ya guardaste está a salvo.',
    reload: 'Recargar',
  },
} as const;

/** Remembers the last automatic reload, so a broken new version cannot reload in a loop. */
export const CHUNK_RELOAD_STORAGE_KEY = 'naticake:chunk-reload-at';
export const CHUNK_RELOAD_COOLDOWN_MS = 30_000;
