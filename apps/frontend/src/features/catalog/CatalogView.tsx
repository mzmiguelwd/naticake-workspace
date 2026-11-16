import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { CheckCircle2, Pencil, PackageSearch, Plus, Search, Trash2, X } from 'lucide-react';

import { useAuthStore } from '../auth/auth.store';
import { formatCatalogPrice } from './catalog.utils';
import { catalogApi } from './catalog.api';
import type { Category, Product } from './catalog.types';
import {
  CATEGORY_NAME_MAX_LENGTH,
  DEFAULT_PREP_TIME_MINUTES,
  PREP_TIME_MAX_MINUTES,
  PREP_TIME_MIN_MINUTES,
  PRODUCT_MIN_PRICE,
  PRODUCT_NAME_MAX_LENGTH,
  PRODUCT_PRICE_PATTERN,
} from './catalog.constants';

type CategoryForm = {
  name: string;
  sortOrder: string;
};

type ProductForm = {
  name: string;
  description: string;
  price: string;
  categoryId: string;
  prepTimeMinutes: string;
  isActive: boolean;
  imageUrl: string;
  imageData: string;
};

const EMPTY_PRODUCT_FORM = (): ProductForm => ({
  name: '',
  description: '',
  price: '',
  categoryId: '',
  prepTimeMinutes: DEFAULT_PREP_TIME_MINUTES,
  isActive: true,
  imageUrl: '',
  imageData: '',
});

const EMPTY_CATEGORY_FORM = (): CategoryForm => ({ name: '', sortOrder: '0' });

export function CatalogView() {
  const isAdmin = useAuthStore((state) => state.user?.role.systemRole === 'ADMIN');
  const [categories, setCategories] = useState<Category[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [searchTerm, setSearchTerm] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [categoryModalOpen, setCategoryModalOpen] = useState(false);
  const [productModalOpen, setProductModalOpen] = useState(false);
  const [editingCategory, setEditingCategory] = useState<Category | null>(null);
  const [editingProduct, setEditingProduct] = useState<Product | null>(null);
  const [categoryForm, setCategoryForm] = useState<CategoryForm>(EMPTY_CATEGORY_FORM());
  const [productForm, setProductForm] = useState<ProductForm>(EMPTY_PRODUCT_FORM());
  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    let active = true;
    void Promise.all([catalogApi.listCategories(), catalogApi.listProducts()])
      .then(([categoryData, productData]) => {
        if (!active) return;
        setCategories(categoryData);
        setProducts(productData);
      })
      .catch((err: unknown) => {
        if (active) {
          setError(err instanceof Error ? err.message : 'No se pudo cargar el catálogo');
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  const filteredProducts = useMemo(() => {
    const query = searchTerm.trim().toLowerCase();
    if (!query) return products;
    return products.filter((product) => product.name.toLowerCase().includes(query));
  }, [products, searchTerm]);

  const openCreateCategory = () => {
    setEditingCategory(null);
    setCategoryForm(EMPTY_CATEGORY_FORM());
    setCategoryModalOpen(true);
  };

  const openEditCategory = (category: Category) => {
    setEditingCategory(category);
    setCategoryForm({ name: category.name, sortOrder: String(category.sortOrder) });
    setCategoryModalOpen(true);
  };

  const openCreateProduct = (categoryId?: number) => {
    setEditingProduct(null);
    setProductForm({
      ...EMPTY_PRODUCT_FORM(),
      categoryId: categoryId
        ? String(categoryId)
        : categories[0]?.id
          ? String(categories[0].id)
          : '',
      prepTimeMinutes: DEFAULT_PREP_TIME_MINUTES,
      isActive: true,
    });
    setProductModalOpen(true);
  };

  const openEditProduct = (product: Product) => {
    setEditingProduct(product);
    setProductForm({
      name: product.name,
      description: product.description ?? '',
      price: product.price.toFixed(2),
      categoryId: String(product.categoryId),
      prepTimeMinutes: String(product.prepTimeMinutes),
      isActive: product.isActive,
      imageUrl: product.imageUrl ?? '',
      imageData: '',
    });
    setProductModalOpen(true);
  };

  const handleCategorySubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const payload = {
        name: categoryForm.name.trim(),
        sortOrder: Number(categoryForm.sortOrder),
      };

      if (!payload.name || payload.name.length > CATEGORY_NAME_MAX_LENGTH) {
        throw new Error('El nombre debe tener entre 1 y 60 caracteres.');
      }

      if (editingCategory) {
        const updated = await catalogApi.updateCategory(editingCategory.id, payload);
        setCategories((current) =>
          current.map((category) => (category.id === updated.id ? updated : category)),
        );
      } else {
        const created = await catalogApi.createCategory(payload);
        setCategories((current) => [...current, created].sort((a, b) => a.sortOrder - b.sortOrder));
      }

      setCategoryModalOpen(false);
      setCategoryForm(EMPTY_CATEGORY_FORM());
      setEditingCategory(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar la categoría');
    } finally {
      setSubmitting(false);
    }
  };

  const handleProductSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setSubmitting(true);
    setError(null);

    try {
      const price = Number(productForm.price);
      const categoryId = Number(productForm.categoryId);
      const prepTimeMinutes = Number(productForm.prepTimeMinutes);

      if (!productForm.name.trim() || productForm.name.trim().length > PRODUCT_NAME_MAX_LENGTH) {
        throw new Error(`El nombre debe tener entre 1 y ${PRODUCT_NAME_MAX_LENGTH} caracteres.`);
      }

      if (!PRODUCT_PRICE_PATTERN.test(productForm.price) || !Number.isFinite(price) || price <= 0) {
        throw new Error(
          `El precio debe ser mayor que ${PRODUCT_MIN_PRICE} y tener máximo 2 decimales.`,
        );
      }

      if (
        !Number.isInteger(prepTimeMinutes) ||
        prepTimeMinutes < PREP_TIME_MIN_MINUTES ||
        prepTimeMinutes > PREP_TIME_MAX_MINUTES
      ) {
        throw new Error(
          `El tiempo de preparación debe estar entre ${PREP_TIME_MIN_MINUTES} y ${PREP_TIME_MAX_MINUTES} minutos.`,
        );
      }

      if (!Number.isInteger(categoryId) || categoryId <= 0) {
        throw new Error('Debes seleccionar una categoría.');
      }

      const payload = {
        name: productForm.name.trim(),
        description: productForm.description.trim() || null,
        price,
        categoryId,
        prepTimeMinutes,
        isActive: productForm.isActive,
        ...(productForm.imageData ? { image: productForm.imageData } : {}),
        ...(productForm.imageUrl && !productForm.imageData
          ? { imageUrl: productForm.imageUrl }
          : {}),
      };

      if (editingProduct) {
        const updated = await catalogApi.updateProduct(editingProduct.id, payload);
        setProducts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      } else {
        const created = await catalogApi.createProduct(payload);
        setProducts((current) => [...current, created]);
      }

      setProductModalOpen(false);
      setProductForm(EMPTY_PRODUCT_FORM());
      setEditingProduct(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo guardar el producto');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteCategory = async (categoryId: number) => {
    if (!window.confirm('¿Seguro que quieres eliminar esta categoría?')) return;

    try {
      await catalogApi.deleteCategory(categoryId);
      setCategories((current) => current.filter((category) => category.id !== categoryId));
      setProducts((current) => current.filter((product) => product.categoryId !== categoryId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar la categoría');
    }
  };

  const handleDeleteProduct = async (productId: string) => {
    if (!window.confirm('¿Seguro que quieres eliminar este producto?')) return;

    try {
      await catalogApi.deleteProduct(productId);
      setProducts((current) => current.filter((product) => product.id !== productId));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo eliminar el producto');
    }
  };

  const handleToggleProduct = async (product: Product) => {
    try {
      const updated = await catalogApi.updateProduct(product.id, {
        isActive: !product.isActive,
      });
      setProducts((current) => current.map((item) => (item.id === updated.id ? updated : item)));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'No se pudo cambiar el estado del producto');
    }
  };

  const onProductImageChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      setError('La imagen debe ser menor o igual a 2 MB.');
      return;
    }

    const isAllowed = ['image/jpeg', 'image/png', 'image/webp'].includes(file.type);
    if (!isAllowed) {
      setError('Solo se aceptan imágenes JPG, PNG o WebP.');
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      const result = typeof reader.result === 'string' ? reader.result : '';
      setProductForm((current) => ({ ...current, imageData: result, imageUrl: '' }));
    };
    reader.readAsDataURL(file);
  };

  if (loading) {
    return (
      <div className="flex min-h-[50vh] items-center justify-center px-4">
        <p className="text-sm font-medium text-on-surface-variant">Cargando catálogo…</p>
      </div>
    );
  }

  return (
    <div className="flex flex-col w-full bg-surface min-h-full">
      <div className="px-4 pt-4 pb-3 flex items-center justify-between gap-3">
        <div>
          <h1 className="font-display text-xl font-bold text-on-surface leading-tight">
            {isAdmin ? 'Gestión de Catálogo' : 'Catálogo'}
          </h1>
          <p className="text-xs text-on-surface-variant font-medium mt-0.5">
            {products.length} producto{products.length === 1 ? '' : 's'} registrados
          </p>
        </div>
        {isAdmin && (
          <button
            onClick={() => openCreateProduct()}
            className="flex items-center gap-1.5 bg-primary text-on-primary px-3.5 py-2.5 rounded-xl font-bold text-sm shadow-sm active:scale-95 transition-transform"
          >
            <Plus className="w-4 h-4" />
            <span>Nuevo</span>
          </button>
        )}
      </div>

      <div className="px-4 pb-4">
        <div className="relative flex items-center bg-surface-variant/20 rounded-xl border border-surface-variant/30">
          <Search className="text-on-surface-variant/70 ml-3.5 w-5 h-5" />
          <input
            className="w-full bg-transparent py-3 pl-2.5 pr-4 text-sm font-medium placeholder:text-on-surface-variant/60 focus:outline-none"
            placeholder="Buscar producto..."
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
            type="text"
          />
        </div>
      </div>

      {error && (
        <div className="mx-4 mb-4 rounded-xl border border-error/40 bg-error/5 p-3 text-sm text-error">
          {error}
        </div>
      )}

      <div className="px-4 flex flex-col gap-4 pb-24">
        {categories.length === 0 && products.length === 0 ? (
          <div className="py-12 flex flex-col items-center justify-center text-center">
            <PackageSearch className="w-12 h-12 text-surface-variant mb-3" />
            <p className="text-on-surface font-bold">No hay productos</p>
            <p className="text-sm text-on-surface-variant mt-1">
              {isAdmin
                ? 'Agrega tu primera categoría y producto al catálogo.'
                : 'El catálogo aún no tiene productos.'}
            </p>
            {isAdmin && (
              <div className="mt-4 flex gap-2">
                <button
                  onClick={openCreateCategory}
                  className="rounded-xl border border-surface-variant px-3 py-2 text-sm font-medium"
                >
                  Nueva categoría
                </button>
                <button
                  onClick={() => openCreateProduct()}
                  className="rounded-xl bg-primary px-3 py-2 text-sm font-bold text-on-primary"
                >
                  Nuevo producto
                </button>
              </div>
            )}
          </div>
        ) : (
          categories.map((category) => {
            const categoryProducts = filteredProducts.filter(
              (product) => product.categoryId === category.id,
            );

            return (
              <section
                key={category.id}
                className="rounded-2xl border border-surface-variant/25 bg-surface-container-lowest p-3"
              >
                <div className="mb-3 flex items-center justify-between gap-3">
                  <div>
                    <p className="text-[10px] font-bold uppercase tracking-[0.18em] text-on-surface-variant">
                      Categoría
                    </p>
                    <h2 className="text-base font-bold text-on-surface">{category.name}</h2>
                  </div>
                  {isAdmin && (
                    <div className="flex items-center gap-2">
                      <button
                        onClick={() => openCreateProduct(category.id)}
                        className="rounded-lg bg-primary/10 px-2.5 py-1.5 text-xs font-bold text-primary"
                      >
                        + Producto
                      </button>
                      <button
                        onClick={() => openEditCategory(category)}
                        className="rounded-lg bg-surface-variant/20 px-2 py-1.5 text-xs font-bold text-on-surface"
                      >
                        Editar
                      </button>
                      <button
                        onClick={() => handleDeleteCategory(category.id)}
                        className="rounded-lg bg-error/10 px-2 py-1.5 text-xs font-bold text-error"
                      >
                        Eliminar
                      </button>
                    </div>
                  )}
                </div>

                {categoryProducts.length === 0 ? (
                  <div className="rounded-xl border border-dashed border-surface-variant/40 p-4 text-sm text-on-surface-variant">
                    No hay productos en esta categoría.
                  </div>
                ) : (
                  <div className="space-y-3">
                    {categoryProducts.map((product) => (
                      <article
                        key={product.id}
                        className="flex gap-3 rounded-2xl bg-surface p-3 shadow-sm border border-surface-variant/20"
                      >
                        <div className="h-20 w-20 overflow-hidden rounded-xl bg-surface-variant/20">
                          {product.imageUrl ? (
                            <img
                              src={product.imageUrl}
                              alt={product.name}
                              className={`h-full w-full object-cover ${!product.isActive ? 'grayscale opacity-60' : ''}`}
                            />
                          ) : (
                            <div className="flex h-full w-full items-center justify-center text-[10px] font-bold uppercase text-on-surface-variant">
                              Sin imagen
                            </div>
                          )}
                        </div>

                        <div className="flex-1 min-w-0">
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <h3
                                className={`truncate text-sm font-bold ${!product.isActive ? 'text-on-surface-variant' : 'text-on-surface'}`}
                              >
                                {product.name}
                              </h3>
                              <p className="mt-1 text-[11px] text-on-surface-variant">
                                {product.description || 'Sin descripción'}
                              </p>
                            </div>
                            {isAdmin && (
                              <button
                                onClick={() => handleDeleteProduct(product.id)}
                                className="rounded-md p-1 text-error hover:bg-error/10"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>

                          <div className="mt-2 flex items-center justify-between gap-2">
                            <div className="flex items-center gap-2">
                              <span className="text-sm font-bold text-primary">
                                ${formatCatalogPrice(Number(product.price))}
                              </span>
                              {product.isActive ? (
                                <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-tertiary">
                                  <CheckCircle2 className="h-3 w-3" /> Activo
                                </span>
                              ) : (
                                <span className="text-[10px] font-semibold uppercase tracking-wide text-on-surface-variant">
                                  Inactivo
                                </span>
                              )}
                            </div>

                            {isAdmin && (
                              <div className="flex gap-2">
                                <button
                                  onClick={() => handleToggleProduct(product)}
                                  className="rounded-lg border border-surface-variant px-2.5 py-1.5 text-[11px] font-bold"
                                >
                                  {product.isActive ? 'Desactivar' : 'Activar'}
                                </button>
                                <button
                                  onClick={() => openEditProduct(product)}
                                  className="rounded-lg bg-secondary-container/50 px-2.5 py-1.5 text-[11px] font-bold text-on-secondary-container"
                                >
                                  <span className="flex items-center gap-1">
                                    <Pencil className="h-3.5 w-3.5" /> Editar
                                  </span>
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      </article>
                    ))}
                  </div>
                )}
              </section>
            );
          })
        )}
      </div>

      {isAdmin && categoryModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="w-full max-w-md rounded-2xl bg-surface p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {editingCategory ? 'Editar categoría' : 'Nueva categoría'}
              </h3>
              <button
                onClick={() => setCategoryModalOpen(false)}
                className="rounded-full p-2 hover:bg-surface-variant/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form onSubmit={handleCategorySubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                  Nombre
                </label>
                <input
                  value={categoryForm.name}
                  onChange={(event) =>
                    setCategoryForm((current) => ({ ...current, name: event.target.value }))
                  }
                  className="w-full rounded-xl border border-surface-variant bg-surface-container-lowest px-3 py-2.5 text-sm outline-none focus:border-primary"
                  placeholder="Ej. Bebidas"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                  Orden
                </label>
                <input
                  type="number"
                  value={categoryForm.sortOrder}
                  onChange={(event) =>
                    setCategoryForm((current) => ({ ...current, sortOrder: event.target.value }))
                  }
                  className="w-full rounded-xl border border-surface-variant bg-surface-container-lowest px-3 py-2.5 text-sm outline-none focus:border-primary"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCategoryModalOpen(false)}
                  className="rounded-xl border border-surface-variant px-3 py-2 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-primary px-3 py-2 text-sm font-bold text-on-primary disabled:opacity-60"
                >
                  {submitting ? 'Guardando…' : editingCategory ? 'Guardar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {isAdmin && productModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 p-4">
          <div className="max-h-[88vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-surface p-4 shadow-2xl">
            <div className="mb-4 flex items-center justify-between">
              <h3 className="text-lg font-bold text-on-surface">
                {editingProduct ? 'Editar producto' : 'Nuevo producto'}
              </h3>
              <button
                onClick={() => setProductModalOpen(false)}
                className="rounded-full p-2 hover:bg-surface-variant/20"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <form noValidate onSubmit={handleProductSubmit} className="space-y-4">
              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                  Nombre
                </label>
                <input
                  value={productForm.name}
                  onChange={(event) =>
                    setProductForm((current) => ({ ...current, name: event.target.value }))
                  }
                  className="w-full rounded-xl border border-surface-variant bg-surface-container-lowest px-3 py-2.5 text-sm outline-none focus:border-primary"
                  placeholder="Ej. Chocolate, Vainilla, Red Velvet"
                />
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                  Descripción
                </label>
                <textarea
                  value={productForm.description}
                  onChange={(event) =>
                    setProductForm((current) => ({ ...current, description: event.target.value }))
                  }
                  className="min-h-[80px] w-full rounded-xl border border-surface-variant bg-surface-container-lowest px-3 py-2.5 text-sm outline-none focus:border-primary"
                  placeholder="Descripción del producto"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                    Precio
                  </label>
                  <input
                    type="number"
                    min={PRODUCT_MIN_PRICE}
                    step="1"
                    value={productForm.price}
                    onChange={(event) =>
                      setProductForm((current) => ({ ...current, price: event.target.value }))
                    }
                    onBlur={() =>
                      setProductForm((current) => {
                        const value = Number(current.price);
                        return current.price && Number.isFinite(value)
                          ? { ...current, price: value.toFixed(2) }
                          : current;
                      })
                    }
                    className="w-full rounded-xl border border-surface-variant bg-surface-container-lowest px-3 py-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>
                <div>
                  <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                    Prep (min)
                  </label>
                  <input
                    type="number"
                    min={PREP_TIME_MIN_MINUTES}
                    max={PREP_TIME_MAX_MINUTES}
                    value={productForm.prepTimeMinutes}
                    onChange={(event) =>
                      setProductForm((current) => ({
                        ...current,
                        prepTimeMinutes: event.target.value,
                      }))
                    }
                    className="w-full rounded-xl border border-surface-variant bg-surface-container-lowest px-3 py-2.5 text-sm outline-none focus:border-primary"
                  />
                </div>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                  Categoría
                </label>
                <select
                  value={productForm.categoryId}
                  onChange={(event) =>
                    setProductForm((current) => ({ ...current, categoryId: event.target.value }))
                  }
                  className="w-full rounded-xl border border-surface-variant bg-surface-container-lowest px-3 py-2.5 text-sm outline-none focus:border-primary"
                >
                  <option value="">Selecciona una categoría</option>
                  {categories.map((category) => (
                    <option key={category.id} value={category.id}>
                      {category.name}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex items-center justify-between rounded-xl border border-surface-variant bg-surface-container-lowest px-3 py-2.5">
                <span className="text-sm font-medium text-on-surface">Producto activo</span>
                <button
                  type="button"
                  onClick={() =>
                    setProductForm((current) => ({ ...current, isActive: !current.isActive }))
                  }
                  className={`relative inline-flex h-7 w-12 items-center rounded-full transition ${productForm.isActive ? 'bg-primary' : 'bg-surface-variant'}`}
                >
                  <span
                    className={`inline-block h-5 w-5 rounded-full bg-white transition ${productForm.isActive ? 'translate-x-6' : 'translate-x-1'}`}
                  />
                </button>
              </div>

              <div>
                <label className="mb-1 block text-xs font-bold uppercase tracking-wide text-on-surface-variant">
                  Imagen
                </label>
                <input
                  type="file"
                  accept="image/jpeg,image/png,image/webp"
                  onChange={onProductImageChange}
                  className="block w-full rounded-xl border border-dashed border-surface-variant bg-surface-container-lowest px-3 py-2.5 text-sm"
                />
                {productForm.imageData && (
                  <img
                    src={productForm.imageData}
                    alt="Vista previa"
                    className="mt-3 h-24 w-full rounded-xl object-cover"
                  />
                )}
                {!productForm.imageData && productForm.imageUrl && (
                  <img
                    src={productForm.imageUrl}
                    alt="Imagen actual"
                    className="mt-3 h-24 w-full rounded-xl object-cover"
                  />
                )}
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setProductModalOpen(false)}
                  className="rounded-xl border border-surface-variant px-3 py-2 text-sm font-medium"
                >
                  Cancelar
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-xl bg-primary px-3 py-2 text-sm font-bold text-on-primary disabled:opacity-60"
                >
                  {submitting ? 'Guardando…' : editingProduct ? 'Guardar' : 'Crear'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
