import type { ReactNode } from 'react';

/** A hand-cut white blob with a berry outline: the label stuck on each category photo. */
export function BlobLabel({
  children,
  className = '',
}: Readonly<{ children: ReactNode; className?: string }>) {
  return (
    <span className={`relative inline-flex items-center justify-center px-7 py-5 ${className}`}>
      <svg
        viewBox="0 0 200 120"
        preserveAspectRatio="none"
        aria-hidden="true"
        focusable="false"
        className="absolute inset-0 h-full w-full drop-shadow-[0_8px_12px_rgba(74,29,26,0.2)]"
      >
        <path
          d="M24 22C52-2 150-6 180 18c22 18 18 70-6 86-30 20-124 18-152-4C0 82 2 40 24 22Z"
          fill="#fff"
          stroke="#4a1d1a"
          strokeWidth="5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      <span className="relative">{children}</span>
    </span>
  );
}
