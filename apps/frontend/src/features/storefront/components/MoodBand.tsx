import type { CSSProperties } from 'react';

import { STOREFRONT_ANCHORS as A, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import { BoxDoodle, CookieDoodle, HeartDoodle, MilkDoodle } from './Doodles';
import { WaveEdge } from './WaveEdge';

/** Where each sticker floats around the title, with its own tilt and timing. */
const STICKERS = [
  {
    Doodle: CookieDoodle,
    className: 'left-[4%] top-[10%] w-16 sm:w-24',
    tilt: '-12deg',
    delay: '0s',
  },
  {
    Doodle: MilkDoodle,
    className: 'right-[5%] top-[6%] w-14 sm:w-20',
    tilt: '10deg',
    delay: '-1.6s',
  },
  {
    Doodle: BoxDoodle,
    className: 'bottom-[16%] left-[6%] w-16 sm:w-24',
    tilt: '8deg',
    delay: '-3s',
  },
  {
    Doodle: HeartDoodle,
    className: 'bottom-[20%] right-[6%] w-12 sm:w-16',
    tilt: '-10deg',
    delay: '-2.2s',
  },
] as const;

/** A strawberry-milk band: the mood of the brand, surrounded by floating stickers. */
export function MoodBand() {
  return (
    <section aria-labelledby="mood-title" className="relative bg-strawberry">
      <div className="relative mx-auto max-w-4xl px-16 pb-20 pt-10 text-center sm:px-28 sm:pb-24 sm:pt-14">
        {STICKERS.map(({ Doodle, className, tilt, delay }) => (
          <div
            key={className}
            className={`motion-loop absolute animate-bob ${className}`}
            style={{ '--tilt': tilt, animationDelay: delay } as CSSProperties}
          >
            <Doodle className="w-full" />
          </div>
        ))}

        <h2
          data-reveal
          id="mood-title"
          className="font-treat text-[clamp(2.1rem,8vw,3.6rem)] leading-[1.1] text-berry-ink"
        >
          {M.moodTitle}
        </h2>
        <p
          data-reveal
          className="mx-auto mt-4 max-w-xs text-base font-medium leading-relaxed text-berry-ink/80 sm:max-w-sm"
        >
          {M.moodBody}
        </p>
        <a
          data-reveal
          href={`#${A.menu}`}
          className="mt-7 inline-flex h-12 items-center rounded-full bg-white px-7 font-bold text-primary shadow-[0_8px_18px_-10px_rgba(74,29,26,0.5)] transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
        >
          {M.seeMenu}
        </a>
      </div>
      <WaveEdge flip className="text-cream" />
    </section>
  );
}
