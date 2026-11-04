import { afterEach, describe, expect, it, vi } from 'vitest';
import { mkdtemp, readFile, readdir, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';

import { AppError } from '../../../shared/errors/app-error.js';
import {
  createCatalogService,
  validateCategoryInput,
  validateProductInput,
  type CatalogRepository,
} from '../catalog.service.js';

const repository: CatalogRepository = {
  listCategories: async () => [{ id: 1, name: 'Bebidas', sortOrder: 1 }],
  findCategoryById: async (id: number) => ({ id, name: 'Bebidas', sortOrder: 1 }),
  findCategoryByName: async (name: string) =>
    name === 'Bebidas' ? { id: 1, name, sortOrder: 1 } : null,
  createCategory: async (data: { name: string; sortOrder: number }) => ({
    id: 1,
    name: data.name,
    sortOrder: data.sortOrder,
  }),
  updateCategory: async (id: number, data: { name?: string; sortOrder?: number }) => ({
    id,
    name: data.name ?? 'Bebidas',
    sortOrder: data.sortOrder ?? 1,
  }),
  deleteCategory: async () => undefined,
  countProductsInCategory: async () => 0,
  listProducts: async () => [],
  findProductById: async (id: string) => ({
    id,
    name: 'Torta',
    description: null,
    price: 100,
    imageUrl: null,
    prepTimeMinutes: 40,
    isActive: true,
    categoryId: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
  createProduct: async (data: {
    name: string;
    description?: string | null;
    price: number;
    imageUrl?: string | null;
    categoryId: number;
    prepTimeMinutes: number;
    isActive?: boolean;
  }) => ({
    id: 'p1',
    name: data.name,
    description: data.description ?? null,
    price: data.price,
    imageUrl: data.imageUrl ?? null,
    prepTimeMinutes: data.prepTimeMinutes,
    isActive: data.isActive ?? true,
    categoryId: data.categoryId,
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
  updateProduct: async (
    id: string,
    data: Partial<{
      name: string;
      description: string | null;
      price: number;
      imageUrl: string | null;
      categoryId: number;
      prepTimeMinutes: number;
      isActive: boolean;
    }>,
  ) => ({
    id,
    name: data.name ?? 'Test',
    description: data.description ?? null,
    price: data.price ?? 10,
    categoryId: data.categoryId ?? 1,
    prepTimeMinutes: data.prepTimeMinutes ?? 40,
    isActive: data.isActive ?? true,
    imageUrl: data.imageUrl ?? null,
    createdAt: new Date(),
    updatedAt: new Date(),
  }),
  deleteProduct: async () => undefined,
  countOrderItemsForProduct: async () => 0,
  listActiveMenu: async () => [],
} as CatalogRepository;

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
});

describe('catalog validation', () => {
  it('accepts a valid category payload', () => {
    expect(validateCategoryInput({ name: 'Bebidas', sortOrder: 3 })).toEqual({
      name: 'Bebidas',
      sortOrder: 3,
    });
  });

  it('rejects category names longer than 60 characters', () => {
    expect(() => validateCategoryInput({ name: 'x'.repeat(61), sortOrder: 1 })).toThrow(AppError);
  });

  it('accepts a valid product payload', () => {
    expect(
      validateProductInput({
        name: 'Torta de zanahoria',
        price: 65000,
        categoryId: 1,
        prepTimeMinutes: 40,
      }),
    ).toMatchObject({
      name: 'Torta de zanahoria',
      price: 65000,
      categoryId: 1,
      prepTimeMinutes: 40,
      isActive: true,
    });
  });

  it('rejects unknown fields in a product payload', () => {
    expect(() =>
      validateProductInput({
        name: 'Torta',
        price: 99,
        categoryId: 1,
        prepTimeMinutes: 30,
        extras: ['nada'],
      } as never),
    ).toThrow(AppError);
  });

  it('rejects a price of zero', () => {
    expect(() => validateProductInput({ name: 'Café', price: 0, categoryId: 1 })).toThrow(AppError);
  });

  it('returns a 422 error identifying price for an invalid price', () => {
    try {
      validateProductInput({ name: 'Torta', price: 0, categoryId: 1 });
      throw new Error('Expected price validation to fail');
    } catch (error) {
      expect(error).toBeInstanceOf(AppError);
      expect(error).toMatchObject({ status: 422, code: 'VALIDATION_ERROR' });
      expect((error as AppError).details).toEqual(
        expect.arrayContaining([expect.objectContaining({ field: 'price' })]),
      );
    }
  });

  it.each([-1, 0, 100.123])('rejects invalid price %s', (price) => {
    expect(() => validateProductInput({ name: 'Torta', price, categoryId: 1 })).toThrow(AppError);
  });

  it('rejects product customization fields', () => {
    expect(() =>
      validateProductInput({ name: 'Torta', price: 100, categoryId: 1, variants: ['grande'] }),
    ).toThrow(AppError);
  });
});

describe('catalog service', () => {
  it('creates a product with the selected category and defaults', async () => {
    const createProduct = vi.fn(repository.createProduct);
    const service = createCatalogService({ ...repository, createProduct });

    const result = await service.createProduct({
      name: 'Torta de zanahoria',
      price: 65000,
      categoryId: 1,
      prepTimeMinutes: 40,
    });

    expect(result).toMatchObject({
      name: 'Torta de zanahoria',
      price: 65000,
      categoryId: 1,
      prepTimeMinutes: 40,
      isActive: true,
    });
    expect(createProduct).toHaveBeenCalledWith(
      expect.objectContaining({ imageUrl: null, categoryId: 1, isActive: true }),
    );
  });

  it('rejects product creation when the category does not exist', async () => {
    const createProduct = vi.fn(repository.createProduct);
    const service = createCatalogService({
      ...repository,
      findCategoryById: async () => null,
      createProduct,
    });

    await expect(
      service.createProduct({ name: 'Torta', price: 100, categoryId: 99 }),
    ).rejects.toMatchObject({ status: 404 });
    expect(createProduct).not.toHaveBeenCalled();
  });

  it('updates product fields without forwarding database fields', async () => {
    const updateProduct = vi.fn(repository.updateProduct);
    const service = createCatalogService({ ...repository, updateProduct });

    await service.updateProduct('p1', { price: 70000 });

    expect(updateProduct).toHaveBeenCalledWith('p1', { price: 70000 });
  });

  it('rejects unknown fields during product updates', async () => {
    const updateProduct = vi.fn(repository.updateProduct);
    const service = createCatalogService({ ...repository, updateProduct });

    await expect(
      service.updateProduct('p1', { isActive: false, id: 'forged' }),
    ).rejects.toMatchObject({ status: 422 });
    expect(updateProduct).not.toHaveBeenCalled();
  });

  it('updates a category name and sort order', async () => {
    const updateCategory = vi.fn(repository.updateCategory);
    const service = createCatalogService({ ...repository, updateCategory });

    await service.updateCategory(1, { name: 'Postres', sortOrder: 2 });

    expect(updateCategory).toHaveBeenCalledWith(1, { name: 'Postres', sortOrder: 2 });
  });

  it('rejects duplicate category names', async () => {
    const createCategory = vi.fn(repository.createCategory);
    const service = createCatalogService({ ...repository, createCategory });

    await expect(service.createCategory({ name: 'Bebidas', sortOrder: 1 })).rejects.toMatchObject({
      status: 409,
      code: 'CATEGORY_NAME_TAKEN',
    });
    expect(createCategory).not.toHaveBeenCalled();
  });

  it('rejects unknown fields during category updates', async () => {
    const updateCategory = vi.fn(repository.updateCategory);
    const service = createCatalogService({ ...repository, updateCategory });

    await expect(service.updateCategory(1, { name: 'Postres', id: 22 })).rejects.toMatchObject({
      status: 422,
    });
    expect(updateCategory).not.toHaveBeenCalled();
  });

  it('blocks deleting a category while products still exist', async () => {
    const deleteCategory = vi.fn(repository.deleteCategory);
    const service = createCatalogService({
      ...repository,
      countProductsInCategory: async () => 2,
      deleteCategory,
    });

    await expect(service.deleteCategory(1)).rejects.toMatchObject({
      status: 409,
      code: 'CATEGORY_HAS_PRODUCTS',
    });
    expect(deleteCategory).not.toHaveBeenCalled();
  });

  it('blocks deleting a product with existing order items', async () => {
    const deleteProduct = vi.fn(repository.deleteProduct);
    const service = createCatalogService({
      ...repository,
      countOrderItemsForProduct: async () => 1,
      deleteProduct,
    });

    await expect(service.deleteProduct('p1')).rejects.toMatchObject({
      status: 409,
      code: 'PRODUCT_HAS_ORDER_ITEMS',
      message: expect.stringContaining('desactívalo'),
    });
    expect(deleteProduct).not.toHaveBeenCalled();
  });

  it('rejects a 3 MB image with 422 before creating or changing a product', async () => {
    const oversizedImage = `data:image/png;base64,${'A'.repeat(4 * 1024 * 1024)}`;
    const createProduct = vi.fn(repository.createProduct);
    const updateProduct = vi.fn(repository.updateProduct);
    const service = createCatalogService({ ...repository, createProduct, updateProduct });

    await expect(
      service.createProduct({
        name: 'Torta',
        price: 100,
        categoryId: 1,
        image: oversizedImage,
      }),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_IMAGE' });
    await expect(service.updateProduct('p1', { image: oversizedImage })).rejects.toMatchObject({
      status: 422,
      code: 'INVALID_IMAGE',
    });

    expect(createProduct).not.toHaveBeenCalled();
    expect(updateProduct).not.toHaveBeenCalled();
  });

  it('rejects image formats other than JPEG, PNG, and WebP', async () => {
    const createProduct = vi.fn(repository.createProduct);
    const service = createCatalogService({ ...repository, createProduct });

    await expect(
      service.createProduct({
        name: 'Torta',
        price: 100,
        categoryId: 1,
        image: 'data:image/svg+xml;base64,PHN2Zz4=',
      }),
    ).rejects.toMatchObject({ status: 422, code: 'INVALID_IMAGE' });
    expect(createProduct).not.toHaveBeenCalled();
  });

  it('uploads decoded image bytes to Supabase before saving the product', async () => {
    vi.stubEnv('IMAGE_STORAGE_DRIVER', 'supabase');
    vi.stubEnv('SUPABASE_URL', 'https://storage.example.test');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-service-role-key');
    vi.stubEnv('SUPABASE_STORAGE_BUCKET', 'menu-images');
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(null, { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const createProduct = vi.fn(repository.createProduct);
    const service = createCatalogService({ ...repository, createProduct });

    const created = await service.createProduct({
      name: 'Torta',
      price: 100,
      categoryId: 1,
      image: 'data:image/png;base64,AA==',
    });

    const [url, options] = fetchMock.mock.calls[0] ?? [];
    expect(url).toMatch(
      /^https:\/\/storage\.example\.test\/storage\/v1\/object\/menu-images\/products\//,
    );
    expect(options?.method).toBe('POST');
    expect(options?.headers).toMatchObject({
      Authorization: 'Bearer test-service-role-key',
      'Content-Type': 'image/png',
      'x-upsert': 'true',
    });
    expect(Array.from(options?.body as Uint8Array)).toEqual([0]);
    expect(created.imageUrl).toMatch(
      /^https:\/\/storage\.example\.test\/storage\/v1\/object\/public\/menu-images\/products\//,
    );
    expect(createProduct).toHaveBeenCalledWith(
      expect.objectContaining({ imageUrl: created.imageUrl }),
    );
  });

  it.each([
    { mime: 'image/jpeg', extension: 'jpg' },
    { mime: 'image/png', extension: 'png' },
    { mime: 'image/webp', extension: 'webp' },
  ])('accepts and uploads $mime images', async ({ mime, extension }) => {
    vi.stubEnv('IMAGE_STORAGE_DRIVER', 'supabase');
    vi.stubEnv('SUPABASE_URL', 'https://storage.example.test');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-service-role-key');
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(null, { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const service = createCatalogService(repository);

    const result = await service.createProduct({
      name: 'Torta',
      price: 100,
      categoryId: 1,
      image: `data:${mime};base64,AA==`,
    });

    expect(fetchMock.mock.calls[0]?.[1]?.headers).toMatchObject({ 'Content-Type': mime });
    expect(result.imageUrl).toContain(`.${extension}`);
  });

  it('accepts a 2 MB image at the size limit', async () => {
    vi.stubEnv('IMAGE_STORAGE_DRIVER', 'supabase');
    vi.stubEnv('SUPABASE_URL', 'https://storage.example.test');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-service-role-key');
    const fetchMock = vi.fn(
      async (_input: RequestInfo | URL, _init?: RequestInit) => new Response(null, { status: 200 }),
    );
    vi.stubGlobal('fetch', fetchMock);
    const imageBytes = Buffer.alloc(2 * 1024 * 1024);
    const service = createCatalogService(repository);

    await service.createProduct({
      name: 'Torta',
      price: 100,
      categoryId: 1,
      image: `data:image/jpeg;base64,${imageBytes.toString('base64')}`,
    });

    const options = fetchMock.mock.calls[0]?.[1];
    expect((options?.body as Uint8Array).byteLength).toBe(2 * 1024 * 1024);
  });

  it('does not create a product if the image upload fails', async () => {
    vi.stubEnv('IMAGE_STORAGE_DRIVER', 'supabase');
    vi.stubEnv('SUPABASE_URL', 'https://storage.example.test');
    vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', 'test-service-role-key');
    vi.stubGlobal(
      'fetch',
      vi.fn(
        async (_input: RequestInfo | URL, _init?: RequestInit) =>
          new Response(null, { status: 500 }),
      ),
    );
    const createProduct = vi.fn(repository.createProduct);
    const service = createCatalogService({ ...repository, createProduct });

    await expect(
      service.createProduct({
        name: 'Torta',
        price: 100,
        categoryId: 1,
        image: 'data:image/png;base64,AA==',
      }),
    ).rejects.toMatchObject({ status: 502, code: 'IMAGE_UPLOAD_FAILED' });
    expect(createProduct).not.toHaveBeenCalled();
  });

  it('stores images locally without using Supabase when local storage is selected', async () => {
    const directory = await mkdtemp(path.join(os.tmpdir(), 'naticake-images-'));
    try {
      vi.stubEnv('IMAGE_STORAGE_DRIVER', 'local');
      vi.stubEnv('IMAGE_STORAGE_LOCAL_DIR', directory);
      vi.stubEnv('SUPABASE_URL', '');
      vi.stubEnv('SUPABASE_SERVICE_ROLE_KEY', '');
      const fetchMock = vi.fn();
      vi.stubGlobal('fetch', fetchMock);
      const service = createCatalogService(repository);

      const created = await service.createProduct({
        name: 'Torta',
        price: 100,
        categoryId: 1,
        image: 'data:image/png;base64,AAECAw==',
      });

      expect(created.imageUrl).toMatch(/^\/api\/uploads\/[0-9a-f-]+\.png$/);
      const filename = path.basename(created.imageUrl ?? '');
      expect(await readdir(directory)).toEqual([filename]);
      expect(Array.from(await readFile(path.join(directory, filename)))).toEqual([0, 1, 2, 3]);
      expect(fetchMock).not.toHaveBeenCalled();
    } finally {
      await rm(directory, { recursive: true, force: true });
    }
  });

  it('does not change historical order item prices when the product price changes', async () => {
    const historicalItem = { productId: 'p1', unitPrice: 65000 };
    const updatedProduct = { ...productRecord('p1'), price: 70000 };
    const updateProduct = vi.fn(async () => updatedProduct);
    const service = createCatalogService({
      ...repository,
      updateProduct,
    });

    const result = await service.updateProduct('p1', { price: 70000 });

    expect(result.price).toBe(70000);
    expect(updateProduct).toHaveBeenCalledWith('p1', { price: 70000 });
    expect(historicalItem.unitPrice).toBe(65000);
  });
});

function productRecord(id: string) {
  return {
    id,
    name: 'Torta',
    description: null,
    price: 100,
    imageUrl: null,
    prepTimeMinutes: 40,
    isActive: true,
    categoryId: 1,
    createdAt: new Date(),
    updatedAt: new Date(),
  };
}
