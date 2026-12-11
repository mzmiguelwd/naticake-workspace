export const COMBOS_PERMISSION_MANAGE = 'combos:manage';

/** Same limits as the API (apps/backend/src/modules/combos/combos.constants.ts). */
export const COMBO_LIMITS = {
  nameMin: 2,
  nameMax: 80,
  descriptionMax: 200,
  discountMin: 1,
  discountMax: 1_000_000,
  discountStep: 100,
} as const;

export type ComboStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export const COMBO_STATUS_FILTERS: { value: ComboStatusFilter; label: string; empty: string }[] = [
  { value: 'ALL', label: 'Todos', empty: 'No hay combos registrados.' },
  { value: 'ACTIVE', label: 'Activos', empty: 'No hay combos activos en este momento.' },
  { value: 'INACTIVE', label: 'Inactivos', empty: 'No hay combos inactivos.' },
];

/** Combos (Spanish copy). */
export const COMBOS_MESSAGES = {
  title: 'Combos',
  description: 'Administra los descuentos rápidos disponibles en mostrador y registro en bloque.',
  create: 'Nuevo combo',
  loading: 'Cargando combos',
  loadFailed: 'No se pudieron cargar los combos.',
  emptyTitle: 'Aún no hay combos registrados',
  emptyManage: 'Crea tu primer combo para aplicarlo con un toque desde caja.',
  emptyView: 'Aún no hay combos disponibles.',
  searchPlaceholder: 'Buscar por nombre o descripción…',
  searchLabel: 'Buscar combos',
  statusLabel: 'Filtrar combos por estado',
  count: (total: number, filtered: boolean) =>
    `${total} ${filtered ? 'resultado' : 'combo'}${total === 1 ? '' : 's'}`,
  noMatchesTitle: 'No se encontraron combos con los filtros aplicados.',
  noMatchesDescription: 'Prueba ajustando la búsqueda o cambiando el filtro de estado.',
  clearFilters: 'Limpiar filtros',
  toasts: {
    activated: 'Combo activado correctamente.',
    deactivated: 'Combo desactivado correctamente.',
    toggleFailed: 'No se pudo actualizar el combo.',
    deleted: 'Combo eliminado correctamente.',
    deleteFailed: 'No se pudo eliminar el combo.',
    created: 'Combo creado correctamente.',
    updated: 'Combo actualizado correctamente.',
  },
  delete: {
    title: 'Eliminar combo',
    question: {
      before: '¿Eliminar permanentemente',
      after: '? Los pedidos anteriores conservarán su descuento histórico.',
    },
    confirm: 'Eliminar',
  },
  card: {
    active: 'Activo',
    inactive: 'Inactivo',
    edit: 'Editar',
    deactivate: 'Desactivar',
    activate: 'Activar',
    remove: 'Eliminar',
  },
  form: {
    createTitle: 'Nuevo combo',
    editTitle: 'Editar combo',
    name: 'Nombre del combo',
    namePlaceholder: 'Ej. Combo galleta + granizado',
    discount: 'Descuento (COP)',
    discountPlaceholder: '1000',
    description: 'Descripción (opcional)',
    descriptionPlaceholder: 'Ej. Aplica para cualquier sabor de galleta y bebida',
    active: 'Combo activo',
    activeHint: 'Solo los combos activos aparecen en caja.',
    cancel: 'Cancelar',
    saving: 'Guardando…',
    save: 'Guardar cambios',
    create: 'Crear combo',
    saveFailed: 'No se pudo guardar el combo.',
    nameMin: `El nombre debe tener al menos ${COMBO_LIMITS.nameMin} caracteres.`,
    discountRequired: 'Ingresa un valor de descuento mayor a cero.',
  },
} as const;
