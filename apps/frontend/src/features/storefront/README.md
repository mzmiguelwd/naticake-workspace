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
- **Design:** the brand identity: Pantone 211 C pink (`--color-primary-container`) on cream
  (`--color-cream`), with blush, strawberry milk (`--color-strawberry`) and buttercream
  (`--color-butter`), and deep chocolate (`--color-berry-ink`) for text and outlines. Headlines in
  Playfair Display italic (`--font-treat`). Buttons, photos and tags share one look: a chocolate
  outline or white border with a solid offset shadow, like a printed bakery label. Product photos
  are ordinary square photos, so they are framed (a frosting-shaped blob, circles, or labels),
  never cut out. The top stays clean, on plain cream. Sections meet
  with scalloped paper edges (`ScallopEdge`, `.scallop-edge`). Top to bottom:
  - `StorefrontTopBar`: a slim bar fixed at the top. Over the hero it is only the menu button;
    once the wordmark scrolls away it turns cream with a small wordmark (`useIsOnScreen`). Its
    menu fades down with the sections, the order button and the socials.
  - `StorefrontHeader`: the wordmark ("NatiCake"), in text until the logo files arrive.
  - `StorefrontHero`: the featured cookies fall into a photo collage, then open or closed, the
    slogan, the order button and the social accounts.
  - `HowToOrder` ("Pedir es facilito"): the three real steps to order, joined by a dotted trail.
  - `StorefrontVitrine` ("La vitrina"): categories as paper tags hanging from a string (ARIA
    tabs); the chosen tag swings and its products fill the shelf with their prices.
  - `FortuneCookie` ("¿No sabes qué pedir?"): tapping the chocolate chip cookie breaks it in two
    and a card rises suggesting a product sold on WhatsApp, with a little note; the section grows
    smoothly instead of jumping. The Admin writes the notes in Settings
    (`fortuneNotes` in `GET /api/storefront`); `DEFAULT_FORTUNE_NOTES` covers an empty list.
  - `CombosStrip` (stamp-edged tickets), `VisitSection` and the footer.
- **Set in Settings (`page` in `GET /api/storefront`):** the hero's title, tagline and three
  photos, the store address and the Instagram/TikTok accounts. `heroPhotos` fills a photo slot
  left empty with a catalog photo; `pageSocials` hides a blank account. Until the API answers (or
  if it runs an older version) the page shows `DEFAULT_STOREFRONT_PAGE`.
- **Motion (made for phones):** one entrance (the cookies falling into the collage), then soft loops
  (stickers bob, the chosen tag swings) defined as `--animate-*` in
  `index.css`; sections rise in as they scroll into view (`useScrollReveal`, `[data-reveal]`);
  the hero drifts with the scroll (`useScrollParallax`); products pop in when a category is
  chosen. With reduced motion nothing
  loops or falls (`.motion-loop`).
- The staff app lives at `/login` and the routes behind it; the footer links there quietly.
