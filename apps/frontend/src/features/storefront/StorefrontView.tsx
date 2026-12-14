import { useCallback, useRef } from 'react';

import { useRequest } from '../../hooks/useRequest';
import { CategoryNav } from './components/CategoryNav';
import { CombosStrip } from './components/CombosStrip';
import { MenuSections } from './components/MenuSections';
import { OrderOnWhatsAppLink } from './components/OrderOnWhatsAppLink';
import { StorefrontFooter } from './components/StorefrontFooter';
import { StorefrontHero } from './components/StorefrontHero';
import { VisitSection } from './components/VisitSection';
import { storefrontApi } from './storefront.api';
import { STOREFRONT_MESSAGES as M } from './storefront.constants';
import { useScrolledPast, useScrollReveal } from './storefront.hooks';
import { pickFeatured } from './storefront.utils';

const SKELETON_TILES = 8;

function MenuSkeleton() {
  return (
    <div className="mx-auto max-w-6xl px-5 py-12 sm:px-8" aria-hidden="true">
      <div className="mb-8 h-10 w-48 animate-pulse rounded-full bg-blush" />
      <div className="grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 lg:grid-cols-4">
        {Array.from({ length: SKELETON_TILES }, (_, index) => (
          <div key={index}>
            <div className="aspect-square animate-pulse rounded-[2rem] bg-blush" />
            <div className="mt-5 h-4 w-2/3 animate-pulse rounded-full bg-blush" />
          </div>
        ))}
      </div>
    </div>
  );
}

/** Public home page: the menu with prices, combos, where to find the shop and how to order. */
export function StorefrontView() {
  const load = useCallback(() => storefrontApi.get(), []);
  const { data, isLoading, error, retry } = useRequest(load, [load], M.loadFailed);

  const pageRef = useRef<HTMLDivElement>(null);
  const heroRef = useRef<HTMLElement>(null);
  useScrollReveal(pageRef, !!data);
  const showOrderBar = useScrolledPast(heroRef);

  const hasProducts = !!data && data.categories.some((category) => category.products.length > 0);

  return (
    <div ref={pageRef} className="min-h-dvh bg-surface font-body text-on-surface">
      <StorefrontHero
        hours={data?.hours ?? null}
        featured={data ? pickFeatured(data.categories) : []}
        heroRef={heroRef}
      />

      <main id="menu" className="scroll-mt-4" aria-busy={isLoading}>
        {data && <CategoryNav categories={data.categories} />}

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

        {data && hasProducts && <MenuSections categories={data.categories} />}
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
