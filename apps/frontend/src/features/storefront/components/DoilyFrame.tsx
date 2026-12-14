import { type ReactNode } from 'react';

const SCALLOPS = 22;
const RADIUS = 100;

/** A scalloped circle: the paper doily a cookie is served on. */
function doilyPath(): string {
  const points = Array.from({ length: SCALLOPS }, (_, index) => {
    const angle = (index / SCALLOPS) * Math.PI * 2;
    return [Math.cos(angle) * RADIUS, Math.sin(angle) * RADIUS] as const;
  });
  const bump = Math.sin(Math.PI / SCALLOPS) * RADIUS * 1.08;
  const [first] = points;
  const arcs = points
    .map((_, index) => {
      const [x, y] = points[(index + 1) % SCALLOPS]!;
      return `A${bump.toFixed(2)} ${bump.toFixed(2)} 0 0 1 ${x.toFixed(2)} ${y.toFixed(2)}`;
    })
    .join(' ');
  return `M${first![0].toFixed(2)} ${first![1].toFixed(2)} ${arcs}Z`;
}

const DOILY = doilyPath();
const LACE_HOLES = Array.from({ length: SCALLOPS }, (_, index) => {
  const angle = ((index + 0.5) / SCALLOPS) * Math.PI * 2;
  return { x: Math.cos(angle) * 86, y: Math.sin(angle) * 86 };
});

/**
 * A round photo (or anything round) laid on a lace doily that turns very slowly.
 * The child fills the inner circle.
 */
export function DoilyFrame({
  children,
  className = '',
}: Readonly<{ children: ReactNode; className?: string }>) {
  return (
    <div className={`relative aspect-square ${className}`}>
      <svg
        viewBox="-110 -110 220 220"
        aria-hidden="true"
        focusable="false"
        className="motion-loop absolute inset-0 h-full w-full animate-spin-slow drop-shadow-[0_22px_30px_rgba(74,29,26,0.18)]"
      >
        <path d={DOILY} fill="#fff" />
        <circle r="92" fill="none" stroke="#ffc8c0" strokeWidth="2" strokeDasharray="3 6" />
        {LACE_HOLES.map((hole) => (
          <circle key={`${hole.x}-${hole.y}`} cx={hole.x} cy={hole.y} r="3.2" fill="#ffe3de" />
        ))}
      </svg>
      <div className="absolute inset-[15%] overflow-hidden rounded-full bg-blush ring-4 ring-strawberry">
        {children}
      </div>
    </div>
  );
}
