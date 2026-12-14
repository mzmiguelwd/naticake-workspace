import { type CSSProperties, type RefObject, useEffect, useState } from 'react';

/** Shows each `[data-reveal]` element inside `root` the first time it scrolls into view. */
export function useScrollReveal(root: RefObject<HTMLElement | null>, ready: boolean): void {
  useEffect(() => {
    const container = root.current;
    if (!ready || !container) return undefined;

    const targets = Array.from(container.querySelectorAll<HTMLElement>('[data-reveal]'));
    const show = (element: Element) => element.setAttribute('data-visible', '');

    // Old browsers and tests: everything visible at once.
    if (typeof IntersectionObserver === 'undefined') {
      targets.forEach(show);
      return undefined;
    }

    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          show(entry.target);
          observer.unobserve(entry.target);
        }
      },
      { rootMargin: '0px 0px -8% 0px', threshold: 0.12 },
    );
    targets.forEach((target) => observer.observe(target));
    return () => observer.disconnect();
  }, [root, ready]);
}

/** True once `target` has scrolled out of view (used to bring in the order bar). */
export function useScrolledPast(target: RefObject<HTMLElement | null>): boolean {
  const [past, setPast] = useState(false);

  useEffect(() => {
    const element = target.current;
    if (!element || typeof IntersectionObserver === 'undefined') return undefined;

    const observer = new IntersectionObserver(([entry]) => {
      if (entry) setPast(!entry.isIntersecting && entry.boundingClientRect.top < 0);
    });
    observer.observe(element);
    return () => observer.disconnect();
  }, [target]);

  return past;
}

/** Staggers siblings that reveal together (a row of products), in a short cycle. */
export function revealDelay(index: number, perRow = 4): CSSProperties {
  return { '--reveal-delay': `${(index % perRow) * 90}ms` } as CSSProperties;
}
