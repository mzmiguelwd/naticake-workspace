import { EventEmitter } from 'node:events';

import type { ProductDto } from './catalog.types.js';

export const CATALOG_EVENTS = {
  productSaved: 'product.saved',
  productDeleted: 'product.deleted',
} as const;

type CatalogEventMap = {
  /** A product was created or updated (including activation changes). */
  [CATALOG_EVENTS.productSaved]: [ProductDto];
  [CATALOG_EVENTS.productDeleted]: [{ id: string }];
};

/**
 * In-process bus, published after the change is saved. Listeners (the WhatsApp catalog sync)
 * must never fail or slow down the request: they run detached and handle their own errors.
 */
export const catalogEvents = new EventEmitter<CatalogEventMap>();
