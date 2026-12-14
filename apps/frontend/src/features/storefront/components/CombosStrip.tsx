import { revealDelay } from '../storefront.hooks';
import { STOREFRONT_ANCHORS as A, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontCombo } from '../storefront.types';
import { formatPrice } from '../storefront.utils';
import { BoxDoodle } from './Doodles';
import { ScallopEdge } from './ScallopEdge';

/** Combos as tear-off tickets: what they bundle and how much they save. */
export function CombosStrip({ combos }: Readonly<{ combos: StorefrontCombo[] }>) {
  if (combos.length === 0) return null;

  return (
    <section
      id={A.combos}
      aria-labelledby="combos-title"
      className="scroll-mt-24 bg-cream pb-16 sm:pb-20"
    >
      <ScallopEdge className="text-strawberry" />
      <div
        data-reveal
        className="mx-auto mt-12 flex max-w-6xl items-end justify-between gap-6 px-5 sm:px-8"
      >
        <div>
          <h2
            id="combos-title"
            className="font-treat text-[clamp(2.4rem,9vw,4rem)] leading-tight text-berry-ink"
          >
            {M.combosTitle}
          </h2>
          <p className="mt-2 max-w-xs text-berry-ink/70">{M.combosIntro}</p>
        </div>
        <BoxDoodle className="motion-loop hidden w-24 shrink-0 animate-sway sm:block" />
      </div>

      <ul className="mx-auto mt-8 flex max-w-6xl snap-x gap-5 overflow-x-auto px-5 pb-4 pt-2 [scrollbar-width:none] sm:px-8">
        {combos.map((combo, index) => (
          <li
            key={combo.id}
            data-reveal
            style={revealDelay(index, 3)}
            className="relative w-72 shrink-0 snap-start transition-transform duration-300 hover:-rotate-1"
          >
            <div className="stamp-edge h-full bg-blush p-2">
              <div className="flex h-full flex-col rounded-xl border-2 border-dashed border-primary/40 px-6 py-5">
                <h3 className="font-treat text-2xl leading-tight text-primary">{combo.name}</h3>
                {combo.description && (
                  <p className="mt-2 text-sm leading-relaxed text-berry-ink/75">
                    {combo.description}
                  </p>
                )}
                <p className="mt-auto pt-5">
                  <span className="inline-flex -rotate-3 rounded-full bg-strawberry px-3.5 py-1.5 text-base font-extrabold text-berry-ink">
                    {M.comboSaving(formatPrice(combo.discountAmount))}
                  </span>
                </p>
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
