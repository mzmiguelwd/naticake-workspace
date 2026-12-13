import { describe, expect, it } from 'vitest';

import { buildProductPayload, emptyProductForm, productToForm } from '../catalog.forms';
import type { Product } from '../catalog.types';

const granizado: Product = {
  id: 'p1',
  name: 'Granizado de mora',
  description: null,
  price: 9000,
  imageUrl: null,
  prepTimeMinutes: 5,
  isActive: true,
  availableOnWhatsApp: false,
  categoryId: 1,
};

describe('product WhatsApp availability', () => {
  it('starts new products as available on WhatsApp', () => {
    expect(emptyProductForm([{ id: 1, name: 'Bebidas', sortOrder: 1 }]).availableOnWhatsApp).toBe(
      true,
    );
  });

  it('keeps a store-only product store-only when it is edited and saved', () => {
    const form = productToForm(granizado);

    expect(form.availableOnWhatsApp).toBe(false);
    expect(buildProductPayload(form)).toMatchObject({ availableOnWhatsApp: false, isActive: true });
  });
});
