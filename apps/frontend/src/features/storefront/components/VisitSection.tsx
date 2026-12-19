import { MapPin } from 'lucide-react';

import { revealDelay } from '../storefront.hooks';
import { STOREFRONT_ANCHORS as A, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontHours, StorefrontPage } from '../storefront.types';
import { formatDayHours } from '../storefront.utils';
import { CookieDoodle } from './Doodles';
import { ScallopEdge } from './ScallopEdge';

/** Where the kiosk is, on a stamp-edged card, and the opening hours of the coming week. */
export function VisitSection({
  hours,
  store,
}: Readonly<{ hours: StorefrontHours; store: StorefrontPage['store'] }>) {
  return (
    <section
      id={A.visit}
      aria-labelledby="visit-title"
      className="scroll-mt-24 bg-blush pb-16 sm:pb-24"
    >
      <ScallopEdge className="text-cream" />
      <div className="mx-auto mt-12 grid max-w-6xl items-start gap-12 px-5 sm:px-8 md:grid-cols-2">
        <div data-reveal className="relative">
          <h2
            id="visit-title"
            className="font-treat text-[clamp(2.4rem,9vw,4rem)] leading-tight text-berry-ink"
          >
            {M.visitTitle}
          </h2>
          <div className="stamp-edge relative mt-6 -rotate-1 bg-white p-7 [--stamp:12px]">
            <CookieDoodle className="motion-loop absolute -right-2 -top-6 w-16 animate-bob" />
            <address className="not-italic">
              <p className="text-xl font-bold text-berry-ink">{store.place}</p>
              {store.detail && <p className="mt-1 text-berry-ink/75">{store.detail}</p>}
              <p className="text-berry-ink/75">{store.city}</p>
            </address>
            <a
              href={store.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-bold text-white transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
            >
              <MapPin className="h-5 w-5" aria-hidden="true" />
              {M.directions}
            </a>
          </div>
        </div>

        <div data-reveal style={revealDelay(1, 2)} className="md:pt-24">
          <h3 className="font-treat text-2xl text-primary">{M.hoursTitle}</h3>
          <dl className="mt-3 space-y-1.5">
            {hours.week.map((day, index) => {
              const isToday = index === 0;
              return (
                <div
                  key={day.date}
                  className={`flex items-baseline justify-between gap-4 rounded-2xl px-4 py-3 ${
                    isToday
                      ? 'bg-white font-bold text-berry-ink ring-2 ring-berry-ink'
                      : 'text-berry-ink/85'
                  }`}
                >
                  <dt>
                    {M.weekdayName(day.weekday)}
                    {isToday && <span className="ml-2 text-xs font-semibold">({M.today})</span>}
                    {day.note && (
                      <span className="block text-xs font-medium text-berry-ink/70">
                        {day.note}
                      </span>
                    )}
                  </dt>
                  <dd className="tabular-nums">{formatDayHours(day)}</dd>
                </div>
              );
            })}
          </dl>
        </div>
      </div>
    </section>
  );
}
