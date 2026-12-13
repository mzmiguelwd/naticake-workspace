import { afterEach, describe, expect, it, vi } from 'vitest';

vi.mock('../catalog.repository.js', () => ({
  findMenu: vi.fn(),
  createProduct: vi.fn(),
  updateProduct: vi.fn(),
  deleteProduct: vi.fn(),
  createCategory: vi.fn(),
  updateCategory: vi.fn(),
  deleteCategory: vi.fn(),
}));

import * as repository from '../catalog.repository.js';
import * as catalogService from '../catalog.service.js';
import type { ImageStorage } from '../catalog.storage.js';
import type { CategoryDto, ProductDto } from '../catalog.types.js';

const imageStorage = {
  save: vi.fn().mockResolvedValue('/api/uploads/new-image.jpg'),
  remove: vi.fn().mockResolvedValue(undefined),
} satisfies ImageStorage;

const service = { ...catalogService, ...catalogService.createProductService(imageStorage) };

afterEach(() => {
  vi.clearAllMocks();
});

const mockCategory: CategoryDto = {
  id: 1,
  name: 'Tortas',
  sortOrder: 1,
};

const mockProduct: ProductDto = {
  id: 'p1',
  name: 'Torta de zanahoria',
  description: null,
  price: 65000,
  imageUrl: null,
  categoryId: 1,
  category: mockCategory,
  prepTimeMinutes: 40,
  isActive: true,
  availableOnWhatsApp: true,
  createdAt: new Date(),
  updatedAt: new Date(),
};

const sampleUpload = {
  type: 'upload' as const,
  mimeType: 'image/jpeg' as const,
  data: Buffer.from('fake-jpeg'),
};

describe('catalog service logic', () => {
  it('sells every active product at the POS and only the WhatsApp ones through the bot', async () => {
    vi.mocked(repository.findMenu).mockResolvedValue([mockProduct]);

    await service.getMenu();
    await service.getWhatsAppMenu();

    expect(repository.findMenu).toHaveBeenNthCalledWith(1);
    expect(repository.findMenu).toHaveBeenNthCalledWith(2, { whatsAppOnly: true });
  });

  it('creates a product with the selected category and defaults', async () => {
    vi.mocked(repository.createProduct).mockResolvedValue({
      status: 'created',
      product: mockProduct,
    });

    const result = await service.createProduct({
      name: 'Torta de zanahoria',
      price: 65000,
      categoryId: 1,
      prepTimeMinutes: 40,
      isActive: true,
      availableOnWhatsApp: true,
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

  it('rejects product creation when the category does not exist and cleans up uploaded image', async () => {
    vi.mocked(repository.createProduct).mockResolvedValue({
      status: 'category_not_found',
    });

    await expect(
      service.createProduct({
        name: 'Torta',
        price: 100,
        categoryId: 99,
        prepTimeMinutes: 10,
        isActive: true,
        availableOnWhatsApp: true,
        image: sampleUpload,
      }),
    ).rejects.toMatchObject({ status: 404, code: 'CATEGORY_NOT_FOUND' });

    expect(imageStorage.save).toHaveBeenCalledWith(sampleUpload);
    expect(imageStorage.remove).toHaveBeenCalledWith('/api/uploads/new-image.jpg');
  });

  it('updates product fields without touching the image when image is undefined', async () => {
    vi.mocked(repository.updateProduct).mockResolvedValue({
      status: 'updated',
      product: mockProduct,
      previousImageUrl: '/api/uploads/old-image.jpg',
    });

    await service.updateProduct('p1', { price: 70000, image: undefined });

    expect(repository.updateProduct).toHaveBeenCalledWith('p1', { price: 70000 });
    expect(imageStorage.save).not.toHaveBeenCalled();
    expect(imageStorage.remove).not.toHaveBeenCalled();
  });

  it('removes the previous image when a product image is replaced', async () => {
    vi.mocked(repository.updateProduct).mockResolvedValue({
      status: 'updated',
      product: { ...mockProduct, imageUrl: '/api/uploads/new-image.jpg' },
      previousImageUrl: '/api/uploads/old-image.jpg',
    });

    await service.updateProduct('p1', { image: sampleUpload });

    expect(imageStorage.save).toHaveBeenCalledWith(sampleUpload);
    expect(imageStorage.remove).toHaveBeenCalledWith('/api/uploads/old-image.jpg');
  });

  it('updates a category name and sort order', async () => {
    vi.mocked(repository.updateCategory).mockResolvedValue({
      status: 'saved',
      category: mockCategory,
    });

    await service.updateCategory(1, { name: 'Postres', sortOrder: 2 });

    expect(repository.updateCategory).toHaveBeenCalledWith(1, { name: 'Postres', sortOrder: 2 });
  });

  it('rejects duplicate category names', async () => {
    vi.mocked(repository.createCategory).mockResolvedValue({ status: 'name_taken' });

    await expect(service.createCategory({ name: 'Bebidas', sortOrder: 1 })).rejects.toMatchObject({
      status: 409,
      code: 'CATEGORY_NAME_TAKEN',
    });
  });

  it('blocks deleting a category while products still exist', async () => {
    vi.mocked(repository.deleteCategory).mockResolvedValue({ status: 'has_products' });

    await expect(service.deleteCategory(1)).rejects.toMatchObject({
      status: 409,
      code: 'CATEGORY_HAS_PRODUCTS',
    });
  });

  it('blocks deleting a product with existing order items', async () => {
    vi.mocked(repository.deleteProduct).mockResolvedValue({ status: 'has_order_items' });

    await expect(service.deleteProduct('p1')).rejects.toMatchObject({
      status: 409,
      code: 'PRODUCT_HAS_ORDER_ITEMS',
    });
    expect(imageStorage.remove).not.toHaveBeenCalled();
  });

  it('deletes the product image after a successful product deletion', async () => {
    vi.mocked(repository.deleteProduct).mockResolvedValue({
      status: 'deleted',
      imageUrl: '/api/uploads/old-image.jpg',
    });

    await service.deleteProduct('p1');

    expect(imageStorage.remove).toHaveBeenCalledWith('/api/uploads/old-image.jpg');
  });
});
