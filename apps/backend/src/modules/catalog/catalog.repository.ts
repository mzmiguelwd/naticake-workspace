import { prisma } from '../../shared/db/prisma.js';
import type { CatalogRepository, ProductRecord } from './catalog.service.js';

type DatabaseProduct = Omit<ProductRecord, 'price'> & {
  price: number | string | { toString(): string };
};

function serializeProduct(product: DatabaseProduct): ProductRecord {
  return {
    id: product.id,
    name: product.name,
    description: product.description ?? null,
    price: Number(product.price),
    imageUrl: product.imageUrl ?? null,
    prepTimeMinutes: product.prepTimeMinutes,
    isActive: product.isActive,
    categoryId: product.categoryId,
    createdAt: product.createdAt,
    updatedAt: product.updatedAt,
  };
}

export const catalogRepository: CatalogRepository = {
  async listCategories() {
    const categories = await prisma.category.findMany({
      orderBy: [{ sortOrder: 'asc' }, { name: 'asc' }],
    });
    return categories.map((category) => ({
      id: category.id,
      name: category.name,
      sortOrder: category.sortOrder,
    }));
  },
  async findCategoryById(id) {
    const category = await prisma.category.findUnique({ where: { id } });
    return category
      ? { id: category.id, name: category.name, sortOrder: category.sortOrder }
      : null;
  },
  async findCategoryByName(name) {
    const category = await prisma.category.findUnique({ where: { name } });
    return category
      ? { id: category.id, name: category.name, sortOrder: category.sortOrder }
      : null;
  },
  async createCategory(input) {
    const created = await prisma.category.create({ data: input });
    return { id: created.id, name: created.name, sortOrder: created.sortOrder };
  },
  async updateCategory(id, input) {
    const updated = await prisma.category.update({
      where: { id },
      data: input,
    });
    return { id: updated.id, name: updated.name, sortOrder: updated.sortOrder };
  },
  async deleteCategory(id) {
    await prisma.category.delete({ where: { id } });
  },
  async countProductsInCategory(categoryId) {
    return prisma.product.count({ where: { categoryId } });
  },
  async listProducts() {
    const products = await prisma.product.findMany({
      include: { category: true },
      orderBy: [{ category: { sortOrder: 'asc' } }, { name: 'asc' }],
    });
    return products.map((product) => ({
      ...serializeProduct(product),
      category: { id: product.categoryId, name: product.category.name },
    }));
  },
  async findProductById(id) {
    const product = await prisma.product.findUnique({ where: { id }, include: { category: true } });
    if (!product) return null;
    return {
      ...serializeProduct(product),
      category: product.category,
    };
  },
  async createProduct(input) {
    const created = await prisma.product.create({
      data: {
        name: input.name,
        description: input.description ?? null,
        price: input.price,
        imageUrl: input.imageUrl ?? null,
        categoryId: input.categoryId,
        prepTimeMinutes: input.prepTimeMinutes,
        isActive: input.isActive ?? true,
      },
    });
    return serializeProduct(created);
  },
  async updateProduct(id, input) {
    const updated = await prisma.product.update({
      where: { id },
      data: input,
    });
    return serializeProduct(updated);
  },
  async deleteProduct(id) {
    await prisma.product.delete({ where: { id } });
  },
  async countOrderItemsForProduct(productId) {
    return prisma.orderItem.count({ where: { productId } });
  },
  async listActiveMenu() {
    const products = await prisma.product.findMany({
      where: { isActive: true },
      include: { category: true },
      orderBy: [{ category: { sortOrder: 'asc' } }, { name: 'asc' }],
    });
    return products.map((product) => ({
      ...serializeProduct(product),
      category: {
        id: product.category.id,
        name: product.category.name,
        sortOrder: product.category.sortOrder,
      },
    }));
  },
};
