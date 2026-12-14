import { STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontCombo } from '../storefront.types';
import { formatPrice } from '../storefront.utils';

/** Combos as tear-off coupons: what they bundle and how much they save. */
export function CombosStrip({ combos }: Readonly<{ combos: StorefrontCombo[] }>) {
  if (combos.length === 0) return null;

  return (
    <section aria-labelledby="combos-title" className="bg-milk py-14 sm:py-16">
      <div className="mx-auto max-w-6xl px-5 sm:px-8">
        <h2 id="combos-title" className="font-treat text-4xl text-primary sm:text-5xl">
          {M.combosTitle}
        </h2>
        <p className="mt-3 max-w-md text-cocoa/80">{M.combosIntro}</p>
      </div>

      <ul className="mx-auto mt-8 flex max-w-6xl snap-x gap-4 overflow-x-auto px-5 pb-2 [scrollbar-width:none] sm:px-8">
        {combos.map((combo) => (
          <li
            key={combo.id}
            className="relative w-72 shrink-0 snap-start rounded-3xl bg-choco p-2 text-milk"
          >
            {/* Notches of a tear-off coupon */}
            <span
              className="absolute -left-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-milk"
              aria-hidden="true"
            />
            <span
              className="absolute -right-3 top-1/2 h-6 w-6 -translate-y-1/2 rounded-full bg-milk"
              aria-hidden="true"
            />
            <div className="flex h-full flex-col rounded-[1.25rem] border-2 border-dashed border-caramel/50 px-6 py-5">
              <h3 className="font-treat text-2xl leading-tight text-caramel">{combo.name}</h3>
              {combo.description && (
                <p className="mt-2 text-sm leading-relaxed text-milk/80">{combo.description}</p>
              )}
              <p className="mt-auto pt-5 text-lg font-extrabold text-milk">
                {M.comboSaving(formatPrice(combo.discountAmount))}
              </p>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
