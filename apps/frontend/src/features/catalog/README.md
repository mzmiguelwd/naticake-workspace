# Catálogo de productos

Categories and products (`/catalog`, `products:manage`).

## Screens

- `CatalogView`: filters, one `CategorySection` per category with its `ProductCard`s.
- Dialogs: `ProductFormDialog` (with `ProductImageField`: upload or URL), `CategoryFormDialog`,
  `ReorderCategoriesDialog`, `DeleteCatalogItemDialog`.

## Data

`GET /api/categories`, `GET /api/products`, writes on `/api/categories` and `/api/products`
(admin only). Images go as a data URL (JPG, PNG, WebP, up to 2 MB) and are stored by the API.

## Rules worth knowing

- A product with sales cannot be deleted: deactivate it instead.
- Product changes sync to the WhatsApp catalog in the background.

## Code

Spanish copy in `catalog.constants.ts` (`CATALOG_VIEW_MESSAGES`); product filtering and the
categories shown while filtering in `catalog.utils.ts`, tested in `__tests__/`. Managing the catalog needs
`products:manage`, the same permission the API checks (Admin always has it).
