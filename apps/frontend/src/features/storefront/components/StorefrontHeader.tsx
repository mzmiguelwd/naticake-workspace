import { STOREFRONT_BUSINESS as B } from '../storefront.constants';

/**
 * The top of the kiosk: a striped awning with scallops and the shop sign hanging from it on
 * two strings. It swings once when the page opens. Not sticky: the dock at the bottom carries
 * the navigation.
 */
export function StorefrontHeader() {
  return (
    <header className="pt-safe relative z-20 bg-blush">
      <div className="drop-shadow-[0_5px_5px_rgba(74,29,26,0.2)]" aria-hidden="true">
        <div className="awning h-14 sm:h-16" />
      </div>
      <div className="motion-loop absolute left-1/2 top-[calc(env(safe-area-inset-top,0px)+1.25rem)] -translate-x-1/2 origin-top animate-swing">
        {/* The two strings */}
        <span aria-hidden="true" className="absolute left-[22%] top-0 h-7 w-0.5 bg-berry-ink" />
        <span aria-hidden="true" className="absolute right-[22%] top-0 h-7 w-0.5 bg-berry-ink" />
        <a
          href="#top"
          className="relative mt-6 block rounded-2xl bg-white px-6 pb-2 pt-1.5 font-treat text-[2rem] leading-none text-primary shadow-[0_5px_0_0_rgba(74,29,26,0.9)] ring-2 ring-berry-ink focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50"
        >
          {B.name.toLowerCase()}
          {/* Nails holding the strings */}
          <span
            aria-hidden="true"
            className="absolute left-[22%] top-1 h-1.5 w-1.5 -translate-x-1/4 rounded-full bg-berry-ink"
          />
          <span
            aria-hidden="true"
            className="absolute right-[22%] top-1 h-1.5 w-1.5 translate-x-1/4 rounded-full bg-berry-ink"
          />
        </a>
      </div>
    </header>
  );
}
