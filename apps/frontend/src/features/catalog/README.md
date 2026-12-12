# Catálogo de productos

Categories and products (`/catalog`, `products:manage`).

## Screens

- `CatalogView`: filters, one `CategorySection` per category with its `ProductCard`s.
- Dialogs: `ProductFormDialog` (with `ProductImageField`: upload or URL), `CategoryFormDialog`,
  `ReorderCategoriesDialog`, `DeleteCatalogItemDialog`.

## Data

`GET /api/categories`, `GET /api/products`, writes on `/api/categories` and `/api/products`
(all behind `products:manage`). Images go as a data URL (JPG, PNG, WebP, up to 2 MB) and are stored by the API.

## Rules worth knowing

- A product with sales cannot be deleted: deactivate it instead.
- Product changes sync to the WhatsApp catalog in the background.
- Each card shows two independent states: active or not (sold at all) and its channel. Caja
  always sells every active product, so the channel is "Tienda y WhatsApp" or "Solo en tienda".
  The filters cover both (status pills, channel select).
- "También por WhatsApp" off marks the product "Solo en tienda": Caja still sells it, but the
  bot, its AI and the WhatsApp catalog never offer it (the API refuses it in WhatsApp orders).

## Code

Spanish copy in `catalog.constants.ts` (`CATALOG_VIEW_MESSAGES`); form state and payloads in
`catalog.forms.ts`; product filtering and the categories shown while filtering in
`catalog.utils.ts`; both tested in `__tests__/`. Managing the catalog needs
`products:manage`, the same permission the API checks (Admin always has it).
