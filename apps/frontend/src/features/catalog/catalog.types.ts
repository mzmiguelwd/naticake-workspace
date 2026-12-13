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
  /** false: sold only at the store; Caja sells it, the WhatsApp bot does not offer it. */
  availableOnWhatsApp: boolean;
  categoryId: number;
  createdAt?: string;
  updatedAt?: string;
};

/** An active product with its category, as returned by GET /menu. */
export type MenuProduct = Product & { category: Category };

export type CategoryPayload = {
  name: string;
  sortOrder: number;
};

export type ProductPayload = {
  name: string;
  description: string | null;
  price: number;
  categoryId: number;
  prepTimeMinutes: number;
  isActive: boolean;
  availableOnWhatsApp: boolean;
  image?: string;
  imageUrl?: string;
};

export type UpdateProductPayload = Partial<ProductPayload>;
