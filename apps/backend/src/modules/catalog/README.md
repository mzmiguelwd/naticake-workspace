# Catalog Module

Manages product categories, products, product image storage (`local` or `supabase`), and the active menu used by staff and external channels.

## Endpoints

- `GET /api/menu`: Returns active products ordered by category `sortOrder` and product `name`. Requires `orders:create` or `products:manage` (or `ADMIN`).
- `GET|POST|PUT|DELETE /api/categories` and `GET|POST|PUT|DELETE /api/products`: the full
  catalog (inactive products included) and its changes, behind `products:manage`. Admin bypasses
  it; no default role has it (Dev's permissions are re-synced on every deploy without it).
- `GET /api/uploads/*`: Serves locally stored images with immutable caching (`dotfiles: 'deny'`), from the directory `server.ts` passes in.

## Architecture

- `catalog.schemas.ts`: Validates `Decimal(12, 2)` prices, preparation times, and image inputs (URL or base64 data URL up to 2 MB in JPG/PNG/WebP).
- `catalog.storage.ts`: `local` filesystem and Supabase Storage drivers, with request timeouts (`SUPABASE_REQUEST_TIMEOUT_MS`). It reads no configuration: `server.ts` builds the storage from the env (`resolveImageStorageConfig`) and injects it through `createApp`, so imports have no side effects and tests run without storage.
- `catalog.images.ts`: Image lifecycle shared with the events module: stores uploads, cleans up newly uploaded files when the DB write fails and removes replaced or deleted images on a best-effort basis.
- `catalog.service.ts`: Plain functions for reads and categories, and `createProductService(storage)` for product writes. `getMenu` is what the POS sells; `getWhatsAppMenu` is what the bot sells (it drops products with `availableOnWhatsApp = false`).
- `catalog.routes.ts`: Exports `isProductMutation` so `app.ts` can apply a higher JSON body limit only to product write routes carrying base64 images.

## Invariants

- Categories with associated products cannot be deleted (`CATEGORY_HAS_PRODUCTS`).
- Products with order history cannot be deleted (`PRODUCT_HAS_ORDER_ITEMS`); they must be deactivated (`isActive = false`).
- `getMenu()` and `getWhatsAppMenu()` are independent of HTTP request context so the bot and background jobs reuse them directly.
- `availableOnWhatsApp = false` ("Solo en tienda"): the POS still sells the product; the bot, its LLM and the Meta catalog never show it, and order creation refuses it for WhatsApp orders.
