import { STOREFRONT_BUSINESS as B } from '../storefront.constants';

/**
 * The brand's wordmark, centered over the hero: "NatiCake" in the pink italic serif.
 * Provisional text version until the logo files arrive. Not sticky: the dock at the bottom
 * carries the navigation.
 */
export function StorefrontHeader() {
  return (
    <header className="pt-safe relative z-20">
      <a
        href="#top"
        className="mx-auto flex w-fit flex-col items-center rounded-2xl px-4 pb-1 pt-10 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 md:pt-10"
      >
        <span className="font-treat text-[2.6rem] md:text-6xl font-bold leading-none text-primary-container [text-shadow:2px_2px_0_var(--color-cream)]">
          {B.logoText}
        </span>
      </a>
    </header>
  );
}
