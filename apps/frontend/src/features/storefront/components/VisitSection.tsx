import { MapPin } from 'lucide-react';

import { STOREFRONT_BUSINESS as B, STOREFRONT_MESSAGES as M } from '../storefront.constants';
import type { StorefrontHours } from '../storefront.types';
import { formatDayHours } from '../storefront.utils';

/** Where the kiosk is and the opening hours of the coming week. */
export function VisitSection({ hours }: Readonly<{ hours: StorefrontHours }>) {
  return (
    <section aria-labelledby="visit-title" className="bg-dough py-14 sm:py-20">
      <div className="mx-auto grid max-w-6xl gap-12 px-5 sm:px-8 md:grid-cols-2">
        <div>
          <h2 id="visit-title" className="font-treat text-4xl text-primary sm:text-5xl">
            {M.visitTitle}
          </h2>
          <address className="mt-6 not-italic">
            <p className="text-xl font-bold text-choco">{B.place}</p>
            <p className="mt-1 text-cocoa/80">{B.placeDetail}</p>
            <p className="text-cocoa/80">{B.city}</p>
          </address>
          <a
            href={B.mapsUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-6 inline-flex h-12 items-center gap-2 rounded-full bg-primary px-6 font-bold text-on-primary transition-transform hover:-translate-y-0.5 focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-primary/30"
          >
            <MapPin className="h-5 w-5" aria-hidden="true" />
            {M.directions}
          </a>
        </div>

        <div>
          <h3 className="text-sm font-bold text-cocoa">{M.hoursTitle}</h3>
          <dl className="mt-3 divide-y divide-cocoa/10">
            {hours.week.map((day, index) => {
              const isToday = index === 0;
              return (
                <div
                  key={day.date}
                  className={`flex items-baseline justify-between gap-4 px-3 py-3 ${
                    isToday ? 'rounded-2xl bg-caramel/30 font-bold text-choco' : 'text-cocoa'
                  }`}
                >
                  <dt>
                    {M.weekdayName(day.weekday)}
                    {isToday && <span className="ml-2 text-xs font-semibold">({M.today})</span>}
                    {day.note && (
                      <span className="block text-xs font-medium text-cocoa/70">{day.note}</span>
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
