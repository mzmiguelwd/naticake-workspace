# Catalog Module

Manages product categories, products, product image storage (`local` or `supabase`), and the active menu used by staff and external channels.

## Endpoints

- `GET /api/menu`: Returns active products ordered by category `sortOrder` and product `name`. Requires `orders:create` or `products:manage` (or `ADMIN`).
- `GET /api/categories` / `GET /api/products`: Read-only catalog listings for authenticated users.
- `POST|PUT|DELETE /api/categories` and `POST|PUT|DELETE /api/products`: Catalog mutations, strictly restricted to the `ADMIN` system role (`requireAdmin`).
- `GET /api/uploads/*`: Serves locally stored product images with immutable caching (`dotfiles: 'deny'`).

## Architecture

- `catalog.schemas.ts`: Validates `Decimal(12, 2)` prices, preparation times, and image inputs (URL or base64 data URL up to 2 MB in JPG/PNG/WebP).
- `catalog.storage.ts`: Abstracts `local` filesystem storage and `supabase` Storage API with request timeouts (`SUPABASE_REQUEST_TIMEOUT_MS`).
- `catalog.service.ts`: Coordinates DB writes with image lifecycle — cleans up newly uploaded files on DB failure and removes replaced/deleted images on a best-effort basis.
- `catalog.routes.ts`: Exports `isProductMutation` so `app.ts` can apply a higher JSON body limit only to product write routes carrying base64 images.

## Invariants

- Categories with associated products cannot be deleted (`CATEGORY_HAS_PRODUCTS`).
- Products with order history cannot be deleted (`PRODUCT_HAS_ORDER_ITEMS`); they must be deactivated (`isActive = false`).
- `getMenu()` is independent of HTTP request context so it can be reused directly by bots and background jobs.
