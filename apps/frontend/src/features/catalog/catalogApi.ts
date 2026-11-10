import { apiFetch as authenticatedApiFetch } from '../../lib/apiFetch';

export type Category = {
  id: number;
  name: string;
  sortOrder: number;
};

export type Product = {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  prepTimeMinutes: number;
  isActive: boolean;
  categoryId: number;
  createdAt?: string;
  updatedAt?: string;
};

export type MenuProduct = Product & {
  category: Category;
};

async function apiFetch<T>(path: string, init: RequestInit = {}): Promise<T> {
  const response = await authenticatedApiFetch(`/api${path}`, {
    ...init,
    headers: {
      'Content-Type': 'application/json',
      ...(init.headers ?? {}),
    },
  });

  if (!response.ok) {
    let payload: unknown;
    try {
      payload = await response.json();
    } catch {
      payload = null;
    }

    const message =
      typeof payload === 'object' &&
      payload !== null &&
      'error' in payload &&
      payload.error &&
      typeof payload.error === 'object' &&
      'message' in payload.error
        ? String((payload.error as { message?: string }).message)
        : `Solicitud fallida (${response.status})`;

    throw new Error(message);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}

export const catalogApi = {
  async listCategories(): Promise<Category[]> {
    return apiFetch<Category[]>('/categories');
  },
  async createCategory(payload: { name: string; sortOrder: number }): Promise<Category> {
    return apiFetch<Category>('/categories', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async updateCategory(
    id: number,
    payload: { name: string; sortOrder: number },
  ): Promise<Category> {
    return apiFetch<Category>(`/categories/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  async deleteCategory(id: number): Promise<void> {
    await apiFetch<void>(`/categories/${id}`, { method: 'DELETE' });
  },
  async listProducts(): Promise<Product[]> {
    return apiFetch<Product[]>('/products');
  },
  async getMenu(): Promise<MenuProduct[]> {
    return apiFetch<MenuProduct[]>('/menu');
  },
  async createProduct(payload: Record<string, unknown>): Promise<Product> {
    return apiFetch<Product>('/products', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  },
  async updateProduct(id: string, payload: Record<string, unknown>): Promise<Product> {
    return apiFetch<Product>(`/products/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  },
  async deleteProduct(id: string): Promise<void> {
    await apiFetch<void>(`/products/${id}`, { method: 'DELETE' });
  },
};
