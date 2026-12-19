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
        className="mx-auto flex w-fit flex-col items-center rounded-2xl px-4 pb-2 pt-7 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 sm:pt-8"
      >
        <span className="font-treat text-[clamp(2.75rem,13vw,4rem)] font-bold leading-none text-primary-container [text-shadow:2px_2px_0_var(--color-cream)]">
          {B.logoText}
        </span>
      </a>
    </header>
  );
}
