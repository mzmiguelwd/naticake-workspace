import { useCallback, useRef } from 'react';

import { useRequest } from '../../hooks/useRequest';
import { CombosStrip } from './components/CombosStrip';
import { FortuneCookie } from './components/FortuneCookie';
import { HowToOrder } from './components/HowToOrder';
import { OrderOnWhatsAppLink } from './components/OrderOnWhatsAppLink';
import { StorefrontFooter } from './components/StorefrontFooter';
import { StorefrontHeader } from './components/StorefrontHeader';
import { StorefrontHero } from './components/StorefrontHero';
import { StorefrontVitrine } from './components/StorefrontVitrine';
import { VisitSection } from './components/VisitSection';
import { storefrontApi } from './storefront.api';
import { STOREFRONT_MESSAGES as M } from './storefront.constants';
import { useScrolledPast, useScrollReveal } from './storefront.hooks';
import { pickFeatured } from './storefront.utils';

const SKELETON_CARDS = 2;
const FEATURED_COUNT = 3;

function MenuSkeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-16 bg-cream px-5 py-12 sm:px-8" aria-hidden="true">
      <div className="mx-auto h-12 w-56 animate-pulse rounded-full bg-blush" />
      {Array.from({ length: SKELETON_CARDS }, (_, index) => (
        <div
          key={index}
          className="mx-auto aspect-[4/4.4] w-[min(80vw,22rem)] animate-pulse rounded-[2.5rem] bg-blush"
        />
      ))}
    </div>
  );
}

/**
 * Public home page: the menu with prices, combos, where to find the shop and how to order.
 * Pastel and playful, like the kiosk: a striped awning, a gingham tablecloth, a vitrine of
 * paper tags and a fortune cookie.
 */
export function StorefrontView() {
  const load = useCallback(() => storefrontApi.get(), []);
  const { data, isLoading, error, retry } = useRequest(load, [load], M.loadFailed);

  const pageRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  useScrollReveal(pageRef, !!data);
  const showOrderBar = useScrolledPast(heroRef);

  const hasProducts = !!data && data.categories.some((category) => category.products.length > 0);
  const allProducts = data ? data.categories.flatMap((category) => category.products) : [];

  return (
    <div ref={pageRef} className="min-h-dvh bg-cream font-body text-berry-ink">
      <StorefrontHeader />
      <StorefrontHero
        hours={data?.hours ?? null}
        featured={data ? pickFeatured(data.categories, FEATURED_COUNT) : []}
        heroRef={heroRef}
      />

      <main aria-busy={isLoading}>
        <HowToOrder />

        {isLoading && !data && <MenuSkeleton />}

        {error && !data && (
          <div className="mx-auto max-w-md px-5 py-16 text-center">
            <p className="text-on-surface-variant">{error.message}</p>
            <button
              type="button"
              onClick={retry}
              className="mt-5 inline-flex h-12 items-center rounded-full bg-primary px-6 font-bold text-on-primary focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              {M.retry}
            </button>
          </div>
        )}

        {data && !hasProducts && (
          <p className="mx-auto max-w-md px-5 py-16 text-center text-lg text-on-surface-variant">
            {M.emptyMenu}
          </p>
        )}

        {data && hasProducts && <StorefrontVitrine categories={data.categories} />}
        {data && <FortuneCookie products={allProducts} />}
        {data && <CombosStrip combos={data.combos} />}
        {data && <VisitSection hours={data.hours} />}
      </main>

      <StorefrontFooter />

      {/* On phones the order button rises in once the hero (and its own button) scrolls away. */}
      <div
        className={`pb-safe fixed inset-x-0 bottom-0 z-30 px-4 pt-6 transition-all duration-500 ease-out motion-reduce:transition-none md:hidden ${
          showOrderBar
            ? 'translate-y-0 opacity-100'
            : 'pointer-events-none translate-y-full opacity-0'
        }`}
        inert={!showOrderBar}
      >
        <OrderOnWhatsAppLink className="mb-3 w-full" />
      </div>
    </div>
  );
}
