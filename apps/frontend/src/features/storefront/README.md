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
- **Design:** pastel and playful, in the brand palette: blush, strawberry milk
  (`--color-strawberry`), buttercream (`--color-butter`) and cream (`--color-cream`), with the
  raspberry primary for actions and deep berry (`--color-berry-ink`) for text. Headlines in
  Shrikhand (`--font-treat`). Product photos are ordinary square photos, so they are framed
  (round, on a lace doily, or on tilted cards) rather than cut out. Top to bottom:
  - `StorefrontHeader`: sticky bar with the sections menu, the name and the order bag.
  - `StorefrontHero`: the name repeated like wrapping paper behind the featured cookie on a
    turning doily (`DoilyFrame`), the slogan, open/closed and the order button; it ends in a
    peak with the "n" badge.
  - `MoodBand`: a strawberry band with floating hand-drawn stickers (`Doodles`, our own SVGs).
  - `CategoryShowcase`: one card per category with a blob label (`BlobLabel`), the recommended
    product (the first one with a photo) and "Ver categoría", which opens its products and prices.
  - `CookieBreak` ("Parte tu antojo"): tapping a cookie splits its photo in two along a zigzag
    crack and tells its name, filling and price.
  - `SweetRibbon`, `CombosStrip` (stamp-edged tickets), `VisitSection` and the footer.
- **Motion (made for phones):** soft loops (stickers bob, labels sway, the doily turns, the
  ribbon runs) defined as `--animate-*` in `index.css`; sections rise in as they scroll into view
  (`useScrollReveal`, `[data-reveal]`); the hero drifts with the scroll (`useScrollParallax`);
  products pop in one after another when a category opens; the order button slides up once the
  hero scrolls away. With reduced motion nothing loops (`.motion-loop`) or slides.
- The staff app lives at `/login` and the routes behind it; the footer links there quietly.
