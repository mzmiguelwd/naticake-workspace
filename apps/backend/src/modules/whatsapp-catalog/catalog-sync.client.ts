const GRAPH_BASE_URL = 'https://graph.facebook.com';
const DEFAULT_TIMEOUT_MS = 15_000;
const PAGE_LIMIT = 250;
const MAX_PAGES = 20;

/** Item fields Meta requires for a commerce catalog product (items_batch, PRODUCT_ITEM). */
export interface CatalogItem {
  id: string;
  title: string;
  description: string;
  availability: 'in stock' | 'out of stock';
  condition: 'new';
  /** "11000.00 COP" */
  price: string;
  link: string;
  image_link?: string;
  brand: string;
  product_type?: string;
}

export type CatalogBatchRequest =
  { method: 'UPDATE'; data: CatalogItem } | { method: 'DELETE'; data: { id: string } };

export interface MetaCatalogClient {
  /** Upserts/deletes items. Meta validates asynchronously and returns batch handles. */
  batch(requests: CatalogBatchRequest[]): Promise<{ handles: string[] }>;
  /** retailer ids currently in the catalog. */
  listRetailerIds(): Promise<string[]>;
}

/**
 * Meta answered with an error. `metaStatus` is Meta's HTTP status: it is deliberately NOT named
 * `status`, which the global error handler would mistake for this API's own response status.
 */
export class MetaCatalogError extends Error {
  constructor(
    readonly metaStatus: number,
    readonly metaMessage: string,
  ) {
    super(`Meta catalog request failed (${metaStatus}): ${metaMessage}`);
    this.name = 'MetaCatalogError';
  }
}

export interface MetaCatalogClientConfig {
  catalogId: string;
  accessToken: string;
  graphApiVersion: string;
  fetchFn?: typeof fetch;
  timeoutMs?: number;
}

/** Meta Catalog Batch API (POST /{catalog_id}/items_batch) and product listing. */
export function createMetaCatalogClient({
  catalogId,
  accessToken,
  graphApiVersion,
  fetchFn = fetch,
  timeoutMs = DEFAULT_TIMEOUT_MS,
}: MetaCatalogClientConfig): MetaCatalogClient {
  const base = `${GRAPH_BASE_URL}/${graphApiVersion}`;

  async function call(url: string, init: RequestInit = {}) {
    const response = await fetchFn(url, {
      ...init,
      headers: { Authorization: `Bearer ${accessToken}`, ...init.headers },
      signal: AbortSignal.timeout(timeoutMs),
    });
    const body = (await response.json().catch(() => null)) as Record<string, unknown> | null;
    if (!response.ok) {
      const error = body?.error as { message?: string; error_user_msg?: string } | undefined;
      throw new MetaCatalogError(
        response.status,
        error?.error_user_msg ?? error?.message ?? `HTTP ${response.status}`,
      );
    }
    return body ?? {};
  }

  return {
    async batch(requests) {
      if (requests.length === 0) return { handles: [] };
      const body = await call(`${base}/${catalogId}/items_batch`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        // allow_upsert: UPDATE creates the item when it does not exist yet.
        body: JSON.stringify({ item_type: 'PRODUCT_ITEM', allow_upsert: true, requests }),
      });
      return { handles: Array.isArray(body.handles) ? body.handles.map(String) : [] };
    },

    async listRetailerIds() {
      const ids: string[] = [];
      let url: string | null =
        `${base}/${catalogId}/products?fields=retailer_id&limit=${PAGE_LIMIT}`;

      for (let page = 0; url && page < MAX_PAGES; page += 1) {
        const body = await call(url);
        const data = Array.isArray(body.data) ? (body.data as { retailer_id?: string }[]) : [];
        ids.push(...data.map((item) => item.retailer_id).filter((id): id is string => Boolean(id)));
        const next = (body.paging as { next?: string } | undefined)?.next;
        url = typeof next === 'string' ? next : null;
      }
      return ids;
    },
  };
}
