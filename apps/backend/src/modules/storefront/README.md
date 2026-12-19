# Storefront Module

The public menu behind the web app's home page (`/`): products with prices and photos, active
combos and the opening hours. It needs no sign-in, so it exposes only what a customer may see.

## Endpoint

- `GET /api/storefront` (public): `{ categories, combos, hours, fortuneNotes, page }`. The fortune
  cookie's notes come from `business_settings.fortuneNotes`, which the Admin edits in Settings.
  - `page`: the hero's title, tagline and photos (`heroImages`, null: the page uses a catalog
    photo), the store address with its Google Maps link, and the Instagram/TikTok accounts
    (null when left blank), all from `business_settings`.
  - `categories`: active products grouped by category, in catalog order. Each product carries
    name, description, price, image and `availableOnWhatsApp` (false: sold only at the store).
  - `combos`: active combos with name, description and discount.
  - `hours`: `isOpenNow`, `today`, the next seven days (`week`, exceptions included) and
    `nextOpening` when the shop is closed. Times are `HH:mm` in America/Bogota.
- Answers with `Cache-Control: public, max-age=60` and has its own rate limiter
  (`STOREFRONT_RATE_LIMIT`, on top of the global one).

## Architecture

- `storefront.routes.ts` → `storefront.controller.ts` → `storefront.service.ts`.
- No repository: the service reads the catalog, combos and settings through their public APIs
  (`getMenu`, `listActiveCombos`, `settingsService.getSchedule`), injected by the module so the
  tests run without a database.

## Invariants

- Never returns internal fields: preparation time, active flags, tags, dates or costs.
- Products the Admin turned off (`isActive = false`) are not listed; store-only products are,
  marked so the page can say they are sold at the store only.
- The data has no test scope: the catalog, combos and hours are shared by real and test orders.
