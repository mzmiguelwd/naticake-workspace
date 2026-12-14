# Storefront

The public home page (`/`): what a customer sees when they open the site from Instagram, TikTok or
a shared link. No sign-in.

- **Data:** one call, `GET /api/storefront` (backend `storefront` module): active products by
  category, active combos and the opening hours with "open now".
- **Business details:** `STOREFRONT_BUSINESS` in `storefront.constants.ts` (slogan, social
  accounts, WhatsApp number, location and Maps link). Edit them there when they change.
- **Order button:** opens WhatsApp with the first message written. In local development it goes
  to Meta's test number, where the order bot answers. In production it goes to the shop's own
  WhatsApp, attended by hand until that number moves to the WhatsApp API
  (`STOREFRONT_WHATSAPP_NUMBERS`).
  Store-only products are listed with "Solo en el local".
- **Design:** the brand palette. A berry hero with the slogan in Shrikhand (`--font-treat`) and
  real product photos served as round cookies on a plate (`HeroShowcase`, the first products with
  a photo; an illustrated cookie when there are none), ending in a scalloped edge like a cake
  plate's paper. Below, photo-led products with the price as a pink sticker and combos as
  tear-off coupons. Deep berry (`--color-berry-ink`) and blush (`--color-blush`) are the only
  additions to the app's tokens.
- **Motion (made for phones):** the hero photos pop in one after another and drift at different
  speeds while scrolling (`useScrollParallax`); sections and products rise in as they scroll
  into view, a row at a time, with the price sticker landing just after its photo
  (`useScrollReveal`, `[data-reveal]` in `index.css`); the order button slides up once the hero
  scrolls away. Nothing moves with reduced motion.
- The staff app lives at `/login` and the routes behind it; the footer links there quietly.
