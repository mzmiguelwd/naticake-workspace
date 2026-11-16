import { afterEach, describe, expect, it, vi } from 'vitest';

// Mock dependencies before importing the service
vi.mock('../catalog.repository.js', () => ({
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
}));

vi.mock('../catalog.storage.js', () => ({
  imageStorage: {
    save: vi.fn().mockResolvedValue('http://mocked-url/image.jpg'),
    remove: vi.fn().mockResolvedValue(undefined),
  },
}));

import * as repository from '../catalog.repository.js';
import * as service from '../catalog.service.js';

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  vi.clearAllMocks();
});

const mockProduct = {
  id: 'p1',
  name: 'Torta de zanahoria',
  description: null,
  price: 65000,
  imageUrl: null,
  categoryId: 1,
  prepTimeMinutes: 40,
  isActive: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const mockCategory = {
  id: 1,
  name: 'Tortas',
  sortOrder: 1,
};

describe('catalog service logic', () => {
  it('creates a product with the selected category and defaults', async () => {
    vi.mocked(repository.createProduct).mockResolvedValue({
      status: 'saved',
      product: mockProduct,
    } as never);

    const result = await service.createProduct({
      name: 'Torta de zanahoria',
      price: 65000,
      categoryId: 1,
      prepTimeMinutes: 40,
      isActive: true,
      image: null,
    });

    expect(result).toMatchObject({
      name: 'Torta de zanahoria',
      price: 65000,
      categoryId: 1,
      prepTimeMinutes: 40,
      isActive: true,
    });
    expect(repository.createProduct).toHaveBeenCalledWith(
      expect.objectContaining({ imageUrl: null, categoryId: 1, isActive: true }),
    );
  });

  it('rejects product creation when the category does not exist', async () => {
    vi.mocked(repository.createProduct).mockResolvedValue({
      status: 'category_not_found',
    } as never);

    await expect(
      service.createProduct({
        name: 'Torta',
        price: 100,
        categoryId: 99,
        prepTimeMinutes: 10,
        isActive: true,
        image: null,
      }),
    ).rejects.toMatchObject({ status: 404 });
  });

  it('updates product fields without forwarding database fields', async () => {
    vi.mocked(repository.updateProduct).mockResolvedValue({
      status: 'saved',
      product: mockProduct,
      previousImageUrl: null,
    } as never);

    await service.updateProduct('p1', { price: 70000, image: undefined });

    expect(repository.updateProduct).toHaveBeenCalledWith('p1', { price: 70000 });
  });

  it('updates a category name and sort order', async () => {
    vi.mocked(repository.updateCategory).mockResolvedValue({
      status: 'saved',
      category: mockCategory,
    } as never);

    await service.updateCategory(1, { name: 'Postres', sortOrder: 2 });

    expect(repository.updateCategory).toHaveBeenCalledWith(1, { name: 'Postres', sortOrder: 2 });
  });

  it('rejects duplicate category names', async () => {
    vi.mocked(repository.createCategory).mockResolvedValue({ status: 'name_taken' } as never);

    await expect(service.createCategory({ name: 'Bebidas', sortOrder: 1 })).rejects.toMatchObject({
      status: 409,
      code: 'CATEGORY_NAME_TAKEN',
    });
  });

  it('blocks deleting a category while products still exist', async () => {
    vi.mocked(repository.deleteCategory).mockResolvedValue({ status: 'has_products' } as never);

    await expect(service.deleteCategory(1)).rejects.toMatchObject({
      status: 409,
      code: 'CATEGORY_HAS_PRODUCTS',
    });
  });

  it('blocks deleting a product with existing order items', async () => {
    vi.mocked(repository.deleteProduct).mockResolvedValue({ status: 'has_order_items' } as never);

    await expect(service.deleteProduct('p1')).rejects.toMatchObject({
      status: 409,
      code: 'PRODUCT_HAS_ORDER_ITEMS',
    });
  });
});
