import { ChevronDown, ChevronRight } from 'lucide-react';
import { type CSSProperties, useState } from 'react';

import { STOREFRONT_ANCHORS as A, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontCategory } from '../storefront.types';
import { categoryAnchor, pickCategoryHighlight } from '../storefront.utils';
import { BlobLabel } from './BlobLabel';
import { CookieArt } from './CookieArt';
import { ProductTile } from './ProductTile';

/** Alternating tilts, so the photos look laid by hand on the table. */
const TILTS = ['-3deg', '2.5deg', '-2deg', '3deg'] as const;

function CategoryBlock({
  category,
  index,
}: Readonly<{ category: StorefrontCategory; index: number }>) {
  const [open, setOpen] = useState(false);
  const highlight = pickCategoryHighlight(category);
  const anchor = categoryAnchor(category.id);
  const panelId = `${anchor}-productos`;
  const tilt = TILTS[index % TILTS.length]!;

  return (
    <section id={anchor} aria-labelledby={`${anchor}-title`} className="scroll-mt-24">
      <div className="grid items-center gap-8 md:grid-cols-2 md:gap-12">
        {/* The photo on its strawberry card, with the blob label stuck on a corner. */}
        <div
          data-reveal
          className={`relative mx-auto w-[min(80vw,22rem)] ${index % 2 ? 'md:order-2' : ''}`}
        >
          <div
            className="absolute inset-0 translate-x-3 translate-y-3 rounded-[2.5rem] bg-strawberry"
            style={{ rotate: tilt }}
          />
          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls={panelId}
            aria-label={`${open ? M.hideCategory : M.seeCategory}: ${category.name}`}
            className="group relative block aspect-[4/4.4] w-full overflow-hidden rounded-[2.5rem] bg-blush shadow-[0_24px_40px_-24px_rgba(74,29,26,0.55)] transition-transform duration-500 ease-[cubic-bezier(0.34,1.56,0.64,1)] hover:rotate-0 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
            style={{ rotate: tilt }}
          >
            {highlight?.imageUrl ? (
              <img
                src={highlight.imageUrl}
                alt=""
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover transition-transform duration-700 group-hover:scale-105"
              />
            ) : (
              <CookieArt className="h-full w-full p-10" />
            )}
          </button>
          <h2
            id={`${anchor}-title`}
            className="motion-loop absolute -left-4 -top-6 animate-sway font-treat text-2xl leading-none text-berry-ink sm:text-3xl"
            style={{ animationDelay: `${index * -1.3}s` } as CSSProperties}
          >
            <BlobLabel>{category.name}</BlobLabel>
          </h2>
        </div>

        <div
          data-reveal
          className="mx-auto flex w-full max-w-sm flex-col items-center gap-4 md:items-start"
        >
          <p className="text-sm font-semibold text-berry-ink/70">
            {M.productCount(category.products.length)}
          </p>

          {highlight && (
            <button
              type="button"
              onClick={() => setOpen(true)}
              aria-controls={panelId}
              className="group flex w-full items-stretch overflow-hidden rounded-[1.6rem] bg-white text-left shadow-[0_14px_30px_-20px_rgba(74,29,26,0.6)] ring-2 ring-berry-ink transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40"
            >
              <span className="flex w-9 shrink-0 items-center justify-center bg-strawberry">
                <span className="-rotate-90 whitespace-nowrap font-treat text-sm text-berry-ink">
                  {M.recommended}
                </span>
              </span>
              <span className="flex flex-1 items-center gap-3 px-3 py-3">
                <span className="h-14 w-14 shrink-0 overflow-hidden rounded-full bg-blush ring-2 ring-strawberry">
                  {highlight.imageUrl ? (
                    <img
                      src={highlight.imageUrl}
                      alt=""
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <CookieArt className="h-full w-full p-2" />
                  )}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-xs font-semibold text-berry-ink/60">
                    {category.name}
                  </span>
                  <span className="block truncate font-bold leading-snug text-berry-ink">
                    {highlight.name}
                  </span>
                </span>
                <ChevronRight
                  className="h-6 w-6 shrink-0 text-primary transition-transform group-hover:translate-x-1"
                  aria-hidden="true"
                />
              </span>
            </button>
          )}

          <button
            type="button"
            onClick={() => setOpen((value) => !value)}
            aria-expanded={open}
            aria-controls={panelId}
            className="inline-flex h-12 items-center gap-2 rounded-full bg-primary px-7 font-bold text-white shadow-[0_10px_20px_-12px_rgba(74,29,26,0.7)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/40 active:scale-95"
          >
            {open ? M.hideCategory : M.seeCategory}
            <ChevronDown
              className={`h-5 w-5 transition-transform duration-300 ${open ? 'rotate-180' : ''}`}
              aria-hidden="true"
            />
          </button>
        </div>
      </div>

      {/* Products: the panel grows open (grid rows from 0fr to 1fr). */}
      <div
        id={panelId}
        inert={!open}
        className={`grid transition-[grid-template-rows,opacity] duration-500 ease-out motion-reduce:transition-none ${
          open ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
        }`}
      >
        <div className="overflow-hidden">
          <ul className="grid grid-cols-2 gap-x-4 gap-y-10 pb-4 pt-12 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4">
            {category.products.map((product, productIndex) => (
              <ProductTile key={product.id} product={product} index={productIndex} visible={open} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

/** The menu: one big card per category that opens into its products and prices. */
export function CategoryShowcase({ categories }: Readonly<{ categories: StorefrontCategory[] }>) {
  const withProducts = categories.filter((category) => category.products.length > 0);

  return (
    <section
      id={A.menu}
      aria-labelledby="menu-title"
      className="scroll-mt-20 bg-cream pb-16 pt-8 sm:pb-24"
    >
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <div data-reveal className="text-center">
          <h2
            id="menu-title"
            className="font-treat text-[clamp(2.4rem,9vw,4rem)] leading-tight text-berry-ink"
          >
            {M.menuTitle}
          </h2>
          <p className="mx-auto mt-3 max-w-xs text-berry-ink/70">{M.menuIntro}</p>
        </div>
        <div className="mt-16 space-y-24 sm:space-y-28">
          {withProducts.map((category, index) => (
            <CategoryBlock key={category.id} category={category} index={index} />
          ))}
        </div>
      </div>
    </section>
  );
}
