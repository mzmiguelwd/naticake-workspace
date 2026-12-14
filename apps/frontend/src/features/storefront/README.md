# Storefront

The public home page (`/`): what a customer sees when they open the site from Instagram, TikTok or
a shared link. No sign-in.

- **Data:** one call, `GET /api/storefront` (backend `storefront` module): active products by
  category, active combos and the opening hours with "open now".
- **Business details:** `STOREFRONT_BUSINESS` in `storefront.constants.ts` (slogan, social
  accounts, WhatsApp number, location and Maps link). Edit them there when they change.
- **Order button:** opens WhatsApp with the first message written; the order bot answers.
  Store-only products are listed with "Solo en el local".
- **Design:** chocolate hero with the slogan in Shrikhand (`--font-treat`), a chocolate drip into
  the cookie-dough body (`--color-dough`), photo-led products with the price as a caramel sticker
  and combos as tear-off coupons. The drip animates once on load, and not with reduced motion.
- The staff app lives at `/login` and the routes behind it; the footer links there quietly.
