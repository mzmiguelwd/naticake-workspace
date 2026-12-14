import { useId } from 'react';

/** A chocolate-chip cookie with a bite taken out: the hero fallback when there are no photos. */
export function CookieArt({ className = '' }: Readonly<{ className?: string }>) {
  const id = useId();
  const maskId = `bite-${id}`;
  const shadeId = `shade-${id}`;

  return (
    <svg viewBox="0 0 220 220" className={className} aria-hidden="true" focusable="false">
      <defs>
        <radialGradient id={shadeId} cx="40%" cy="35%" r="70%">
          <stop offset="0%" stopColor="#e9b47a" />
          <stop offset="70%" stopColor="#d39257" />
          <stop offset="100%" stopColor="#b5733d" />
        </radialGradient>
        <mask id={maskId}>
          <rect width="220" height="220" fill="white" />
          <circle cx="196" cy="52" r="28" fill="black" />
          <circle cx="206" cy="92" r="20" fill="black" />
          <circle cx="166" cy="24" r="18" fill="black" />
        </mask>
      </defs>
      <g mask={`url(#${maskId})`}>
        <circle cx="110" cy="112" r="100" fill={`url(#${shadeId})`} />
        <g fill="#4a2318">
          <ellipse cx="72" cy="70" rx="11" ry="9" transform="rotate(-20 72 70)" />
          <ellipse cx="124" cy="62" rx="9" ry="8" />
          <ellipse cx="54" cy="124" rx="10" ry="8" transform="rotate(15 54 124)" />
          <ellipse cx="102" cy="112" rx="12" ry="10" transform="rotate(30 102 112)" />
          <ellipse cx="156" cy="114" rx="9" ry="8" />
          <ellipse cx="86" cy="164" rx="10" ry="8" transform="rotate(-10 86 164)" />
          <ellipse cx="136" cy="168" rx="9" ry="7" />
        </g>
        <g fill="#f3c995" opacity="0.7">
          <circle cx="84" cy="92" r="3" />
          <circle cx="140" cy="90" r="2.5" />
          <circle cx="70" cy="146" r="2.5" />
          <circle cx="118" cy="140" r="3" />
        </g>
      </g>
      <g fill="#d39257">
        <circle cx="172" cy="82" r="4" />
        <circle cx="184" cy="100" r="3" />
        <circle cx="156" cy="52" r="3" />
      </g>
    </svg>
  );
}
