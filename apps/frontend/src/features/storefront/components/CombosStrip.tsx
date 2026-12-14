import { revealDelay } from '../storefront.hooks';
import { STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontCombo } from '../storefront.types';
import { formatPrice } from '../storefront.utils';

/** Combos as tear-off coupons: what they bundle and how much they save. */
export function CombosStrip({ combos }: Readonly<{ combos: StorefrontCombo[] }>) {
  if (combos.length === 0) return null;

  return (
    <section aria-labelledby="combos-title" className="bg-surface-container-low py-14 sm:py-16">
      <div data-reveal className="mx-auto max-w-6xl px-5 sm:px-8">
        <h2 id="combos-title" className="font-treat text-4xl text-primary sm:text-5xl">
          {M.combosTitle}
        </h2>
        <p className="mt-3 max-w-md text-on-surface-variant">{M.combosIntro}</p>
      </div>

      <ul className="mx-auto mt-8 flex max-w-6xl snap-x gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:px-8">
        {combos.map((combo, index) => (
          <li
            key={combo.id}
            data-reveal
            style={revealDelay(index, 3)}
            className="relative w-72 shrink-0 snap-start rounded-3xl bg-primary p-2 text-white"
          >
            {/* Notches of a tear-off coupon */}
            <span
              className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-surface-container-low"
              aria-hidden="true"
            />
            <span
              className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-surface-container-low"
              aria-hidden="true"
            />
            <div className="flex h-full flex-col rounded-[1.25rem] border-2 border-dashed border-secondary-container/70 px-6 py-5">
              <h3 className="font-treat text-2xl leading-tight text-secondary-container">
                {combo.name}
              </h3>
              {combo.description && (
                <p className="mt-2 text-sm leading-relaxed text-white/85">{combo.description}</p>
              )}
              <p className="mt-auto pt-5 text-lg font-extrabold text-white">
                {M.comboSaving(formatPrice(combo.discountAmount))}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
