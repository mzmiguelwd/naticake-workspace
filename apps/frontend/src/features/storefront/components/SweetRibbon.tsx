import { STOREFRONT_RIBBON } from '../storefront.constants';
import { HeartDoodle } from './Doodles';

/** A tilted raspberry ribbon with the brand's phrases running along it. Decorative. */
export function SweetRibbon() {
  const phrases = [...STOREFRONT_RIBBON, ...STOREFRONT_RIBBON];

  return (
    <div aria-hidden="true" className="relative z-10 -my-6 overflow-hidden py-6">
      <div className="-rotate-2 bg-primary py-3 shadow-[0_12px_24px_-14px_rgba(74,29,26,0.7)]">
        <div className="motion-loop flex w-max animate-marquee items-center">
          {phrases.map((phrase, index) => (
            <span key={`${phrase}-${index}`} className="flex items-center gap-5 pr-5">
              <span className="whitespace-nowrap font-treat text-xl text-white sm:text-2xl">
                {phrase}
              </span>
              <HeartDoodle className="h-7 w-7 shrink-0" />
            </span>
          ))}
        </div>
      </div>
    </div>
  );
}
