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
} as const;
