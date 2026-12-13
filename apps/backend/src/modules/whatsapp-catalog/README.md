# WhatsApp Catalog Module

Keeps the Meta commerce catalog linked to the WhatsApp number in sync with the app catalog, so the bot can offer the **native WhatsApp cart** (multi-product message: browse, + / − quantities, submit the whole cart at once).

## Sync

- Product created or updated in the app → `UPDATE` (upsert) in Meta via `POST /{catalog_id}/items_batch` (`allow_upsert`).
- Product deactivated → stays in the catalog with `availability = out of stock` ("sold out").
- Product sold only at the store (`availableOnWhatsApp = false`) → `DELETE`: it is not part of
  the WhatsApp catalog at all, and comes back with the next save once it is turned on again.
- Product deleted → `DELETE`.
- `POST /api/whatsapp-catalog/sync` (`settings:manage`): full sync. Upserts every product sold on WhatsApp and deletes catalog items that no longer exist in the app or are sold only at the store. Returns `{ upserted, removed, withoutImage }`.

The retailer id of each Meta item **is the app product id**, so orders map straight back to products.

## Structure

- `whatsapp-catalog.module.ts`: Composition root (null when `WHATSAPP_CATALOG_ID` is not set).
- `whatsapp-catalog.client.ts`: Catalog Batch API and product listing, on the shared Graph requester (`shared/meta/graph.client.ts`).
- `whatsapp-catalog.service.ts`: Maps app products to Meta items and runs single or full syncs.
- `whatsapp-catalog.routes.ts` -> `whatsapp-catalog.controller.ts`: the full sync endpoint; Meta rejections become `CATALOG_SYNC_FAILED` (`whatsapp-catalog.errors.ts`).
- `whatsapp-catalog.events.ts`: Subscribes to `productSaved` / `productDeleted` from the catalog module.

## Invariants

- The app is the source of truth. Sync runs detached after the change is saved: a Meta failure is logged and never fails or slows the request; the full sync repairs any drift.
- Every order received from the catalog is re-validated against the active app menu and priced with app prices (the price WhatsApp sends is ignored).
- Relative image paths (`/uploads/...`) are made absolute with `PUBLIC_API_URL`; images in Supabase Storage are already absolute. Items without an image are reported by the full sync.
- Disabled when `WHATSAPP_CATALOG_ID` is not set: the bot then uses list messages. If sending the catalog fails (e.g. products under review), the bot falls back to the list too.
