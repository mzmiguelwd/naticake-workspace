/** Copy of the shared UI components (Spanish). */
export const UI_MESSAGES = {
  processing: 'Procesando…',
  confirm: 'Confirmar',
  cancel: 'Cancelar',
  close: 'Cerrar',
  retry: 'Reintentar',
  search: 'Buscar…',
  clearSearch: 'Limpiar búsqueda',
  fullView: 'Vista completa',
  file: {
    loading: 'Abriendo el archivo…',
    failed: 'No se pudo abrir el archivo.',
    openPdf: 'Abrir PDF',
    pdfHint: 'Es un PDF: ábrelo para revisarlo.',
  },
  closeNotification: 'Cerrar notificación',
  showPassword: 'Ver contraseña',
  hidePassword: 'Ocultar contraseña',
  loading: 'Cargando…',
  loadingContent: 'Cargando contenido',
  pagination: {
    label: 'Paginación',
    pageOf: (page: number, total: number) => `Pág. ${page} de ${total}`,
    previous: 'Página anterior',
    next: 'Página siguiente',
    goTo: 'Ir a la página',
    page: (page: number) => `Página ${page}`,
  },
  error: {
    title: 'No pudimos cargar la información',
    reference: 'Código de referencia:',
  },
  conflict: {
    title: 'Este registro cambió mientras lo editabas',
    description:
      'Actualiza la información antes de continuar para evitar sobrescribir los cambios de otra persona.',
    refresh: 'Actualizar registro',
    retry: 'Intentar de nuevo',
  },
} as const;
