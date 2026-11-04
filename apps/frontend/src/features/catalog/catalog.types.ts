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

export type CategoryPayload = { name: string; sortOrder: number };
export type ProductPayload = Record<string, unknown>;
