# WhatsApp Catalog Module

Keeps the Meta commerce catalog linked to the WhatsApp number in sync with the app catalog, so the bot can offer the **native WhatsApp cart** (multi-product message: browse, + / − quantities, submit the whole cart at once).

## Sync

- Product created or updated in the app → `UPDATE` (upsert) in Meta via `POST /{catalog_id}/items_batch` (`allow_upsert`).
- Product deactivated → stays in the catalog with `availability = out of stock` ("sold out").
- Product deleted → `DELETE`.
- `POST /api/whatsapp-catalog/sync` (`settings:manage`): full sync. Upserts every product and deletes catalog items that no longer exist in the app. Returns `{ upserted, removed, withoutImage }`.

The retailer id of each Meta item **is the app product id**, so orders map straight back to products.

## Invariants

- The app is the source of truth. Sync runs detached after the change is saved: a Meta failure is logged and never fails or slows the request; the full sync repairs any drift.
- Every order received from the catalog is re-validated against the active app menu and priced with app prices (the price WhatsApp sends is ignored).
- Relative image paths (`/uploads/...`) are made absolute with `PUBLIC_API_URL`; images in Supabase Storage are already absolute. Items without an image are reported by the full sync.
- Disabled when `WHATSAPP_CATALOG_ID` is not set: the bot then uses list messages. If sending the catalog fails (e.g. products under review), the bot falls back to the list too.
