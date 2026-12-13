import { describe, expect, it, vi } from 'vitest';

import { createLogger } from '../../../shared/logger/create-logger.js';
import {
  type CatalogBatchRequest,
  createMetaCatalogClient,
  type MetaCatalogClient,
  MetaCatalogError,
} from '../whatsapp-catalog.client.js';
import {
  createCatalogSyncService,
  type SyncableProduct,
  toCatalogItem,
} from '../whatsapp-catalog.service.js';

const logger = createLogger({ level: 'silent' });

const product = (overrides: Partial<SyncableProduct> = {}): SyncableProduct => ({
  id: '11111111-1111-4111-8111-111111111111',
  name: 'Kinder',
  description: 'Galleta rellena de Kinder',
  price: 11000,
  imageUrl: '/uploads/kinder.jpg',
  isActive: true,
  availableOnWhatsApp: true,
  category: { name: 'Galletas' },
  ...overrides,
});

const options = {
  publicBaseUrl: 'https://tunnel.test/',
  productLink: 'https://instagram.com/naticake',
};

describe('toCatalogItem', () => {
  it('maps the app product to a Meta item keyed by the product id', () => {
    expect(toCatalogItem(product(), options)).toEqual({
      id: '11111111-1111-4111-8111-111111111111',
      title: 'Kinder',
      description: 'Galleta rellena de Kinder',
      availability: 'in stock',
      condition: 'new',
      price: '11000.00 COP',
      link: 'https://instagram.com/naticake',
      image_link: 'https://tunnel.test/uploads/kinder.jpg',
      brand: 'Naticake',
      product_type: 'Galletas',
    });
  });

  it('marks inactive products as out of stock and keeps absolute image URLs', () => {
    const item = toCatalogItem(
      product({ isActive: false, imageUrl: 'https://cdn.supabase.co/x.jpg', description: null }),
      options,
    );
    expect(item).toMatchObject({
      availability: 'out of stock',
      image_link: 'https://cdn.supabase.co/x.jpg',
      description: 'Kinder',
    });
  });

  it('maps stored /api/uploads paths to the route the backend serves', () => {
    expect(
      toCatalogItem(product({ imageUrl: '/api/uploads/kinder.jpg' }), options).image_link,
    ).toBe('https://tunnel.test/uploads/kinder.jpg');
  });

  it('omits relative images when there is no public base URL', () => {
    expect(
      toCatalogItem(product(), { ...options, publicBaseUrl: null }).image_link,
    ).toBeUndefined();
  });
});

describe('catalog sync service', () => {
  function setup(existing: string[] = []) {
    const client: MetaCatalogClient = {
      batch: vi.fn(async () => ({ handles: ['h1'] })),
      listRetailerIds: vi.fn(async () => existing),
    };
    return { client, service: createCatalogSyncService({ client, logger, ...options }) };
  }

  it('upserts a saved product and deletes a removed one', async () => {
    const { client, service } = setup();
    await service.productSaved(product());
    await service.productDeleted('gone');

    const calls = vi.mocked(client.batch).mock.calls.map((call) => call[0]);
    expect(calls[0]).toEqual([
      { method: 'UPDATE', data: expect.objectContaining({ id: product().id }) },
    ]);
    expect(calls[1]).toEqual([{ method: 'DELETE', data: { id: 'gone' } }]);
  });

  it('full sync upserts every product and removes catalog items that no longer exist', async () => {
    const { client, service } = setup([product().id, 'old-product']);

    const summary = await service.syncAll([
      product(),
      product({ id: 'p2', name: 'Smore', imageUrl: null }),
    ]);

    const requests = vi.mocked(client.batch).mock.calls[0]?.[0] as CatalogBatchRequest[];
    expect(requests.map((request) => `${request.method}:${request.data.id}`)).toEqual([
      `UPDATE:${product().id}`,
      'UPDATE:p2',
      'DELETE:old-product',
    ]);
    expect(summary).toEqual({ upserted: 2, removed: 1, withoutImage: ['Smore'] });
  });

  it('removes a product from the catalog when it becomes sold only at the store', async () => {
    const { client, service } = setup();
    await service.productSaved(product({ availableOnWhatsApp: false }));

    expect(vi.mocked(client.batch).mock.calls[0]?.[0]).toEqual([
      { method: 'DELETE', data: { id: product().id } },
    ]);
  });

  it('full sync leaves store-only products out and deletes them if Meta still has them', async () => {
    const granizado = product({ id: 'granizado', name: 'Granizado', availableOnWhatsApp: false });
    const { client, service } = setup([product().id, granizado.id]);

    const summary = await service.syncAll([product(), granizado]);

    const requests = vi.mocked(client.batch).mock.calls[0]?.[0] as CatalogBatchRequest[];
    expect(requests.map((request) => `${request.method}:${request.data.id}`)).toEqual([
      `UPDATE:${product().id}`,
      'DELETE:granizado',
    ]);
    expect(summary).toEqual({ upserted: 1, removed: 1, withoutImage: [] });
  });
});

describe('Meta catalog client', () => {
  it('sends items_batch with upsert enabled and paginates the product listing', async () => {
    const fetchFn = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ handles: ['abc'] })))
      .mockResolvedValueOnce(
        new Response(
          JSON.stringify({
            data: [{ retailer_id: 'a' }],
            paging: { next: 'https://graph.test/next' },
          }),
        ),
      )
      .mockResolvedValueOnce(new Response(JSON.stringify({ data: [{ retailer_id: 'b' }] })));
    const client = createMetaCatalogClient({
      catalogId: '123',
      accessToken: 'token',
      graphApiVersion: 'v27.0',
      fetchFn,
    });

    await expect(client.batch([{ method: 'DELETE', data: { id: 'a' } }])).resolves.toEqual({
      handles: ['abc'],
    });
    const [url, init] = fetchFn.mock.calls[0] as [string, RequestInit];
    expect(url).toBe('https://graph.facebook.com/v27.0/123/items_batch');
    expect(JSON.parse(String(init.body))).toMatchObject({
      item_type: 'PRODUCT_ITEM',
      allow_upsert: true,
    });

    await expect(client.listRetailerIds()).resolves.toEqual(['a', 'b']);
  });

  it('reports Meta errors', async () => {
    const fetchFn = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: { message: 'No permission' } }), { status: 403 }),
    );
    const client = createMetaCatalogClient({
      catalogId: '123',
      accessToken: 't',
      graphApiVersion: 'v27.0',
      fetchFn,
    });

    const error = await client
      .batch([{ method: 'DELETE', data: { id: 'a' } }])
      .catch((e: unknown) => e);
    expect(error).toBeInstanceOf(MetaCatalogError);
    expect(error).toMatchObject({ metaStatus: 403, metaMessage: 'No permission' });
    // Must not expose `status`: the global error handler would answer with Meta's status code.
    expect(Object.hasOwn(error as object, 'status')).toBe(false);
  });
});
