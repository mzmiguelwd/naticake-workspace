/**
 * A soft wave between two sections. `className` paints it (a `text-*` color, the wave uses
 * currentColor); `flip` turns it upside down for the bottom of a section.
 */
export function WaveEdge({
  className = '',
  flip = false,
}: Readonly<{ className?: string; flip?: boolean }>) {
  return (
    <svg
      viewBox="0 0 1440 80"
      preserveAspectRatio="none"
      aria-hidden="true"
      focusable="false"
      className={`block h-8 w-full sm:h-12 ${flip ? 'rotate-180' : ''} ${className}`}
    >
      <path
        fill="currentColor"
        d="M0 48c120-30 240-40 360-22s240 50 360 40 240-56 360-58 240 34 360 40v32H0Z"
      />
    </svg>
  );
}
