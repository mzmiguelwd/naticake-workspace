import type { ReactNode } from 'react';

/**
 * Hand-drawn stickers of the storefront: a cookie, a glass of milk, a gift box, a heart and a
 * sparkle. Thick berry outline, pastel fills, a white sticker border. Decorative only.
 */
const INK = '#4a1d1a';
const STROKE = {
  stroke: INK,
  strokeWidth: 4,
  strokeLinecap: 'round',
  strokeLinejoin: 'round',
} as const;

interface DoodleProps {
  className?: string;
}

function Sticker({ className = '', children }: Readonly<DoodleProps & { children: ReactNode }>) {
  return (
    <svg
      viewBox="0 0 100 100"
      className={className}
      aria-hidden="true"
      focusable="false"
      style={{ filter: 'drop-shadow(0 6px 8px rgb(74 29 26 / 0.18))' }}
    >
      {children}
    </svg>
  );
}

export function CookieDoodle({ className }: Readonly<DoodleProps>) {
  return (
    <Sticker className={className}>
      <circle cx="50" cy="50" r="44" fill="#fff" />
      <path
        d="M50 12a38 38 0 1 0 37 30 10 10 0 0 1-12-12 10 10 0 0 1-12-14A38 38 0 0 0 50 12Z"
        fill="#f2c590"
        {...STROKE}
      />
      <circle cx="36" cy="40" r="5" fill={INK} />
      <circle cx="56" cy="58" r="5" fill={INK} />
      <circle cx="34" cy="64" r="4" fill={INK} />
      <circle cx="66" cy="74" r="3.5" fill={INK} />
      <circle cx="50" cy="32" r="3" fill={INK} />
    </Sticker>
  );
}

export function MilkDoodle({ className }: Readonly<DoodleProps>) {
  return (
    <Sticker className={className}>
      <path d="M22 10h56l-8 84H30Z" fill="#fff" />
      <path d="M28 16h44l-7 72H35Z" fill="#fffaf7" {...STROKE} />
      <path d="M30.5 40c7 4 13-4 20 0s13-4 19 0l-4.5 48H35Z" fill="#ffc8c0" {...STROKE} />
      <path d="M58 6l-6 26" {...STROKE} />
      <path d="M58 6l10 2" {...STROKE} />
    </Sticker>
  );
}

export function BoxDoodle({ className }: Readonly<DoodleProps>) {
  return (
    <Sticker className={className}>
      <rect x="8" y="22" width="84" height="72" rx="14" fill="#fff" />
      <rect x="16" y="40" width="68" height="46" rx="8" fill="#ffa79f" {...STROKE} />
      <rect x="12" y="30" width="76" height="14" rx="6" fill="#ffe3de" {...STROKE} />
      <path d="M50 30v56" {...STROKE} />
      <path
        d="M50 30c-6-14-22-14-18-2 2 5 12 3 18 2Zm0 0c6-14 22-14 18-2-2 5-12 3-18 2Z"
        fill="#fff"
        {...STROKE}
      />
    </Sticker>
  );
}

export function HeartDoodle({ className }: Readonly<DoodleProps>) {
  return (
    <Sticker className={className}>
      <path
        d="M50 92 10 52C-4 36 8 8 30 10c10 1 16 8 20 14 4-6 10-13 20-14 22-2 34 26 20 42Z"
        fill="#fff"
      />
      <path
        d="M50 82 18 50C8 39 16 19 31 20c8 1 14 8 19 15 5-7 11-14 19-15 15-1 23 19 13 30Z"
        fill="#ff8f86"
        {...STROKE}
      />
      <path
        d="M30 32c-4 2-6 6-5 10"
        stroke="#fff"
        strokeWidth="4"
        strokeLinecap="round"
        fill="none"
      />
    </Sticker>
  );
}

export function SparkleDoodle({ className }: Readonly<DoodleProps>) {
  return (
    <Sticker className={className}>
      <path
        d="M50 4c4 26 20 42 46 46-26 4-42 20-46 46-4-26-20-42-46-46 26-4 42-20 46-46Z"
        fill="#fff"
      />
      <path
        d="M50 16c3 18 16 31 34 34-18 3-31 16-34 34-3-18-16-31-34-34 18-3 31-16 34-34Z"
        fill="#fff1dc"
        {...STROKE}
      />
    </Sticker>
  );
}
