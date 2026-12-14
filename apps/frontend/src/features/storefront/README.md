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
- **Design:** the kiosk, drawn in the brand palette: blush, strawberry milk
  (`--color-strawberry`), buttercream (`--color-butter`) and cream (`--color-cream`), raspberry
  for actions and deep berry (`--color-berry-ink`) for text and outlines. Headlines in Shrikhand
  (`--font-treat`). Buttons, photos and tags share one look: a berry outline with a solid offset
  shadow, like a printed bakery label. Product photos are ordinary square photos, so they are
  framed (round, on a lace doily, or as labels), never cut out. Sections meet with scalloped
  paper edges (`ScallopEdge`, `.scallop-edge`). Top to bottom:
  - `StorefrontHeader`: the striped awning (`.awning`) with the shop sign hanging from it on two
    strings; it swings once on load.
  - `StorefrontDock`: floating at the bottom, within reach of the thumb: the sections (they
    unfold upward) and the order button.
  - `StorefrontHero`: a pink gingham tablecloth (`.gingham`); the featured cookies fall onto a
    lace doily (`DoilyFrame`) on a cake stand, then the slogan, open or closed and the order
    button.
  - `HowToOrder` ("Pedir es facilito"): the three real steps to order, joined by a dotted trail.
  - `StorefrontVitrine` ("La vitrina"): categories as paper tags hanging from a string (ARIA
    tabs); the chosen tag swings and its products fill the shelf with their prices.
  - `FortuneCookie` ("¿No sabes qué pedir?"): tapping it cracks it open and a paper slip
    suggests a product sold on WhatsApp, with a little note. The Admin writes the notes in Settings
    (`fortuneNotes` in `GET /api/storefront`); `DEFAULT_FORTUNE_NOTES` covers an empty list.
  - `CombosStrip` (stamp-edged tickets), `VisitSection` and the footer.
- **Motion (made for phones):** one entrance (the cookies falling on the stand), then soft loops
  (stickers bob, the doily turns, the chosen tag swings) defined as `--animate-*` in
  `index.css`; sections rise in as they scroll into view (`useScrollReveal`, `[data-reveal]`);
  the hero drifts with the scroll (`useScrollParallax`); products pop in when a category is
  chosen; the sign swings once. With reduced motion nothing
  loops or falls (`.motion-loop`).
- The staff app lives at `/login` and the routes behind it; the footer links there quietly.
