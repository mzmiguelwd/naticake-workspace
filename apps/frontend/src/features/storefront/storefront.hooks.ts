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

/** Most of the hero parallax happens in the first screen of scroll. */
const PARALLAX_MAX_SCROLL = 700;

/**
 * Writes the page scroll (capped) into `--scroll-y` on `target`, once per frame, so CSS can move
 * things at different speeds. Does nothing when the person prefers reduced motion.
 */
export function useScrollParallax(target: RefObject<HTMLElement | null>): void {
  useEffect(() => {
    const element = target.current;
    if (!element || typeof window.matchMedia !== 'function') return undefined;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    let frame = 0;
    const update = () => {
      frame = 0;
      const y = Math.min(window.scrollY, PARALLAX_MAX_SCROLL);
      element.style.setProperty('--scroll-y', String(y));
    };
    const onScroll = () => {
      if (!frame) frame = window.requestAnimationFrame(update);
    };

    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => {
      window.removeEventListener('scroll', onScroll);
      if (frame) window.cancelAnimationFrame(frame);
    };
  }, [target]);
}
