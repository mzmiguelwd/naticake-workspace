import { useId } from 'react';

/** A chocolate-chip cookie with a bite taken out: the page's illustration and photo fallback. */
export function CookieArt({ className = '' }: Readonly<{ className?: string }>) {
  const maskId = `bite-${useId()}`;

  return (
    <svg viewBox="0 0 220 220" className={className} aria-hidden="true" focusable="false">
      <defs>
        <mask id={maskId}>
          <rect width="220" height="220" fill="white" />
          <circle cx="188" cy="46" r="30" fill="black" />
          <circle cx="204" cy="84" r="22" fill="black" />
          <circle cx="160" cy="22" r="20" fill="black" />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <circle cx="110" cy="112" r="100" fill="#b8763d" />
        <circle cx="110" cy="108" r="92" fill="#d69a5a" />
        <path
          d="M52 86c18-10 34-8 46 2M120 150c14 6 30 4 42-6M70 150c6 10 18 14 30 12"
          stroke="#b8763d"
          strokeWidth="5"
          strokeLinecap="round"
          fill="none"
          opacity="0.6"
        />
        <g fill="#3b1d14">
          <path d="M66 64l16-6 8 14-14 10-12-6z" />
          <path d="M120 58l14 2 2 14-14 4-8-10z" />
          <path d="M46 118l14-4 8 12-10 10-14-6z" />
          <path d="M96 106l16-4 6 14-12 8-12-6z" />
          <path d="M150 104l14 2 2 14-14 6-8-10z" />
          <path d="M78 156l14-2 6 12-12 10-12-8z" />
          <path d="M128 168l14-4 6 12-12 8-10-6z" />
        </g>
      </g>
      {/* Crumbs where the bite was taken */}
      <g fill="#d69a5a">
        <circle cx="168" cy="78" r="4" />
        <circle cx="180" cy="96" r="3" />
        <circle cx="152" cy="50" r="3" />
      </g>
    </svg>
  );
}
