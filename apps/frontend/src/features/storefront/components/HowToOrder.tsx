import { STOREFRONT_ANCHORS as A, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import { revealDelay } from '../storefront.hooks';
import { BoxDoodle, CookieDoodle, MilkDoodle } from './Doodles';
import { ScallopEdge } from './ScallopEdge';

const STEP_ART = [MilkDoodle, BoxDoodle, CookieDoodle] as const;

/**
 * How ordering works, in three real steps. They are a sequence, so they are numbered and
 * joined by a dotted trail of sprinkles.
 */
export function HowToOrder() {
  return (
    <section id={A.howTo} aria-labelledby="how-title" className="relative scroll-mt-24 bg-cream">
      <ScallopEdge className="text-blush" />
      <div className="mx-auto max-w-6xl px-5 pb-16 pt-12 sm:px-8 sm:pb-20">
        <h2
          data-reveal
          id="how-title"
          className="text-center font-treat text-[clamp(2.3rem,9vw,3.8rem)] leading-tight text-berry-ink"
        >
          {M.howToTitle}
        </h2>

        <ol className="relative mx-auto mt-10 grid max-w-sm gap-6 md:max-w-none md:grid-cols-3 md:gap-8">
          {/* The trail that joins the steps: down on phones, across on wide screens. */}
          <span
            aria-hidden="true"
            className="absolute bottom-10 left-[2.15rem] top-10 border-l-[3px] border-dotted border-strawberry md:inset-x-[16%] md:bottom-auto md:left-auto md:top-[3.1rem] md:border-l-0 md:border-t-[3px]"
          />
          {M.howToSteps.map((step, index) => {
            const Art = STEP_ART[index] ?? CookieDoodle;
            return (
              <li
                key={step.title}
                data-reveal
                style={revealDelay(index, 3)}
                className="relative flex items-center gap-4 md:flex-col md:text-center"
              >
                <span className="relative flex h-[4.3rem] w-[4.3rem] shrink-0 items-center justify-center rounded-full bg-white shadow-[0_4px_0_0_rgba(74,29,26,0.9)] ring-2 ring-berry-ink md:h-24 md:w-24">
                  <Art className="h-11 w-11 md:h-16 md:w-16" />
                  <span className="absolute -right-1 -top-1 flex h-7 w-7 items-center justify-center rounded-full bg-primary text-[0.8rem] font-bold leading-none tabular-nums text-white ring-2 ring-white">
                    {index + 1}
                  </span>
                </span>
                <span>
                  <span className="block font-treat text-xl leading-tight text-primary">
                    {step.title}
                  </span>
                  <span className="mt-1 block text-sm leading-relaxed text-berry-ink/75">
                    {step.body}
                  </span>
                </span>
              </li>
            );
          })}
        </ol>
      </div>
    </section>
  );
}
