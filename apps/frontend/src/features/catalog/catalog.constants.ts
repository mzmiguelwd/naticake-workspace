/** Opens Catálogo and lets the user change it (the API checks the same permission). */
export const CATALOG_MANAGE_PERMISSION = 'products:manage';

export const CATEGORY_NAME_MAX_LENGTH = 60;
export const PRODUCT_NAME_MAX_LENGTH = 120;

export const PRODUCT_MIN_PRICE = 0.01;
export const PRODUCT_PRICE_PATTERN = /^\d+(?:\.\d{1,2})?$/;

export const PREP_TIME_MIN_MINUTES = 1;
export const PREP_TIME_MAX_MINUTES = 480;
export const DEFAULT_PREP_TIME_MINUTES = '40';

const BYTES_PER_MB = 1024 * 1024;
/** Mirror of the backend image limit; keep both in sync. */
export const PRODUCT_IMAGE_MAX_MB = 2;
export const PRODUCT_IMAGE_MAX_BYTES = PRODUCT_IMAGE_MAX_MB * BYTES_PER_MB;
export const PRODUCT_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'] as const;

/** Messages shown to the end user (Spanish). */
export const CATALOG_MESSAGES = {
  loadFailed: 'No se pudo cargar el catálogo',
  categorySaveFailed: 'No se pudo guardar la categoría',
  categoryDeleteFailed: 'No se pudo eliminar la categoría',
  productSaveFailed: 'No se pudo guardar el producto',
  productDeleteFailed: 'No se pudo eliminar el producto',
  productToggleFailed: 'No se pudo cambiar el estado del producto',
  categoryNameInvalid: `El nombre debe tener entre 1 y ${CATEGORY_NAME_MAX_LENGTH} caracteres.`,
  productNameInvalid: `El nombre debe tener entre 1 y ${PRODUCT_NAME_MAX_LENGTH} caracteres.`,
  priceInvalid: `El precio debe ser mayor que ${PRODUCT_MIN_PRICE} y tener máximo 2 decimales.`,
  prepTimeInvalid: `El tiempo de preparación debe estar entre ${PREP_TIME_MIN_MINUTES} y ${PREP_TIME_MAX_MINUTES} minutos.`,
  categoryRequired: 'Debes seleccionar una categoría.',
  imageTooLarge: `La imagen debe ser menor o igual a ${PRODUCT_IMAGE_MAX_MB} MB.`,
  imageTypeInvalid: 'Solo se aceptan imágenes JPG, PNG o WebP.',
  confirmDeleteCategory: '¿Seguro que quieres eliminar esta categoría?',
  confirmDeleteProduct: '¿Seguro que quieres eliminar este producto?',
} as const;

export type ProductStatusFilter = 'ALL' | 'ACTIVE' | 'INACTIVE';

export const PRODUCT_STATUS_FILTERS: { value: ProductStatusFilter; label: string }[] = [
  { value: 'ALL', label: 'Todos' },
  { value: 'ACTIVE', label: 'Activos' },
  { value: 'INACTIVE', label: 'Inactivos' },
];

/** Where a product is sold: everywhere (Caja and WhatsApp) or only at the store (Caja). */
export type ProductChannelFilter = 'ALL' | 'WHATSAPP' | 'STORE_ONLY';

/** Options of the channel select; 'ALL' is its placeholder. */
export const PRODUCT_CHANNEL_FILTERS: {
  value: Exclude<ProductChannelFilter, 'ALL'>;
  label: string;
}[] = [
  { value: 'WHATSAPP', label: 'Tienda y WhatsApp' },
  { value: 'STORE_ONLY', label: 'Solo en tienda' },
];

const plural = (count: number, one: string, many: string) => (count === 1 ? one : many);

/** Catálogo screens (Spanish copy). */
export const CATALOG_VIEW_MESSAGES = {
  title: 'Catálogo de productos',
  description: 'Administra las categorías y productos del menú.',
  newCategory: 'Nueva categoría',
  newProduct: 'Nuevo producto',
  loading: 'Cargando catálogo',
  emptyTitle: 'Aún no hay productos registrados',
  emptyAdmin: 'Crea tu primera categoría para empezar a armar el menú.',
  emptyViewer: 'El catálogo aún no tiene productos disponibles.',
  count: (products: number, categories: number) =>
    `${products} ${plural(products, 'producto', 'productos')} en ${categories} ${plural(categories, 'categoría', 'categorías')}`,
  results: (count: number) => `${count} ${plural(count, 'resultado', 'resultados')}`,
  reorder: 'Ordenar categorías',
  noMatchesTitle: 'No se encontraron productos con los filtros aplicados.',
  noMatchesDescription: 'Prueba ajustando la búsqueda, la categoría, el estado o el canal.',
  clearFilters: 'Limpiar filtros',
  filters: {
    searchPlaceholder: 'Buscar por nombre o descripción…',
    searchLabel: 'Buscar productos',
    allCategories: 'Todas las categorías',
    categoryLabel: 'Filtrar por categoría',
    statusLabel: 'Filtrar productos por estado',
    allChannels: 'Todos los canales',
    channelLabel: 'Filtrar por canal de venta',
  },
  section: {
    addProduct: 'Producto',
    edit: 'Editar',
    remove: 'Eliminar',
    empty: 'No hay productos en esta categoría.',
  },
  product: {
    noPhoto: 'Sin foto',
    active: 'Activo',
    inactive: 'Inactivo',
    // Every product is sold at the store (Caja); the channel says whether WhatsApp too.
    whatsApp: 'Tienda y WhatsApp',
    whatsAppHint: 'Se vende en Caja y también se puede pedir por WhatsApp.',
    storeOnly: 'Solo en tienda',
    storeOnlyHint: 'Se vende solo en Caja; por WhatsApp no se puede pedir.',
    noDescription: 'Sin descripción',
    edit: 'Editar',
    deactivate: 'Desactivar',
    activate: 'Activar',
    remove: 'Eliminar',
  },
  form: {
    cancel: 'Cancelar',
    saving: 'Guardando…',
    save: 'Guardar cambios',
    name: 'Nombre',
    newCategoryTitle: 'Nueva categoría',
    editCategoryTitle: 'Editar categoría',
    categoryPlaceholder: 'Ej. Bebidas',
    createCategory: 'Crear categoría',
    newProductTitle: 'Nuevo producto',
    editProductTitle: 'Editar producto',
    productPlaceholder: 'Ej. Galleta Red Velvet',
    description: 'Descripción (opcional)',
    descriptionPlaceholder: 'Ingredientes, presentación o notas del producto',
    price: 'Precio (COP)',
    pricePlaceholder: '8500',
    prepTime: 'Preparación (min)',
    prepTimePlaceholder: 'Ej. 5',
    category: 'Categoría',
    pickCategory: 'Selecciona una categoría',
    active: 'Producto activo',
    activeHint: 'Visible para tomar nuevos pedidos.',
    whatsApp: 'También por WhatsApp',
    whatsAppHint:
      'En Caja siempre se vende. Apágalo si no se puede pedir por WhatsApp: quedará como "Solo en tienda".',
    createProduct: 'Crear producto',
    image: 'Imagen (opcional)',
    imageHint: (maxMb: number) => `Formatos permitidos: JPG, PNG o WebP. Máximo ${maxMb} MB.`,
    imageReadFailed: 'No pudimos leer la imagen seleccionada.',
    imagePreview: 'Vista previa',
    imageCurrent: 'Imagen actual',
  },
  reorderDialog: {
    title: 'Ordenar categorías',
    hint: 'Usa las flechas para definir el orden en que aparecen las categorías en el menú.',
    moveUp: (name: string) => `Subir ${name}`,
    moveDown: (name: string) => `Bajar ${name}`,
    save: 'Guardar orden',
  },
  delete: {
    categoryTitle: 'Eliminar categoría',
    productTitle: 'Eliminar producto',
    blockedTitle: 'No se puede eliminar',
    confirm: 'Eliminar',
    deactivate: 'Desactivar producto',
    understood: 'Entendido',
    categoryBlocked: {
      before: 'La categoría',
      after:
        ' aún tiene productos asociados. Mueve o elimina sus productos primero para poder borrarla.',
    },
    categoryQuestion: {
      before: '¿Eliminar permanentemente la categoría',
      after:
        '? Esta acción solo es posible si no tiene productos asociados y no se puede deshacer.',
    },
    productQuestion: {
      before: '¿Eliminar permanentemente',
      after:
        '? Esta acción solo es posible si el producto no tiene historial de pedidos y no se puede deshacer.',
    },
    productBlockedActive:
      ' ya tiene historial de pedidos y no se puede eliminar. ¿Deseas desactivarlo para ocultarlo del menú?',
    productBlockedInactive:
      ' ya tiene historial de pedidos y debe conservarse en el registro. Ya se encuentra inactivo y oculto del menú.',
  },
  toasts: {
    categoryUpdated: 'Categoría actualizada correctamente.',
    categoryCreated: 'Categoría creada correctamente.',
    categoriesReordered: 'Orden de categorías actualizado.',
    productUpdated: 'Producto actualizado correctamente.',
    productCreated: 'Producto creado correctamente.',
    categoryDeleted: 'Categoría eliminada correctamente.',
    productDeleted: 'Producto eliminado correctamente.',
    productActivated: 'Producto activado correctamente.',
    productDeactivated: 'Producto desactivado correctamente.',
  },
} as const;

/** Stable error codes sent by the backend (apps/backend/src/modules/catalog/catalog.errors.ts). */
export const CATALOG_ERROR_CODES = {
  categoryHasProducts: 'CATEGORY_HAS_PRODUCTS',
  productHasOrderItems: 'PRODUCT_HAS_ORDER_ITEMS',
} as const;
