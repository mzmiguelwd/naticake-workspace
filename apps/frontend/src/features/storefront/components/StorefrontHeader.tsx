import { STOREFRONT_BUSINESS as B, STOREFRONT_LOGO_ID } from '../storefront.constants';

/**
 * The brand's wordmark, centered over the hero: "NatiCake" in the pink italic serif.
 * Provisional text version until the logo files arrive. The fixed top bar carries the
 * navigation and takes over the name once this one scrolls away.
 */
export function StorefrontHeader() {
  return (
    <header className="pt-safe relative z-20">
      <a
        id={STOREFRONT_LOGO_ID}
        href="#top"
        className="mx-auto flex w-fit flex-col items-center rounded-2xl px-4 pb-1 pt-14 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 md:pt-16"
      >
        <span className="font-treat text-[2.6rem] md:text-6xl font-bold leading-none text-primary-container [text-shadow:2px_2px_0_var(--color-cream)]">
          {B.logoText}
        </span>
      </a>
    </header>
  );
}
