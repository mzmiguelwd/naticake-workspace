import { jsonRequest, request } from '../../lib/http';
import type {
  Category,
  CategoryPayload,
  Product,
  ProductPayload,
  MenuProduct,
  UpdateProductPayload,
} from './catalog.types';

const MENU_PATH = '/menu';
const CATEGORIES_PATH = '/categories';
const PRODUCTS_PATH = '/products';

export const catalogApi = {
  listCategories: () => request<Category[]>(CATEGORIES_PATH),

  createCategory: (payload: CategoryPayload) =>
    request<Category>(CATEGORIES_PATH, jsonRequest('POST', payload)),

  updateCategory: (id: number, payload: CategoryPayload) =>
    request<Category>(`${CATEGORIES_PATH}/${id}`, jsonRequest('PUT', payload)),

  deleteCategory: (id: number) => request<void>(`${CATEGORIES_PATH}/${id}`, { method: 'DELETE' }),

  listProducts: () => request<Product[]>(PRODUCTS_PATH),

  createProduct: (payload: ProductPayload) =>
    request<Product>(PRODUCTS_PATH, jsonRequest('POST', payload)),

  updateProduct: (id: string, payload: UpdateProductPayload) =>
    request<Product>(`${PRODUCTS_PATH}/${id}`, jsonRequest('PUT', payload)),

  deleteProduct: (id: string) => request<void>(`${PRODUCTS_PATH}/${id}`, { method: 'DELETE' }),

  getMenu: () => request<MenuProduct[]>(MENU_PATH),
};
