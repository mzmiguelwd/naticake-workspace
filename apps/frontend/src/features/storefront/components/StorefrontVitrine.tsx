import { type KeyboardEvent, useRef, useState } from 'react';

import { STOREFRONT_ANCHORS as A, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontCategory } from '../storefront.types';
import { categoryAnchor } from '../storefront.utils';
import { ProductTile } from './ProductTile';
import { ScallopEdge } from './ScallopEdge';

/** A paper tag with a punched hole: the shape of each category tab. */
const TAG_SHAPE = 'polygon(14px 0, 100% 0, 100% 100%, 14px 100%, 0 50%)';

/**
 * "La vitrina": the categories hang as paper tags on a string; the chosen one swings and its
 * products fill the shelves below. Tabs follow the ARIA pattern (arrow keys move between them).
 */
export function StorefrontVitrine({ categories }: Readonly<{ categories: StorefrontCategory[] }>) {
  const shelves = categories.filter((category) => category.products.length > 0);
  const [selectedId, setSelectedId] = useState(shelves[0]?.id);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const selected = shelves.find((category) => category.id === selectedId) ?? shelves[0];
  if (!selected) return null;

  const onKeyDown = (event: KeyboardEvent<HTMLButtonElement>, index: number) => {
    const step = event.key === 'ArrowRight' ? 1 : event.key === 'ArrowLeft' ? -1 : 0;
    if (!step) return;
    event.preventDefault();
    const next = (index + step + shelves.length) % shelves.length;
    setSelectedId(shelves[next]!.id);
    tabRefs.current[next]?.focus();
  };

  const panelId = `${categoryAnchor(selected.id)}-panel`;

  return (
    <section id={A.menu} aria-labelledby="vitrine-title" className="scroll-mt-24 bg-butter">
      <ScallopEdge className="text-cream" />
      <div className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pb-24">
        <div data-reveal className="text-center">
          <h2
            id="vitrine-title"
            className="font-treat text-[clamp(2.4rem,9vw,4rem)] leading-tight text-berry-ink"
          >
            {M.vitrineTitle}
          </h2>
          <p className="mx-auto mt-2 max-w-xs text-berry-ink/70">{M.vitrineIntro}</p>
        </div>

        {/* The string the tags hang from */}
        <div data-reveal className="relative mt-8">
          <span
            aria-hidden="true"
            className="absolute inset-x-0 top-3 border-t-2 border-dashed border-berry-ink/40"
          />
          <div
            role="tablist"
            aria-label={M.vitrineTabs}
            className="relative -mx-5 flex gap-3 overflow-x-auto px-5 pb-3 pt-1 [scrollbar-width:none] sm:mx-0 sm:flex-wrap sm:justify-center sm:px-0"
          >
            {shelves.map((category, index) => {
              const active = category.id === selected.id;
              return (
                <button
                  key={category.id}
                  ref={(element) => {
                    tabRefs.current[index] = element;
                  }}
                  type="button"
                  role="tab"
                  id={`${categoryAnchor(category.id)}-tab`}
                  aria-selected={active}
                  aria-controls={panelId}
                  tabIndex={active ? 0 : -1}
                  onClick={() => setSelectedId(category.id)}
                  onKeyDown={(event) => onKeyDown(event, index)}
                  className={`group relative shrink-0 origin-top rounded-lg pt-3 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/50 ${active ? 'motion-loop animate-swing' : ''}`}
                >
                  {/* The thread from the string to the tag */}
                  <span
                    aria-hidden="true"
                    className="absolute left-[22px] top-0 h-4 w-0.5 bg-berry-ink/60"
                  />
                  <span className="block drop-shadow-[0_3px_0_rgba(74,29,26,0.85)]">
                    <span
                      className={`relative flex items-center gap-2 py-2 pl-8 pr-4 font-treat text-lg transition-colors ${
                        active
                          ? 'bg-primary text-white'
                          : 'bg-white text-berry-ink group-hover:bg-blush'
                      }`}
                      style={{ clipPath: TAG_SHAPE }}
                    >
                      <span
                        aria-hidden="true"
                        className="absolute left-[18px] h-2 w-2 rounded-full bg-butter"
                      />
                      {category.name}
                    </span>
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div
          id={panelId}
          role="tabpanel"
          aria-labelledby={`${categoryAnchor(selected.id)}-tab`}
          tabIndex={0}
          className="mt-8 rounded-[2rem] focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
        >
          <div className="flex items-baseline justify-between gap-4 border-b-2 border-dashed border-berry-ink/20 pb-3">
            <h3 className="font-treat text-3xl text-primary">{selected.name}</h3>
            <p className="text-sm font-semibold text-berry-ink/60">
              {M.productCount(selected.products.length)}
            </p>
          </div>
          <ul
            key={selected.id}
            className="mt-8 grid grid-cols-2 gap-x-4 gap-y-10 sm:grid-cols-3 sm:gap-x-6 lg:grid-cols-4"
          >
            {selected.products.map((product, index) => (
              <ProductTile key={product.id} product={product} index={index} />
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}
