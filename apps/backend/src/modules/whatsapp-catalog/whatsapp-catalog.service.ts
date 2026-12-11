import type { Logger } from 'pino';

import { UPLOADS_PUBLIC_PREFIX, UPLOADS_ROUTE } from '../catalog/index.js';
import type {
  CatalogBatchRequest,
  CatalogItem,
  MetaCatalogClient,
} from './whatsapp-catalog.client.js';

/** The product fields the sync needs (a subset of the catalog module's ProductDto). */
export interface SyncableProduct {
  id: string;
  name: string;
  description: string | null;
  price: number;
  imageUrl: string | null;
  isActive: boolean;
  availableOnWhatsApp: boolean;
  category: { name: string };
}

export interface CatalogSyncOptions {
  client: MetaCatalogClient;
  /** Makes relative image paths (/uploads/...) absolute; null skips relative images. */
  publicBaseUrl: string | null;
  productLink: string;
  brand?: string;
  logger: Logger;
}

export interface SyncSummary {
  upserted: number;
  removed: number;
  withoutImage: string[];
}

const BATCH_SIZE = 500;

function absoluteImageUrl(
  imageUrl: string | null,
  publicBaseUrl: string | null,
): string | undefined {
  if (!imageUrl) return undefined;
  if (/^https?:\/\//i.test(imageUrl)) return imageUrl;
  if (!publicBaseUrl) return undefined;
  // Stored paths carry the frontend proxy prefix (/api/uploads/...); the backend itself serves
  // them at /uploads/..., which is what Meta must fetch from the public backend URL.
  const backendPath = imageUrl.startsWith(`${UPLOADS_PUBLIC_PREFIX}/`)
    ? `${UPLOADS_ROUTE}${imageUrl.slice(UPLOADS_PUBLIC_PREFIX.length)}`
    : imageUrl;
  return `${publicBaseUrl.replace(/\/$/, '')}${backendPath.startsWith('/') ? '' : '/'}${backendPath}`;
}

/** Maps an app product to a Meta catalog item. The retailer id IS the app's product id. */
export function toCatalogItem(
  product: SyncableProduct,
  {
    publicBaseUrl,
    productLink,
    brand = 'Naticake',
  }: Pick<CatalogSyncOptions, 'publicBaseUrl' | 'productLink' | 'brand'>,
): CatalogItem {
  const image = absoluteImageUrl(product.imageUrl, publicBaseUrl);
  return {
    id: product.id,
    title: product.name.slice(0, 150),
    description: (product.description?.trim() || product.name).slice(0, 5000),
    // Inactive products stay in the catalog as "sold out" instead of disappearing.
    availability: product.isActive ? 'in stock' : 'out of stock',
    condition: 'new',
    price: `${product.price.toFixed(2)} COP`,
    link: productLink,
    ...(image ? { image_link: image } : {}),
    brand,
    product_type: product.category.name,
  };
}

/** Products sold only at the store are not part of the WhatsApp catalog at all. */
const isOnWhatsApp = (product: SyncableProduct) => product.availableOnWhatsApp;

/**
 * Keeps the Meta catalog in sync with the app catalog. The app stays the source of truth:
 * a failed sync is logged and never blocks the change; "Sincronizar" repairs any drift.
 */
export function createCatalogSyncService(options: CatalogSyncOptions) {
  const { client, logger } = options;
  const upsert = (product: SyncableProduct): CatalogBatchRequest => ({
    method: 'UPDATE',
    data: toCatalogItem(product, options),
  });

  async function inBatches(requests: CatalogBatchRequest[]) {
    for (let index = 0; index < requests.length; index += BATCH_SIZE) {
      const { handles } = await client.batch(requests.slice(index, index + BATCH_SIZE));
      logger.info(
        { count: Math.min(BATCH_SIZE, requests.length - index), handles },
        'Catalog batch sent to Meta',
      );
    }
  }

  return {
    async productSaved(product: SyncableProduct): Promise<void> {
      // Turning WhatsApp off removes the item; Meta ignores deleting one it does not have.
      await client.batch([
        isOnWhatsApp(product) ? upsert(product) : { method: 'DELETE', data: { id: product.id } },
      ]);
    },

    async productDeleted(id: string): Promise<void> {
      await client.batch([{ method: 'DELETE', data: { id } }]);
    },

    /**
     * Full sync: upserts every product sold on WhatsApp and removes the catalog items that no
     * longer exist or are now sold only at the store.
     */
    async syncAll(allProducts: SyncableProduct[]): Promise<SyncSummary> {
      const products = allProducts.filter(isOnWhatsApp);
      const appIds = new Set(products.map((product) => product.id));
      const stale = (await client.listRetailerIds()).filter((id) => !appIds.has(id));

      await inBatches([
        ...products.map(upsert),
        ...stale.map((id): CatalogBatchRequest => ({ method: 'DELETE', data: { id } })),
      ]);

      return {
        upserted: products.length,
        removed: stale.length,
        withoutImage: products
          .filter((product) => !absoluteImageUrl(product.imageUrl, options.publicBaseUrl))
          .map((product) => product.name),
      };
    },
  };
}

export type CatalogSyncService = ReturnType<typeof createCatalogSyncService>;
